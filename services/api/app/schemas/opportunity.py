from datetime import datetime

from pydantic import BaseModel, ConfigDict, HttpUrl


class OpportunitySourceResponse(BaseModel):
    id: int
    name: str
    canonical_url: HttpUrl
    source_type: str

    model_config = ConfigDict(from_attributes=True)


class OpportunityResponse(BaseModel):
    id: int
    title: str
    summary: str
    category: str
    status: str
    source_id: int
    discovered_at: datetime
    last_checked_at: datetime | None

    model_config = ConfigDict(from_attributes=True)


class PublicOpportunityResponse(OpportunityResponse):
    source_name: str
    source_url: HttpUrl
