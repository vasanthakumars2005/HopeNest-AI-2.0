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


from pydantic import Field


class OpportunityCreateRequest(BaseModel):
    title: str = Field(min_length=5, max_length=180)
    summary: str = Field(min_length=20, max_length=10000)
    category: str = Field(min_length=2, max_length=80)
    source_name: str = Field(min_length=2, max_length=160)
    source_url: HttpUrl
    source_type: str = Field(default="official", pattern="^(official|government|education|employer|community|other)$")


class OpportunityCreatedResponse(BaseModel):
    id: int
    title: str
    category: str
    status: str
    source_name: str
    source_url: HttpUrl
