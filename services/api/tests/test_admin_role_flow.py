import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.security import hash_password
from app.db.base import Base
from app.db.session import get_db
from app.main import app
from app.models.user import User, UserRole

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
    with TestingSessionLocal() as db:
        db.add_all([
            User(
                email="root@example.com",
                password_hash=hash_password("super-admin-password-123"),
                display_name="Root Admin",
                role=UserRole.SUPER_ADMINISTRATOR,
                is_email_verified=True,
            ),
            User(
                email="member@example.com",
                password_hash=hash_password("member-password-12345"),
                display_name="Community Member",
                role=UserRole.USER,
                is_email_verified=True,
            ),
        ])
        db.commit()

    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)


def test_super_admin_can_change_non_super_admin_role(client):
    login = client.post(
        "/api/v1/auth/login",
        json={"email": "root@example.com", "password": "super-admin-password-123"},
    )
    assert login.status_code == 200

    response = client.patch(
        "/api/v1/admin/users/2/role",
        headers={"X-CSRF-Token": login.cookies["hn_csrf"]},
        json={"role": "verification_team"},
    )
    assert response.status_code == 200
    assert response.json()["role"] == "verification_team"


def test_super_admin_cannot_change_own_role(client):
    login = client.post(
        "/api/v1/auth/login",
        json={"email": "root@example.com", "password": "super-admin-password-123"},
    )
    assert login.status_code == 200

    response = client.patch(
        "/api/v1/admin/users/1/role",
        headers={"X-CSRF-Token": login.cookies["hn_csrf"]},
        json={"role": "administrator"},
    )
    assert response.status_code == 409


def test_super_admin_suspension_revokes_existing_sessions(client):
    with TestClient(app) as member_client, TestClient(app) as admin_client:
        member_login = member_client.post(
            "/api/v1/auth/login",
            json={"email": "member@example.com", "password": "member-password-12345"},
        )
        admin_login = admin_client.post(
            "/api/v1/auth/login",
            json={"email": "root@example.com", "password": "super-admin-password-123"},
        )
        assert member_login.status_code == 200
        assert admin_login.status_code == 200

        suspended = admin_client.patch(
            "/api/v1/admin/users/2/status",
            headers={"X-CSRF-Token": admin_login.cookies["hn_csrf"]},
            json={"is_active": False},
        )
        assert suspended.status_code == 200
        assert suspended.json()["is_active"] is False
        assert member_client.get("/api/v1/auth/me").status_code == 401
