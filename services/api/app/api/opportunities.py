from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Query
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.opportunity import Opportunity, OpportunitySource, OpportunityStatus
from app.schemas.opportunity import PublicOpportunityResponse

router = APIRouter(prefix="/opportunities", tags=["opportunities"])


@router.get("", response_model=list[PublicOpportunityResponse])
def list_verified_opportunities(
    category: str | None = Query(default=None, max_length=80),
    q: str | None = Query(default=None, min_length=1, max_length=120),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> list[dict]:
    """Public discovery exposes only opportunities that passed human verification."""
    statement = (
        select(Opportunity, OpportunitySource)
        .join(OpportunitySource, Opportunity.source_id == OpportunitySource.id)
        .where(
            Opportunity.status == OpportunityStatus.VERIFIED,
            or_(Opportunity.expires_at.is_(None), Opportunity.expires_at > datetime.now(timezone.utc)),
        )
        .order_by(Opportunity.last_checked_at.desc(), Opportunity.id.desc())
        .limit(limit)
        .offset(offset)
    )
    if category:
        statement = statement.where(Opportunity.category == category.strip())
    if q:
        search = f"%{q.strip()}%"
        statement = statement.where(
            Opportunity.title.ilike(search) | Opportunity.summary.ilike(search)
        )

    rows = db.execute(statement).all()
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

@router.get("/id/{opportunity_id}", response_model=PublicOpportunityResponse)
def get_verified_opportunity(
    opportunity_id: int,
    db: Session = Depends(get_db),
) -> dict:
    """Return a single opportunity only while it remains verified and unexpired."""
    row = db.execute(
        select(Opportunity, OpportunitySource)
        .join(OpportunitySource, Opportunity.source_id == OpportunitySource.id)
        .where(
            Opportunity.id == opportunity_id,
            Opportunity.status == OpportunityStatus.VERIFIED,
            or_(Opportunity.expires_at.is_(None), Opportunity.expires_at > datetime.now(timezone.utc)),
        )
    ).first()
    if row is None:
        from fastapi import HTTPException, status

        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Opportunity not found.")

    opportunity, source = row
    return {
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


