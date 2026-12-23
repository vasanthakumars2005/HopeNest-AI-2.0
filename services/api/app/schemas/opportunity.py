from datetime import datetime, timezone

from pydantic import BaseModel, ConfigDict, Field, HttpUrl, field_validator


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
    expires_at: datetime | None

    model_config = ConfigDict(from_attributes=True)


class PublicOpportunityResponse(OpportunityResponse):
    source_name: str
    source_url: HttpUrl


class OpportunityCreateRequest(BaseModel):
    title: str = Field(min_length=5, max_length=180)
    summary: str = Field(min_length=20, max_length=10000)
    category: str = Field(min_length=2, max_length=80)
    source_name: str = Field(min_length=2, max_length=160)
    source_url: HttpUrl
    expires_at: datetime | None = None
    source_type: str = Field(default="official", pattern="^(official|government|education|employer|community|other)$")

    @field_validator("expires_at")
    @classmethod
    def normalize_expiry_timezone(cls, value: datetime | None) -> datetime | None:
        if value is not None and value.tzinfo is None:
            return value.replace(tzinfo=timezone.utc)
        return value

    @field_validator("title", "summary", "category", "source_name", mode="before")
    @classmethod
    def trim_text_fields(cls, value: str) -> str:
        return value.strip() if isinstance(value, str) else value


class OpportunityCreatedResponse(BaseModel):
    id: int
    title: str
    category: str
    status: str
    source_name: str
    source_url: HttpUrl
    expires_at: datetime | None
