from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.session_security import get_current_user, require_csrf
from app.db.session import get_db
from app.models.opportunity import Opportunity, OpportunitySource, OpportunityStatus
from app.models.saved_opportunity import SavedOpportunity
from app.models.user import User
from app.schemas.opportunity import PublicOpportunityResponse

router = APIRouter(prefix="/saved-opportunities", tags=["saved opportunities"])


@router.get("", response_model=list[PublicOpportunityResponse])
def list_saved_opportunities(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    now = datetime.now(timezone.utc)
    rows = db.execute(
        select(Opportunity, OpportunitySource)
        .join(SavedOpportunity, SavedOpportunity.opportunity_id == Opportunity.id)
        .join(OpportunitySource, Opportunity.source_id == OpportunitySource.id)
        .where(
            SavedOpportunity.user_id == current_user.id,
            Opportunity.status == OpportunityStatus.VERIFIED,
            or_(Opportunity.expires_at.is_(None), Opportunity.expires_at > now),
        )
        .order_by(SavedOpportunity.created_at.desc())
    ).all()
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


@router.post("/{opportunity_id}", status_code=status.HTTP_200_OK)
def save_opportunity(
    opportunity_id: int,
    current_user: User = Depends(get_current_user),
    _csrf: None = Depends(require_csrf),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    opportunity = db.get(Opportunity, opportunity_id)
    now = datetime.now(timezone.utc)
    if (
        opportunity is None
        or opportunity.status != OpportunityStatus.VERIFIED
        or (opportunity.expires_at is not None and opportunity.expires_at <= now)
    ):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Opportunity not found.")

    existing = db.scalar(
        select(SavedOpportunity).where(
            SavedOpportunity.user_id == current_user.id,
            SavedOpportunity.opportunity_id == opportunity_id,
        )
    )
    if existing is None:
        db.add(SavedOpportunity(user_id=current_user.id, opportunity_id=opportunity_id))
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            # A concurrent request may have created the same saved item.
    return {"status": "saved"}


@router.delete("/{opportunity_id}", status_code=status.HTTP_204_NO_CONTENT)
def unsave_opportunity(
    opportunity_id: int,
    current_user: User = Depends(get_current_user),
    _csrf: None = Depends(require_csrf),
    db: Session = Depends(get_db),
) -> Response:
    saved = db.scalar(
        select(SavedOpportunity).where(
            SavedOpportunity.user_id == current_user.id,
            SavedOpportunity.opportunity_id == opportunity_id,
        )
    )
    if saved is not None:
        db.delete(saved)
        db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
