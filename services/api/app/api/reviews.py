from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.permissions import require_permission
from app.core.session_security import require_csrf
from app.db.session import get_db
from app.models.audit import AuditEvent
from app.models.opportunity import Opportunity, OpportunitySource, OpportunityStatus
from app.models.review import OpportunityReview
from app.models.user import User
from app.schemas.opportunity import PublicOpportunityResponse\nfrom app.schemas.review import OpportunityReviewCreate, OpportunityReviewResponse

router = APIRouter(prefix="/opportunities", tags=["verification"])



@router.get("/review-queue", response_model=list[PublicOpportunityResponse])
def get_review_queue(
    db: Session = Depends(get_db),
    reviewer: User = Depends(require_permission("opportunities:evidence:review")),
) -> list[dict]:
    """Return only unreviewed and pending-review records to authorized reviewers."""
    rows = db.query(Opportunity, OpportunitySource).join(
        OpportunitySource, Opportunity.source_id == OpportunitySource.id
    ).filter(
        Opportunity.status.in_([
            OpportunityStatus.UNREVIEWED,
            OpportunityStatus.PENDING_REVIEW,
        ])
    ).order_by(Opportunity.discovered_at.asc()).limit(100).all()

    return [
        {
            "id": opportunity.id,
            "title": opportunity.title,
            "summary": opportunity.summary,
            "category": opportunity.category,
            "status": opportunity.status.value,
            "source_id": source.id,
            "source_name": source.name,
            "source_url": source.canonical_url,
            "discovered_at": opportunity.discovered_at,
            "last_checked_at": opportunity.last_checked_at,
            "expires_at": opportunity.expires_at,
        }
        for opportunity, source in rows
    ]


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
    _csrf: None = Depends(require_csrf),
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
