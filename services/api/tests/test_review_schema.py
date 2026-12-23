import pytest
from pydantic import ValidationError

from app.schemas.review import OpportunityReviewCreate


def test_verification_requires_evidence_url():
    with pytest.raises(ValidationError):
        OpportunityReviewCreate(
            decision="verified",
            notes="Reviewed against the official programme notice.",
        )


def test_verification_accepts_evidence_url():
    payload = OpportunityReviewCreate(
        decision="verified",
        notes="Reviewed against the official programme notice.",
        evidence_url="https://example.org/official-notice",
    )
    assert payload.decision == "verified"
    assert str(payload.evidence_url) == "https://example.org/official-notice"


def test_review_decision_is_restricted():
    with pytest.raises(ValidationError):
        OpportunityReviewCreate(decision="approved", notes="Reviewed against the official notice.")
