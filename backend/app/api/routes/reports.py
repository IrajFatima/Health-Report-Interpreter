from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status

from app.core.config import Settings, get_settings
from app.schemas.a2ui import A2UIInterpretationResponse
from app.schemas.report import ExtractionResponse, InterpretRequest, SampleReportInfo
from app.services.ai_service import AIProviderError
from app.services.pdf_service import extract_report_content
from app.services.report_service import FICTIONAL_SAMPLE_REPORTS, interpret_confirmed_report

router = APIRouter(prefix="/reports", tags=["reports"])


@router.get("/samples")
def list_sample_reports() -> dict[str, list[SampleReportInfo]]:
    """Returns fictional sample reports for exploring the application."""
    return {"samples": FICTIONAL_SAMPLE_REPORTS}


@router.post("/extract", response_model=ExtractionResponse)
async def extract_report(
    file: UploadFile = File(...),
    settings: Settings = Depends(get_settings),
) -> ExtractionResponse:
    """
    Accepts a report upload (PDF/image), validates format and size,
    extracts readable text using temporary storage that is immediately discarded,
    and returns extraction status for user review.
    """
    file_bytes = await file.read(settings.max_upload_size_bytes + 1)
    result = extract_report_content(
        filename=file.filename or "uploaded_report.pdf",
        content_type=file.content_type,
        file_bytes=file_bytes,
        settings=settings,
    )
    if result.status == "error":
        http_status = (
            status.HTTP_413_CONTENT_TOO_LARGE
            if result.errorCode == "FILE_TOO_LARGE"
            else status.HTTP_422_UNPROCESSABLE_CONTENT
        )
        raise HTTPException(
            status_code=http_status,
            detail={
                "errorCode": result.errorCode,
                "errorMessage": result.errorMessage,
                "guidance": result.guidance,
                "requiresOcr": result.requiresOcr,
            },
        )
    return result


@router.post("/interpret", response_model=A2UIInterpretationResponse)
async def interpret_report(
    payload: InterpretRequest,
    settings: Settings = Depends(get_settings),
) -> A2UIInterpretationResponse:
    """
    Interprets user-confirmed report text and returns a schema-validated
    A2UI structured response for rendering via the trusted React catalogue.
    """
    if not payload.confirmedText.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"message": "Confirmed report text must not be empty."},
        )

    try:
        return await interpret_confirmed_report(
            confirmed_text=payload.confirmedText,
            filename=payload.filename,
            category_hint=payload.reportCategoryHint,
            settings=settings,
        )
    except AIProviderError as exc:
        guidance = (
            [
                "Gemini returned a temporary availability error. Wait briefly and retry.",
                "If the issue persists, check Google's Gemini API status and model availability.",
            ]
            if exc.error_code == "AI_SERVICE_UNAVAILABLE"
            else [
                "Check your AI provider credentials, model name, and network connection.",
                "If rate-limited or timed out, wait briefly and try again.",
                "Or set AI_PROVIDER=mock to test with the local simulated provider.",
            ]
        )
        raise HTTPException(
            status_code=exc.status_code,
            detail={
                "errorCode": exc.error_code,
                "message": exc.message,
                "guidance": guidance,
            },
        ) from exc
