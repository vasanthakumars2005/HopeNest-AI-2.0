import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.security import verify_password
from app.db.base import Base
from app.db.session import get_db
from app.main import app
from app.models.user import UserRole

engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


@pytest.fixture()
def client():
    Base.metadata.create_all(bind=engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)


def test_registration_hashes_pin_and_assigns_basic_role(client):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "person@example.com",
            "pin": "482619",
            "display_name": "Hope User",
        },
    )

    assert response.status_code == 201
    data = response.json()
    assert data["email"] == "person@example.com"
    assert data["role"] == UserRole.USER.value
    assert data["is_active"] is True
    assert "is_email_verified" not in data
    assert "password" not in data
    assert "password_hash" not in data


    with TestingSessionLocal() as db:
        from app.models.user import User

        user = db.query(User).filter_by(email="person@example.com").one()
        assert user.pin_hash != "482619"
        assert verify_password("482619", user.pin_hash)


def test_registration_rejects_duplicate_email(client):
    payload = {
        "email": "duplicate@example.com",
        "pin": "482619",
        "display_name": "Hope User",
    }
    assert client.post("/api/v1/auth/register", json=payload).status_code == 201
    response = client.post("/api/v1/auth/register", json=payload)
    assert response.status_code == 409


def test_registration_rejects_short_pin(client):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "short@example.com",
            "pin": "123",
            "display_name": "Hope User",
        },
    )
    assert response.status_code == 422


def test_registration_rejects_blank_display_name(client):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "blank-name@example.com",
            "pin": "482619",
            "display_name": "  ",
        },
    )
    assert response.status_code == 422


def test_email_verification_endpoints_are_removed(client):
    assert client.post(
        "/api/v1/auth/verify-email", json={"token": "x" * 32}
    ).status_code == 404
    assert client.post(
        "/api/v1/auth/resend-verification", json={"email": "person@example.com"}
    ).status_code == 404


def test_password_reset_changes_password_and_consumes_token(client):
    from app.core.account_tokens import PASSWORD_RESET_LIFETIME, issue_account_token
    from app.core.security import verify_password
    from app.models.account_token import AccountTokenPurpose
    from app.models.user import User

    client.post("/api/v1/auth/register", json={
        "email": "reset@example.com",
        "pin": "482619",
        "display_name": "Reset User",
    })
    with TestingSessionLocal() as db:
        user = db.query(User).filter_by(email="reset@example.com").one()
        token = issue_account_token(
            db,
            user_id=user.id,
            purpose=AccountTokenPurpose.PASSWORD_RESET,
            lifetime=PASSWORD_RESET_LIFETIME,
        )
        db.commit()

    response = client.post("/api/v1/auth/password/reset", json={
        "token": token,
        "new_password": "a-different-strong-password",
    })
    assert response.status_code == 200
    assert client.post("/api/v1/auth/password/reset", json={
        "token": token,
        "new_password": "another-strong-password",
    }).status_code == 400

    with TestingSessionLocal() as db:
        user = db.query(User).filter_by(email="reset@example.com").one()
        assert verify_password("a-different-strong-password", user.password_hash)


def test_password_forgot_response_does_not_disclose_account_existence(client):
    response = client.post(
        "/api/v1/auth/password/forgot",
        json={"email": "unknown@example.com"},
    )
    assert response.status_code == 202
    assert "If an active account matches" in response.json()["message"]


def test_registered_account_can_sign_in_without_email_verification(client):
    client.post("/api/v1/auth/register", json={
        "email": "pending@example.com",
        "pin": "482619",
        "display_name": "Pending User",
    })
    response = client.post("/api/v1/auth/login", json={
        "identifier": "pending@example.com",
        "pin": "482619",
    })
    assert response.status_code == 200


def test_phone_registration_and_pin_login(client):
    created = client.post("/api/v1/auth/register", json={
        "phone": "+91 98765 43210",
        "pin": "650291",
        "display_name": "Phone User",
    })
    assert created.status_code == 201
    assert created.json()["phone"] == "+919876543210"
    signed_in = client.post("/api/v1/auth/login", json={
        "identifier": "+91 98765 43210",
        "pin": "650291",
    })
    assert signed_in.status_code == 200
    assert "hopenest_session" in signed_in.cookies or "hopenest_session" in signed_in.headers.get("set-cookie", "")


def test_pin_lockout_after_five_failed_attempts(client):
    client.post("/api/v1/auth/register", json={
        "email": "locked@example.com",
        "pin": "650291",
        "display_name": "Locked User",
    })
    for _ in range(5):
        failed = client.post("/api/v1/auth/login", json={
            "identifier": "locked@example.com",
            "pin": "000000",
        })
        assert failed.status_code == 401
    blocked = client.post("/api/v1/auth/login", json={
        "identifier": "locked@example.com",
        "pin": "650291",
    })
    assert blocked.status_code == 429
