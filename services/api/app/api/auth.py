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
    AccountTokenRequest, EmailAddressRequest, LoginRequest, PasswordChangeRequest, PasswordResetRequest, PinUpgradeRequest, ProfileUpdateRequest, RegisterRequest, SessionResponse, UserResponse,
)

router = APIRouter(prefix="/auth", tags=["authentication"])


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> User:
    normalized_email = str(payload.email).strip().lower() if payload.email else None
    normalized_phone = payload.phone
    condition = User.email == normalized_email if normalized_email else User.phone == normalized_phone
    if db.scalar(select(User).where(condition)):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="An account with this email or phone number already exists.")

    # Six-digit PINs are stored only as Argon2 hashes.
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
    return user
