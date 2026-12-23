import pytest
from datetime import timedelta
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.account_tokens import consume_account_token, issue_account_token
from app.db.base import Base
from app.models.account_token import AccountToken, AccountTokenPurpose
from app.models.user import User


@pytest.fixture()
def db_session():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(bind=engine)
    factory = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    db = factory()
    user = User(
        email="token-user@example.com",
        password_hash="not-used-in-this-test",
        display_name="Token User",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    yield db, user
    db.close()
    Base.metadata.drop_all(bind=engine)
    engine.dispose()


def test_account_token_is_hashed_and_single_use(db_session):
    db, user = db_session
    raw = issue_account_token(
        db, user_id=user.id, purpose=AccountTokenPurpose.EMAIL_VERIFICATION, lifetime=timedelta(hours=1)
    )
    db.commit()
    stored = db.scalar(select(AccountToken))
    assert stored is not None
    assert stored.token_hash != raw
    assert len(stored.token_hash) == 64

    consumed = consume_account_token(db, raw_token=raw, purpose=AccountTokenPurpose.EMAIL_VERIFICATION)
    assert consumed is not None
    db.commit()
    assert consume_account_token(
        db, raw_token=raw, purpose=AccountTokenPurpose.EMAIL_VERIFICATION
    ) is None


def test_account_token_cannot_be_used_for_another_purpose(db_session):
    db, user = db_session
    raw = issue_account_token(
        db, user_id=user.id, purpose=AccountTokenPurpose.EMAIL_VERIFICATION, lifetime=timedelta(hours=1)
    )
    db.commit()
    assert consume_account_token(db, raw_token=raw, purpose=AccountTokenPurpose.PASSWORD_RESET) is None
    assert consume_account_token(db, raw_token=raw, purpose=AccountTokenPurpose.EMAIL_VERIFICATION) is not None


def test_expired_account_token_is_rejected(db_session):
    db, user = db_session
    raw = issue_account_token(
        db, user_id=user.id, purpose=AccountTokenPurpose.PASSWORD_RESET, lifetime=timedelta(seconds=-1)
    )
    db.commit()
    assert consume_account_token(db, raw_token=raw, purpose=AccountTokenPurpose.PASSWORD_RESET) is None
