import hashlib
import secrets
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.account_token import AccountToken, AccountTokenPurpose


EMAIL_VERIFICATION_LIFETIME = timedelta(hours=24)
PASSWORD_RESET_LIFETIME = timedelta(minutes=30)


def _digest(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def issue_account_token(
    db: Session,
    *,
    user_id: int,
    purpose: AccountTokenPurpose,
    lifetime: timedelta,
) -> str:
    """Create a random token and persist only its SHA-256 digest."""
    raw_token = secrets.token_urlsafe(32)
    now = datetime.now(timezone.utc)
    db.add(
        AccountToken(
            user_id=user_id,
            token_hash=_digest(raw_token),
            purpose=purpose,
            expires_at=now + lifetime,
        )
    )
    return raw_token


def consume_account_token(
    db: Session, *, raw_token: str, purpose: AccountTokenPurpose
) -> AccountToken | None:
    """Atomically consume a valid, unexpired token for its intended purpose."""
    if not raw_token or len(raw_token) > 256:
        return None
    record = db.scalar(
        select(AccountToken)
        .where(
            AccountToken.token_hash == _digest(raw_token),
            AccountToken.purpose == purpose,
            AccountToken.consumed_at.is_(None),
        )
        .with_for_update()
    )
    if record is None:
        return None
    now = datetime.now(timezone.utc)
    expires_at = record.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at <= now:
        return None
    record.consumed_at = now
    return record
