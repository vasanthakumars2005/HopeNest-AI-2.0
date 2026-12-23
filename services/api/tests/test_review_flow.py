from datetime import datetime, timezone

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.security import hash_password
from app.db.base import Base
from app.db.session import get_db
from app.main import app
from app.models.opportunity import Opportunity, OpportunitySource, OpportunityStatus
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
        reviewer = User(
            email="reviewer@example.com",
            password_hash=hash_password("reviewer-strong-password-123"),
            pin_hash=hash_password("123456"),
            display_name="Verification Reviewer",
            role=UserRole.VERIFICATION_TEAM,
        )
        source = OpportunitySource(
            name="Official Programme Notice",
            canonical_url="https://example.org/notice",
            source_type="official",
        )
        db.add_all([reviewer, source])
        db.flush()
        db.add(Opportunity(
            title="Community learning grant",
            summary="A learning grant with eligibility and application information.",
            category="education",
            status=OpportunityStatus.UNREVIEWED,
            source_id=source.id,
            discovered_at=datetime.now(timezone.utc),
        ))
        db.commit()

    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)


def test_verification_decision_requires_csrf_and_publishes_verified_record(client):
    login = client.post(
        "/api/v1/auth/login",
        json={
            "email": "reviewer@example.com",
            "password": "reviewer-strong-password-123",
        },
    )
    assert login.status_code == 200

    payload = {
        "decision": "verified",
        "notes": "Eligibility and application details checked against the official notice.",
        "evidence_url": "https://example.org/notice",
    }
    rejected = client.post("/api/v1/opportunities/1/reviews", json=payload)
    assert rejected.status_code == 403

    response = client.post(
        "/api/v1/opportunities/1/reviews",
        json=payload,
        headers={"X-CSRF-Token": login.cookies["hn_csrf"]},
    )
    assert response.status_code == 201
    assert response.json()["decision"] == "verified"

    public_list = client.get("/api/v1/opportunities")
    assert public_list.status_code == 200
    assert len(public_list.json()) == 1
    assert public_list.json()[0]["title"] == "Community learning grant"


def test_verified_opportunity_can_be_saved_and_unsaved(client):
    login = client.post(
        "/api/v1/auth/login",
        json={
            "email": "reviewer@example.com",
            "password": "reviewer-strong-password-123",
        },
    )
    assert login.status_code == 200

    review = client.post(
        "/api/v1/opportunities/1/reviews",
        headers={"X-CSRF-Token": login.cookies["hn_csrf"]},
        json={
            "decision": "verified",
            "notes": "Checked eligibility against the original source notice.",
            "evidence_url": "https://example.org/notice",
        },
    )
    assert review.status_code == 201

    saved = client.post(
        "/api/v1/saved-opportunities/1",
        headers={"X-CSRF-Token": login.cookies["hn_csrf"]},
    )
    assert saved.status_code == 200
    assert saved.json()["status"] == "saved"
    assert len(client.get("/api/v1/saved-opportunities").json()) == 1

    removed = client.delete(
        "/api/v1/saved-opportunities/1",
        headers={"X-CSRF-Token": login.cookies["hn_csrf"]},
    )
    assert removed.status_code == 204
    assert client.get("/api/v1/saved-opportunities").json() == []
