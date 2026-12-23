import secrets
from datetime import datetime, timedelta, timezone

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
    EmailAddressRequest,
    LoginRequest,
    PasswordChangeRequest,
    PasswordResetRequest,
    PinUpgradeRequest,
    ProfileUpdateRequest,
    RegisterRequest,
    SessionResponse,
    UserResponse,
)

router = APIRouter(prefix="/auth", tags=["authentication"])


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, response: Response, db: Session = Depends(get_db)) -> User:
    normalized_email = str(payload.email).strip().lower() if payload.email else None
    normalized_phone = payload.phone
    condition = User.email == normalized_email if normalized_email else User.phone == normalized_phone
    if db.scalar(select(User).where(condition)):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="An account with this email or phone number already exists.")

    encoded_pin = hash_password(payload.pin)
    user = User(
        email=normalized_email,
        phone=normalized_phone,
        pin_hash=encoded_pin,
        password_hash=encoded_pin,
        display_name=payload.display_name.strip(),
        role=UserRole.USER,
        is_active=True,
    )
    try:
        db.add(user)
        db.flush()
        db.add(AuditEvent(actor_user_id=user.id, action="account.registered", entity_type="user", entity_id=str(user.id), event_data={"sign_in_method": "pin"}))
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="An account with this email or phone number already exists.") from None
    db.refresh(user)
    return _create_user_session(user, response, db)


@router.post("/password/forgot", status_code=status.HTTP_202_ACCEPTED)
def forgot_password(payload: EmailAddressRequest, db: Session = Depends(get_db)) -> dict[str, str]:
    user = db.scalar(select(User).where(User.email == str(payload.email).lower(), User.is_active.is_(True)))
    if user is not None and get_settings().email_delivery_enabled:
        raw = issue_account_token(db, user_id=user.id, purpose=AccountTokenPurpose.PASSWORD_RESET, lifetime=PASSWORD_RESET_LIFETIME)
        db.commit()
        _send_account_link(user, raw_token=raw)
    return {"message": "If an active account matches that address, password reset instructions will be sent."}


