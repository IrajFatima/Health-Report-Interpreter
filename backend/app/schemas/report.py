from typing import Literal
from pydantic import BaseModel, ConfigDict, Field


class UncertainSpan(BaseModel):
    model_config = ConfigDict(extra="forbid")

    start: int = Field(..., ge=0)
    end: int = Field(..., gt=0)
    text: str = Field(..., min_length=1, max_length=200)
    confidence: float | None = Field(default=None, ge=0, le=100)
    source: Literal["ocr", "marker"]


class ExtractionPage(BaseModel):
    pageNumber: int
    text: str
    uncertainLines: list[int] = Field(default_factory=list)
    uncertainSpans: list[UncertainSpan] = Field(default_factory=list)
    extractionMethod: Literal["digital", "ocr", "unreadable"] = "digital"
    ocrConfidence: float | None = None
    warning: str | None = None


class ExtractionResponse(BaseModel):
    status: Literal["success", "partial", "error"]
    filename: str
    fileType: str
    fileSizeBytes: int
    pageCount: int
    extractedText: str
    pages: list[ExtractionPage] = Field(default_factory=list)
    uncertainSpans: list[UncertainSpan] = Field(default_factory=list)
    uncertainCount: int = 0
    requiresOcr: bool = False
    ocrUsed: bool = False
    ocrEngineVersion: str | None = None
    unreadablePages: list[int] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)
    errorCode: str | None = None
    errorMessage: str | None = None
    guidance: list[str] = Field(default_factory=list)


class InterpretRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    confirmedText: str = Field(..., min_length=1, max_length=40000)
    filename: str = Field(default="Uploaded_Report.pdf", max_length=255)
    reportCategoryHint: str | None = Field(default=None, max_length=120)


class SampleReportInfo(BaseModel):
    id: str
    title: str
    category: str
    filename: str
    description: str
    text: str
