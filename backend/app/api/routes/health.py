from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.services.ocr_service import check_tesseract_available

router = APIRouter(tags=["health"])


@router.get("/health")
def health_check(settings: Settings = Depends(get_settings)) -> dict:
    ocr_available, ocr_detail = check_tesseract_available(settings)
    return {
        "status": "ok",
        "app": settings.app_name,
        "version": settings.app_version,
        "aiMode": (
            "real"
            if settings.has_real_ai_credentials and settings.ai_provider != "mock"
            else "mock"
        ),
        "ocrEnabled": settings.ocr_enabled,
        "ocrEngineAvailable": ocr_available,
        "ocrEngineVersion": ocr_detail if ocr_available else None,
        "ocrLanguages": settings.ocr_languages,
        "ocrDpi": settings.ocr_dpi,
        "persistentStorage": False,
    }