def _send_account_link(user: User, *, raw_token: str) -> None:
    settings = get_settings()
    url = f"{settings.frontend_base_url.rstrip('/')}/reset-password?token={raw_token}"
    if user.email:
        send_account_email(
            recipient=user.email,
            subject="Reset your HopeNest password",
            body=f"Hello {user.display_name},\n\nUse this secure link to reset your password:\n{url}\n\nIf you did not request this, you can ignore this email.\n",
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
            user.pin_locked_until = now + timedelta(minutes=15)
        db.commit()
        raise generic_error
    user.pin_failed_attempts = 0
    user.pin_locked_until = None
    return _create_user_session(user, response, db)


@router.post("/pin/upgrade", response_model=UserResponse)
def upgrade_legacy_pin(payload: PinUpgradeRequest, response: Response, db: Session = Depends(get_db)) -> User:
    identifier = payload.identifier.strip()
    if "@" in identifier:
        user = db.scalar(select(User).where(User.email == identifier.lower()))
    else:
        phone = "".join(ch for ch in identifier if ch.isdigit() or ch == "+")
        user = db.scalar(select(User).where(User.phone == phone))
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


@router.get("/me", response_model=UserResponse)
def me(current_user: User = Depends(get_current_user)) -> User:
    return current_user


@router.get("/sessions", response_model=list[SessionResponse])
def list_sessions(
    session_token: str | None = Cookie(default=None, alias=SESSION_COOKIE_NAME),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    now = datetime.now(timezone.utc)
    sessions = db.scalars(select(UserSession).where(
        UserSession.user_id == current_user.id,
        UserSession.revoked_at.is_(None),
        UserSession.expires_at > now,
    ).order_by(UserSession.created_at.desc())).all()
    current_digest = digest_session_token(session_token or "")
    return [{"id": session.id, "created_at": session.created_at, "expires_at": session.expires_at, "is_current": session.token_hash == current_digest} for session in sessions]


@router.post("/sessions/{session_id}/revoke", status_code=status.HTTP_204_NO_CONTENT)
def revoke_session(
    session_id: int,
    response: Response,
    session_token: str | None = Cookie(default=None, alias=SESSION_COOKIE_NAME),
    current_user: User = Depends(get_current_user),
    _csrf: None = Depends(require_csrf),
    db: Session = Depends(get_db),
) -> Response:
    record = db.scalar(select(UserSession).where(UserSession.id == session_id, UserSession.user_id == current_user.id, UserSession.revoked_at.is_(None)))
    if record is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Active session not found.")
    is_current = record.token_hash == digest_session_token(session_token or "")
    record.revoked_at = datetime.now(timezone.utc)
    db.add(AuditEvent(actor_user_id=current_user.id, action="account.session_revoked", entity_type="user_session", entity_id=str(record.id), event_data={"current_session": is_current}))
    db.commit()
    if is_current:
        response.delete_cookie(key=SESSION_COOKIE_NAME, path="/", httponly=True, samesite="lax")
        response.delete_cookie(key=CSRF_COOKIE_NAME, path="/", samesite="lax")
    response.status_code = status.HTTP_204_NO_CONTENT
    return response


@router.post("/password")
def change_password(
    payload: PasswordChangeRequest,
    session_token: str | None = Cookie(default=None, alias=SESSION_COOKIE_NAME),
    current_user: User = Depends(get_current_user),
    _csrf: None = Depends(require_csrf),
    db: Session = Depends(get_db),
) -> dict[str, str | int]:
    if not verify_password(payload.current_password, current_user.password_hash):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Current password is incorrect.")
    current_digest = digest_session_token(session_token or "")
    active_sessions = db.scalars(select(UserSession).where(UserSession.user_id == current_user.id, UserSession.revoked_at.is_(None))).all()
    now = datetime.now(timezone.utc)
    revoked_count = 0
    for session in active_sessions:
        if session.token_hash != current_digest:
            session.revoked_at = now
            revoked_count += 1
    current_user.password_hash = hash_password(payload.new_password)
    db.add(AuditEvent(actor_user_id=current_user.id, action="account.password_changed", entity_type="user", entity_id=str(current_user.id), event_data={"other_sessions_revoked": revoked_count}))
    db.commit()
    return {"status": "password_changed", "other_sessions_revoked": revoked_count}


@router.patch("/me", response_model=UserResponse)
def update_me(
    payload: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    _csrf: None = Depends(require_csrf),
    db: Session = Depends(get_db),
) -> User:
    current_user.display_name = payload.display_name.strip()
    db.add(AuditEvent(actor_user_id=current_user.id, action="account.profile_updated", entity_type="user", entity_id=str(current_user.id), event_data={"fields": ["display_name"]}))
    db.commit()
    db.refresh(current_user)
    return current_user


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    response: Response,
    session_token: str | None = Cookie(default=None, alias=SESSION_COOKIE_NAME),
    csrf_cookie: str | None = Cookie(default=None, alias=CSRF_COOKIE_NAME),
    csrf_header: str | None = Header(default=None, alias="X-CSRF-Token"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    if not csrf_cookie or not csrf_header or not secrets.compare_digest(csrf_cookie, csrf_header):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="CSRF validation failed.")
    record = db.scalar(select(UserSession).where(UserSession.token_hash == digest_session_token(session_token or "")))
    if record is not None and record.user_id == current_user.id and record.revoked_at is None:
        record.revoked_at = datetime.now(timezone.utc)
        db.add(AuditEvent(actor_user_id=current_user.id, action="account.signed_out", entity_type="user", entity_id=str(current_user.id), event_data={}))
        db.commit()
    response.delete_cookie(key=SESSION_COOKIE_NAME, path="/", httponly=True, samesite="lax")
    response.delete_cookie(key=CSRF_COOKIE_NAME, path="/", samesite="lax")
    response.status_code = status.HTTP_204_NO_CONTENT
    return response
