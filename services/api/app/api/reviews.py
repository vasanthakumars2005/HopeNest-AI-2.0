from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.permissions import require_permission
from app.db.session import get_db
from app.models.audit import AuditEvent
from app.models.opportunity import Opportunity, OpportunityStatus
from app.models.review import OpportunityReview
from app.models.user import User
from app.schemas.review import OpportunityReviewCreate, OpportunityReviewResponse

router = APIRouter(prefix="/opportunities", tags=["verification"])


@router.post(
    "/{opportunity_id}/reviews",
    response_model=OpportunityReviewResponse,
    status_code=status.HTTP_201_CREATED,
)
def submit_opportunity_review(
    opportunity_id: int,
    payload: OpportunityReviewCreate,
    db: Session = Depends(get_db),
    reviewer: User = Depends(require_permission("opportunities:evidence:review")),
) -> OpportunityReview:
    opportunity = db.get(Opportunity, opportunity_id)
    if opportunity is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Opportunity not found.")

    decision = OpportunityStatus(payload.decision)
    review = OpportunityReview(
        opportunity_id=opportunity.id,
        reviewer_user_id=reviewer.id,
        decision=decision.value,
        notes=payload.notes.strip(),
        evidence_url=str(payload.evidence_url) if payload.evidence_url else None,
    )
    opportunity.status = decision
    opportunity.last_checked_at = datetime.now(timezone.utc)
    db.add(review)
    db.add(AuditEvent(
        actor_user_id=reviewer.id,
        action="opportunity.reviewed",
        entity_type="opportunity",
        entity_id=str(opportunity.id),
        event_data={"decision": decision.value, "evidence_url": review.evidence_url},
    ))
    db.commit()
    db.refresh(review)
    return review
