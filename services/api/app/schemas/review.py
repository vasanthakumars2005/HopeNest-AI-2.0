from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, HttpUrl, Field, model_validator


class OpportunityReviewCreate(BaseModel):
    decision: Literal["pending_review", "verified", "rejected", "expired"]
    notes: str = Field(min_length=10, max_length=5000)
    evidence_url: HttpUrl | None = None

    @model_validator(mode="after")
    def require_evidence_for_verification(self):
        if self.decision == "verified" and self.evidence_url is None:
            raise ValueError("An evidence URL is required to verify an opportunity.")
        return self


class OpportunityReviewResponse(BaseModel):
    id: int
    opportunity_id: int
    reviewer_user_id: int
    decision: str
    notes: str
    evidence_url: HttpUrl | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
