from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.session_security import get_current_user, require_csrf
from app.db.session import get_db
from app.models.audit import AuditEvent
from app.models.user import User
from app.schemas.auth import OnboardingUpdateRequest, UserResponse

router = APIRouter(prefix="/profile", tags=["user profile"])


@router.get("/me", response_model=UserResponse)
def get_profile(current_user: User = Depends(get_current_user)) -> User:
    return current_user


@router.patch("/me", response_model=UserResponse)
def update_profile(
    payload: OnboardingUpdateRequest,
    current_user: User = Depends(get_current_user),
    _csrf: None = Depends(require_csrf),
    db: Session = Depends(get_db),
) -> User:
    if payload.profile_data is not None:
        updates = payload.profile_data.model_dump(exclude_unset=True)
        current_user.profile_data = {**(current_user.profile_data or {}), **updates}
    if payload.onboarding_completed:
        current_user.onboarding_completed = True
        current_user.onboarding_skipped = False
    elif payload.onboarding_skipped:
        current_user.onboarding_skipped = True
    db.add(AuditEvent(
        actor_user_id=current_user.id,
        action="account.onboarding_updated",
        entity_type="user",
        entity_id=str(current_user.id),
        event_data={
            "completed": payload.onboarding_completed,
            "skipped": payload.onboarding_skipped,
            "profile_fields": sorted(payload.profile_data.model_fields_set) if payload.profile_data else [],
        },
    ))
    db.commit()
    db.refresh(current_user)
    return current_user
