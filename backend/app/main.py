import logging
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes.health import router as health_router
from app.api.routes.reports import router as reports_router
from app.core.config import get_settings

logger = logging.getLogger(__name__)


def create_app() -> FastAPI:
    settings = get_settings()

    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description=(
            "Informational medical report explanation API with temporary in-memory/temp-dir "
            "processing, PDF text extraction, and schema-validated A2UI responses."
        ),
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=False,
        allow_methods=["GET", "POST"],
        allow_headers=["*"],
    )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(_request: Request, _exc: Exception) -> JSONResponse:
        logger.error("Unhandled request error (%s)", type(_exc).__name__)
        return JSONResponse(
            status_code=500,
            content={
                "detail": {
                    "errorCode": "INTERNAL_ERROR",
                    "message": "An unexpected server error occurred. No report data was saved.",
                }
            },
        )

    app.include_router(health_router, prefix="/api")
    app.include_router(reports_router, prefix="/api")

    return app


app = create_app()
