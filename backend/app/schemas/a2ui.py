import re
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator

A2UIComponentType = Literal[
    "SummaryCard",
    "FindingCard",
    "TerminologyCard",
    "NumericalValueCard",
    "InformationCard",
    "UncertaintyNotice",
]

A2UI_ALLOWLIST: tuple[str, ...] = (
    "SummaryCard",
    "FindingCard",
    "TerminologyCard",
    "NumericalValueCard",
    "InformationCard",
    "UncertaintyNotice",
)

A2UITone = Literal["neutral", "info", "caution", "highlight"]

_DANGEROUS_PATTERN = re.compile(
    r"<\s*/?\s*script\b|javascript:|on\w+\s*=|<\s*iframe\b|<\s*object\b|<\s*embed\b",
    re.IGNORECASE,
)


def _reject_dangerous_markup(value: str | None) -> str | None:
    if value is None:
        return None
    if _DANGEROUS_PATTERN.search(value):
        raise ValueError("Executable markup or script content is not allowed in A2UI messages.")
    return value


class A2UIMessage(BaseModel):
    """Schema for a single allowlisted A2UI component message."""

    model_config = ConfigDict(extra="forbid")

    type: A2UIComponentType
    id: str | None = Field(default=None, max_length=80)
    title: str = Field(..., min_length=1, max_length=200)
    text: str = Field(..., min_length=1, max_length=2000)
    source: str | None = Field(default=None, max_length=800)
    status: str | None = Field(default=None, max_length=100)
    tone: A2UITone | None = None
    unit: str | None = Field(default=None, max_length=40)
    value: str | None = Field(default=None, max_length=80)
    referenceRange: str | None = Field(default=None, max_length=120)
    sectionId: str | None = Field(default=None, max_length=80)

    @field_validator(
        "id",
        "title",
        "text",
        "source",
        "status",
        "unit",
        "value",
        "referenceRange",
        "sectionId",
    )
    @classmethod
    def check_safe_text(cls, v: str | None) -> str | None:
        cleaned = _reject_dangerous_markup(v)
        if cleaned is not None:
            return cleaned.strip()
        return None


class A2UISection(BaseModel):
    """Detailed section breakdown composed of allowlisted A2UI components."""

    model_config = ConfigDict(extra="forbid")

    id: str = Field(..., min_length=1, max_length=80)
    title: str = Field(..., min_length=1, max_length=160)
    sourceExcerpt: str = Field(..., min_length=1, max_length=4000)
    messages: list[A2UIMessage] = Field(default_factory=list)
    clarificationPrompt: str | None = Field(default=None, max_length=600)


class A2UIDashboardLayout(BaseModel):
    """Dynamic primary and secondary columns composed by the AI service."""

    model_config = ConfigDict(extra="forbid")

    primary: list[A2UIMessage] = Field(default_factory=list)
    secondary: list[A2UIMessage] = Field(default_factory=list)


class A2UIInterpretationResponse(BaseModel):
    """Validated A2UI interpretation payload returned to the React renderer."""

    model_config = ConfigDict(extra="forbid")

    reportCategory: str = Field(..., min_length=1, max_length=120)
    isMock: bool
    providerLabel: str = Field(..., min_length=1, max_length=120)
    disclaimer: str = Field(..., min_length=1, max_length=600)
    dashboardLayout: A2UIDashboardLayout
    sections: list[A2UISection] = Field(default_factory=list)
    unresolvedTopics: list[str] = Field(default_factory=list)
    suggestedQuestions: list[str] = Field(default_factory=list)
    rejectedComponentsCount: int = 0
