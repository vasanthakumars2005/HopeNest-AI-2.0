from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.base import Base
from app.db.session import get_db
from app.main import app
from app.models.opportunity import Opportunity, OpportunitySource, OpportunityStatus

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
        source = OpportunitySource(
            name="Official Test Source",
            canonical_url="https://example.org/programme",
            source_type="official",
        )
        db.add(source)
        db.flush()
        db.add_all([
            Opportunity(
                title="Verified programme",
                summary="A programme with evidence and a human review.",
                category="education",
                status=OpportunityStatus.VERIFIED,
                source_id=source.id,
                discovered_at=datetime.now(timezone.utc),
            ),
            Opportunity(
                title="Expired verified programme",
                summary="A previously verified programme whose deadline has passed.",
                category="education",
                status=OpportunityStatus.VERIFIED,
                source_id=source.id,
                discovered_at=datetime.now(timezone.utc) - timedelta(days=30),
                expires_at=datetime.now(timezone.utc) - timedelta(days=1),
            ),
            Opportunity(
                title="Unreviewed programme",
                summary="Not yet verified.",
                category="education",
                status=OpportunityStatus.UNREVIEWED,
                source_id=source.id,
                discovered_at=datetime.now(timezone.utc),
            ),
        ])
        db.commit()

    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)


def test_public_list_only_returns_verified_opportunities(client):
    response = client.get("/api/v1/opportunities")

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["title"] == "Verified programme"
    assert response.json()[0]["source_url"] == "https://example.org/programme"


def test_public_list_supports_category_filter(client):
    response = client.get("/api/v1/opportunities?category=education")

    assert response.status_code == 200
    assert len(response.json()) == 1


def test_public_list_supports_text_search(client):
    response = client.get("/api/v1/opportunities?q=Verified")

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["title"] == "Verified programme"


def test_public_detail_only_returns_verified_unexpired_opportunities(client):
    verified = client.get("/api/v1/opportunities/id/1")
    expired = client.get("/api/v1/opportunities/id/2")
    unreviewed = client.get("/api/v1/opportunities/id/3")

    assert verified.status_code == 200
    assert verified.json()["title"] == "Verified programme"
    assert expired.status_code == 404
    assert unreviewed.status_code == 404
