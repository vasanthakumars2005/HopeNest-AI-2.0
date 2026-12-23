import secrets
from datetime import datetime, timezone

from fastapi import APIRouter, Cookie, Depends, Header, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.account_tokens import PASSWORD_RESET_LIFETIME, consume_account_token, issue_account_token
from app.core.email import send_account_email
from app.core.security import hash_password, verify_password
from app.core.session_security import (
    CSRF_COOKIE_NAME,
    SESSION_COOKIE_NAME,
    SESSION_LIFETIME,
    digest_session_token,
    generate_csrf_token,
    generate_session_token,
    get_current_user,
    require_csrf,
)
from app.db.session import get_db
from app.models.audit import AuditEvent
from app.models.account_token import AccountTokenPurpose
from app.models.session import UserSession
from app.models.user import User, UserRole
from app.schemas.auth import (
    AccountTokenRequest, EmailAddressRequest, LoginRequest, PasswordChangeRequest, PasswordResetRequest, PinUpgradeRequest, ProfileUpdateRequest, RegisterRequest, SessionResponse, UserResponse,
)

router = APIRouter(prefix="/auth", tags=["authentication"])


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> User:
    normalized_email = str(payload.email).strip().lower()
    existing = db.scalar(select(User).where(User.email == normalized_email))
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    # Email verification is intentionally disabled for the initial public launch.
    # Accounts are active and can sign in immediately after registration.
    user = User(
        email=normalized_email,
        password_hash=hash_password(payload.password),
        display_name=payload.display_name.strip(),
        role=UserRole.USER,
        is_active=True,
    )
    try:
        db.add(user)
        db.flush()
        db.add(AuditEvent(
            actor_user_id=user.id,
            action="account.registered",
            entity_type="user",
            entity_id=str(user.id),
            event_data={},
        ))
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        ) from None
    db.refresh(user)
    return user


@router.post("/password/forgot", status_code=status.HTTP_202_ACCEPTED)
def forgot_password(payload: EmailAddressRequest, db: Session = Depends(get_db)) -> dict[str, str]:
    user = db.scalar(select(User).where(User.email == str(payload.email).lower(), User.is_active.is_(True)))
    if user is not None and get_settings().email_delivery_enabled:
        raw = issue_account_token(db, user_id=user.id, purpose=AccountTokenPurpose.PASSWORD_RESET, lifetime=PASSWORD_RESET_LIFETIME)
        db.commit()
        _send_account_link(user, purpose=AccountTokenPurpose.PASSWORD_RESET, raw_token=raw)
    return {"message": "If an active account matches that address, password reset instructions will be sent."}


def _send_account_link(user: User, *, purpose: AccountTokenPurpose, raw_token: str) -> None:
    settings = get_settings()
    path = "reset-password"
    subject = "Reset your HopeNest password"
    action = "reset your password"
    url = f"{settings.frontend_base_url.rstrip('/')}/{path}?token={raw_token}"
    send_account_email(
        recipient=user.email,
        subject=subject,
        body=f"Hello {user.display_name},\\n\\nUse this secure link to {action}:\\n{url}\\n\\n"
        "If you did not request this, you can ignore this email.\\n",
    )


@router.post("/password/reset")
def reset_password(payload: PasswordResetRequest, db: Session = Depends(get_db)) -> dict[str, str | int]:
    token = consume_account_token(db, raw_token=payload.token, purpose=AccountTokenPurpose.PASSWORD_RESET)
    if token is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="This reset link is invalid or expired.")
    user = db.get(User, token.user_id)
    if user is None or not user.is_active:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="This reset link is invalid or expired.")
    user.password_hash = hash_password(payload.new_password)
    now = datetime.now(timezone.utc)
    sessions = db.scalars(select(UserSession).where(UserSession.user_id == user.id, UserSession.revoked_at.is_(None))).all()
    for session in sessions:
        session.revoked_at = now
    db.add(AuditEvent(actor_user_id=user.id, action="account.password_reset", entity_type="user", entity_id=str(user.id), event_data={"sessions_revoked": len(sessions)}))
    db.commit()
    return {"status": "password_reset", "sessions_revoked": len(sessions)}


def _create_user_session(user: User, response: Response, db: Session) -> User:
    raw_token = generate_session_token()
    csrf_token = generate_csrf_token()
    now = datetime.now(timezone.utc)
    db.add(UserSession(user_id=user.id, token_hash=digest_session_token(raw_token), expires_at=now + SESSION_LIFETIME))
    db.add(AuditEvent(actor_user_id=user.id, action="account.signed_in", entity_type="user", entity_id=str(user.id), event_data={"method": "six_digit_pin"}))
    db.commit()
    secure_cookie = get_settings().app_env.lower() not in {"development", "test"}
    response.set_cookie(key=SESSION_COOKIE_NAME, value=raw_token, httponly=True, secure=secure_cookie, samesite="lax", max_age=int(SESSION_LIFETIME.total_seconds()), path="/")
    response.set_cookie(key=CSRF_COOKIE_NAME, value=csrf_token, httponly=False, secure=secure_cookie, samesite="lax", max_age=int(SESSION_LIFETIME.total_seconds()), path="/")
    return user


@router.post("/login", response_model=UserResponse)
def login(payload: LoginRequest, response: Response, db: Session = Depends(get_db)) -> User:
    identifier = payload.identifier.strip()
    if "@" in identifier:
        user = db.scalar(select(User).where(User.email == identifier.lower()))
    else:
        normalized_phone = "".join(ch for ch in identifier if ch.isdigit() or ch == "+")
        user = db.scalar(select(User).where(User.phone == normalized_phone))

    generic_error = HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="The email/phone number or six-digit PIN is incorrect.")
    if user is None or not user.is_active:
        raise generic_error
    if user.pin_hash is None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This is an existing account. Set up your six-digit PIN using your previous password.")
    now = datetime.now(timezone.utc)
    locked_until = user.pin_locked_until
    if locked_until is not None:
        if locked_until.tzinfo is None:
            locked_until = locked_until.replace(tzinfo=timezone.utc)
        if locked_until > now:
            raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail="Too many incorrect attempts. Please try again after the temporary lock expires.")
    if not verify_password(payload.pin, user.pin_hash):
        user.pin_failed_attempts += 1
        if user.pin_failed_attempts >= 5:
            user.pin_failed_attempts = 0
            user.pin_locked_until = now + __import__("datetime").timedelta(minutes=15)
        db.commit()
        raise generic_error
    user.pin_failed_attempts = 0
    user.pin_locked_until = None
    return _create_user_session(user, response, db)


@router.post("/pin/upgrade", response_model=UserResponse)
def upgrade_legacy_pin(payload: PinUpgradeRequest, response: Response, db: Session = Depends(get_db)) -> User:
    identifier = payload.identifier.strip()
    user = db.scalar(select(User).where(User.email == identifier.lower())) if "@" in identifier else db.scalar(
        select(User).where(User.phone == "".join(ch for ch in identifier if ch.isdigit() or ch == "+"))
    )
    if user is None or not user.is_active or user.pin_hash is not None or not verify_password(payload.current_password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Account details could not be verified.")
    encoded_pin = hash_password(payload.pin)
    user.pin_hash = encoded_pin
    user.password_hash = encoded_pin
    user.pin_failed_attempts = 0
    user.pin_locked_until = None
    db.add(AuditEvent(actor_user_id=user.id, action="account.pin_activated", entity_type="user", entity_id=str(user.id), event_data={}))
    db.flush()
    db.refresh(user)
    return _create_user_session(user, response, db)
