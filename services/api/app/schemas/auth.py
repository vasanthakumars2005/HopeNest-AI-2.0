from datetime import datetime
from typing import Self

from pydantic import BaseModel, ConfigDict, EmailStr, Field, ValidationInfo, field_validator, model_validator


class RegisterRequest(BaseModel):
    email: EmailStr | None = None
    phone: str | None = Field(default=None, min_length=8, max_length=20, pattern=r"^\\+?[0-9 ()-]{8,20}$")
    pin: str = Field(min_length=6, max_length=6, pattern=r"^[0-9]{6}$")
    display_name: str = Field(min_length=2, max_length=80)

    @model_validator(mode="after")
    def require_one_contact(self) -> Self:
        if bool(self.email) == bool(self.phone):
            raise ValueError("Provide either an email address or a phone number.")
        return self

    @field_validator("display_name", mode="before")
    @classmethod
    def trim_display_name(cls, value: str) -> str:
        return value.strip() if isinstance(value, str) else value

    @field_validator("phone")
    @classmethod
    def normalize_phone(cls, value: str | None) -> str | None:
        if value is None:
            return None
        normalized = "".join(ch for ch in value if ch.isdigit() or ch == "+")
        if normalized.startswith("+"):
            digits = normalized[1:]
        else:
            digits = normalized
        if not digits.isdigit() or not 8 <= len(digits) <= 15:
            raise ValueError("Enter a valid phone number with country code.")
        return normalized


class LoginRequest(BaseModel):
    identifier: str = Field(min_length=3, max_length=320)
    pin: str = Field(min_length=6, max_length=6, pattern=r"^[0-9]{6}$")


class UserResponse(BaseModel):
    id: int
    email: EmailStr | None
    phone: str | None
    display_name: str
    role: str
    is_active: bool

    model_config = ConfigDict(from_attributes=True)


class ProfileUpdateRequest(BaseModel):
    display_name: str = Field(min_length=2, max_length=80)

    @field_validator("display_name", mode="before")
    @classmethod
    def trim_display_name(cls, value: str) -> str:
        return value.strip() if isinstance(value, str) else value


class RoleUpdateRequest(BaseModel):
    role: str = Field(pattern="^(user|moderator|verification_team|administrator)$")


class AccountStatusUpdateRequest(BaseModel):
    is_active: bool


class PasswordChangeRequest(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=12, max_length=128)

    @field_validator("new_password")
    @classmethod
    def require_different_password(cls, value: str, info: ValidationInfo):
        current = info.data.get("current_password")
        if current and value == current:
            raise ValueError("The new password must be different from the current password.")
        return value


class PinUpgradeRequest(BaseModel):
    identifier: str = Field(min_length=3, max_length=320)
    current_password: str = Field(min_length=1, max_length=128)
    pin: str = Field(min_length=6, max_length=6, pattern=r"^[0-9]{6}$")


class SessionResponse(BaseModel):
    id: int
    created_at: datetime
    expires_at: datetime
    is_current: bool


class AccountTokenRequest(BaseModel):
    token: str = Field(min_length=20, max_length=256)


class PasswordResetRequest(AccountTokenRequest):
    new_password: str = Field(min_length=12, max_length=128)


class EmailAddressRequest(BaseModel):
    email: EmailStr
