import io
import logging
import os
import re
import tempfile
from pathlib import Path
from PIL import Image, UnidentifiedImageError
from pypdf import PdfReader
from pypdf.errors import PdfReadError
from pytesseract import TesseractError, TesseractNotFoundError

from app.core.config import Settings
from app.schemas.report import ExtractionPage, ExtractionResponse, UncertainSpan
from app.services.ocr_service import (
    LOW_CONFIDENCE_THRESHOLD,
    OcrUncertainSpan,
    check_tesseract_available,
    ocr_pil_image,
    render_pdf_pages_with_pymupdf,
)

ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png"}
ALLOWED_EXTENSIONS = {".pdf", *ALLOWED_IMAGE_EXTENSIONS}
MIN_MEANINGFUL_CHARS = 20
logger = logging.getLogger(__name__)

_UNCERTAIN_MARKER_PATTERN = re.compile(
    r"\[(?:unclear|illegible|uncertain|ocr\s+uncertainty)\]"
    r"|\b\d[\d,]*(?:\.\d+)?\?[\d,]*(?:\.\d+)?\b",
    re.IGNORECASE,
)


def _alnum_count(text: str) -> int:
    return sum(1 for ch in text if ch.isalnum())


def _detect_uncertain_spans(text: str) -> list[UncertainSpan]:
    return [
        UncertainSpan(
            start=match.start(),
            end=match.end(),
            text=match.group(),
            source="marker",
        )
        for match in _UNCERTAIN_MARKER_PATTERN.finditer(text)
    ]


def _merge_uncertain_spans(
    text: str, ocr_spans: list[OcrUncertainSpan]
) -> list[UncertainSpan]:
    spans = _detect_uncertain_spans(text)
    spans.extend(
        UncertainSpan(
            start=span.start,
            end=span.end,
            text=span.text,
            confidence=span.confidence,
            source="ocr",
        )
        for span in ocr_spans
        if 0 <= span.start < span.end <= len(text) and text[span.start : span.end] == span.text
    )
    unique = {(span.start, span.end): span for span in spans}
    return sorted(unique.values(), key=lambda span: (span.start, span.end))


def _detect_uncertain_lines(text: str) -> list[int]:
    return sorted({text.count("\n", 0, span.start) + 1 for span in _detect_uncertain_spans(text)})


def _is_valid_image_bytes(ext: str, content: bytes) -> bool:
    if ext in {".jpg", ".jpeg"}:
        return content.startswith(b"\xff\xd8\xff")
    if ext == ".png":
        return content.startswith(b"\x89PNG\r\n\x1a\n")
    return False


def _extract_image_report(
    safe_name: str,
    ext: str,
    file_bytes: bytes,
    settings: Settings,
) -> ExtractionResponse:
    size_bytes = len(file_bytes)
    file_label = f"{ext.lstrip('.').upper()} Image"

    if not _is_valid_image_bytes(ext, file_bytes):
        return ExtractionResponse(
            status="error",
            filename=safe_name,
            fileType=file_label,
            fileSizeBytes=size_bytes,
            pageCount=0,
            extractedText="",
            errorCode="CORRUPT_OR_ENCRYPTED_PDF",
            errorMessage="The image file appears corrupted or does not match its extension.",
            guidance=[
                "Upload a valid JPG, JPEG, PNG, or PDF file.",
            ],
        )

    try:
        with Image.open(io.BytesIO(file_bytes)) as img:
            img.load()
            loaded_image = img.copy()
    except (UnidentifiedImageError, OSError):
        return ExtractionResponse(
            status="error",
            filename=safe_name,
            fileType=file_label,
            fileSizeBytes=size_bytes,
            pageCount=0,
            extractedText="",
            errorCode="CORRUPT_OR_ENCRYPTED_PDF",
            errorMessage="The uploaded image could not be decoded.",
            guidance=[
                "Take a fresh photo or export the report as a PDF.",
            ],
        )

    if not settings.ocr_enabled:
        return ExtractionResponse(
            status="error",
            filename=safe_name,
            fileType=file_label,
            fileSizeBytes=size_bytes,
            pageCount=1,
            extractedText="",
            requiresOcr=True,
            errorCode="OCR_REQUIRED",
            errorMessage=(
                "This image requires Optical Character Recognition (OCR), which is disabled "
                "(OCR_ENABLED=false) on this server."
            ),
            guidance=[
                "Upload the original digital PDF from your lab or clinic portal if available.",
                "Or enable OCR on the server with Tesseract OCR installed.",
            ],
        )

    available, version_or_reason = check_tesseract_available(settings)
    if not available:
        return ExtractionResponse(
            status="error",
            filename=safe_name,
            fileType=file_label,
            fileSizeBytes=size_bytes,
            pageCount=1,
            extractedText="",
            requiresOcr=True,
            errorCode="OCR_ENGINE_MISSING",
            errorMessage=(
                f"This image requires OCR, but the Tesseract engine is unavailable: {version_or_reason}"
            ),
            guidance=[
                "Install Tesseract OCR on the server and ensure it is on PATH or set TESSERACT_CMD.",
                "Or upload a digitally generated PDF with selectable text.",
            ],
        )

    try:
        ocr_res = ocr_pil_image(loaded_image, settings)
    except (TesseractNotFoundError, TesseractError, OSError):
        return ExtractionResponse(
            status="error",
            filename=safe_name,
            fileType=file_label,
            fileSizeBytes=size_bytes,
            pageCount=1,
            extractedText="",
            requiresOcr=True,
            errorCode="OCR_FAILED",
            errorMessage="Tesseract OCR could not process this image.",
            guidance=[
                "Ensure the image is clear, well-lit, and upright, or upload a digital PDF.",
            ],
        )

    if _alnum_count(ocr_res.text) < MIN_MEANINGFUL_CHARS:
        return ExtractionResponse(
            status="error",
            filename=safe_name,
            fileType=file_label,
            fileSizeBytes=size_bytes,
            pageCount=1,
            extractedText="",
            requiresOcr=True,
            ocrUsed=True,
            ocrEngineVersion=version_or_reason,
            unreadablePages=[1],
            errorCode="OCR_NO_READABLE_TEXT",
            errorMessage=(
                "OCR ran on this image, but no usable medical report text could be recognized. "
                "The image may be blank, blurry, or low contrast."
            ),
            guidance=[
                "Take a sharper, well-lit photo with the full page flat and legible.",
                "Upload the original digital PDF from your clinic or laboratory if available.",
            ],
        )

    uncertain_spans = _merge_uncertain_spans(ocr_res.text, ocr_res.uncertain_spans)
    uncertain = sorted(
        set(
            [ocr_res.text.count("\n", 0, span.start) + 1 for span in uncertain_spans]
            + ocr_res.low_confidence_lines
        )
    )
    warnings = [
        "Text was extracted using OCR. Please verify all numbers, decimal points, units, and abbreviations against your original document."
    ]
    if ocr_res.mean_confidence is not None and ocr_res.mean_confidence < LOW_CONFIDENCE_THRESHOLD:
        warnings.append(
            f"OCR recognition confidence was relatively low ({ocr_res.mean_confidence}%). Review the extracted text carefully."
        )

    page = ExtractionPage(
        pageNumber=1,
        text=ocr_res.text,
        uncertainLines=uncertain,
        uncertainSpans=uncertain_spans,
        extractionMethod="ocr",
        ocrConfidence=ocr_res.mean_confidence,
        warning=warnings[-1] if ocr_res.mean_confidence and ocr_res.mean_confidence < LOW_CONFIDENCE_THRESHOLD else None,
    )

    return ExtractionResponse(
        status="partial",
        filename=safe_name,
        fileType=f"{file_label} (OCR)",
        fileSizeBytes=size_bytes,
        pageCount=1,
        extractedText=ocr_res.text,
        pages=[page],
        uncertainSpans=uncertain_spans,
        uncertainCount=len(uncertain_spans),
        requiresOcr=False,
        ocrUsed=True,
        ocrEngineVersion=version_or_reason,
        warnings=warnings,
    )


def extract_report_content(
    filename: str,
    content_type: str | None,
    file_bytes: bytes,
    settings: Settings,
) -> ExtractionResponse:
    """
    Validates uploaded medical report files and extracts readable text.
    Attempts digital PDF text extraction first via pypdf; for pages with
    insufficient digital text, renders only those pages with PyMuPDF at the
    configured DPI and runs Tesseract OCR. Combines pages in exact page order.
    Processes temporary files strictly inside an auto-cleaned TemporaryDirectory.
    """
    safe_name = Path(filename or "uploaded_report").name
    ext = Path(safe_name).suffix.lower()
    size_bytes = len(file_bytes)

    if size_bytes == 0:
        return ExtractionResponse(
            status="error",
            filename=safe_name,
            fileType="Empty file",
            fileSizeBytes=0,
            pageCount=0,
            extractedText="",
            errorCode="EMPTY_FILE",
            errorMessage="This file is empty (0 bytes). Please upload a complete report.",
            guidance=[
                "Verify that the file finished downloading or exporting before uploading.",
                "Select a PDF, JPG, JPEG, or PNG document up to 20 MB.",
            ],
        )

    if size_bytes > settings.max_upload_size_bytes:
        return ExtractionResponse(
            status="error",
            filename=safe_name,
            fileType=ext.lstrip(".").upper() or "Unknown",
            fileSizeBytes=size_bytes,
            pageCount=0,
            extractedText="",
            errorCode="FILE_TOO_LARGE",
            errorMessage=f"This file exceeds the {settings.max_upload_size_mb} MB limit.",
            guidance=[
                f"Reduce the file size below {settings.max_upload_size_mb} MB.",
                "Upload one report document at a time.",
            ],
        )

    if ext not in ALLOWED_EXTENSIONS:
        return ExtractionResponse(
            status="error",
            filename=safe_name,
            fileType=content_type or "Unsupported",
            fileSizeBytes=size_bytes,
            pageCount=0,
            extractedText="",
            errorCode="UNSUPPORTED_FORMAT",
            errorMessage="This file format is not supported. Supported formats: PDF, JPG, JPEG, PNG.",
            guidance=[
                "Save or export your medical report as a PDF, JPG, or PNG.",
                "Avoid uploading Word documents, spreadsheets, or executable files.",
            ],
        )

    if ext in ALLOWED_IMAGE_EXTENSIONS:
        return _extract_image_report(safe_name, ext, file_bytes, settings)

    if not file_bytes.startswith(b"%PDF-"):
        return ExtractionResponse(
            status="error",
            filename=safe_name,
            fileType="Invalid PDF",
            fileSizeBytes=size_bytes,
            pageCount=0,
            extractedText="",
            errorCode="CORRUPT_OR_ENCRYPTED_PDF",
            errorMessage="This file does not appear to be a valid PDF document.",
            guidance=[
                "Verify the file opens normally in a PDF viewer.",
                "Re-export or download the original PDF from your clinic or laboratory.",
            ],
        )

    with tempfile.TemporaryDirectory(prefix="hri_upload_") as tmp_dir:
        tmp_path = os.path.join(tmp_dir, "report.pdf")
        with open(tmp_path, "wb") as tmp_file:
            tmp_file.write(file_bytes)

        try:
            with open(tmp_path, "rb") as fh:
                reader = PdfReader(io.BytesIO(fh.read()))
                if reader.is_encrypted:
                    try:
                        decrypt_result = reader.decrypt("")
                        if decrypt_result == 0:
                            raise PdfReadError("Encrypted PDF requires password")
                    except Exception:
                        return ExtractionResponse(
                            status="error",
                            filename=safe_name,
                            fileType="Encrypted PDF",
                            fileSizeBytes=size_bytes,
                            pageCount=0,
                            extractedText="",
                            errorCode="CORRUPT_OR_ENCRYPTED_PDF",
                            errorMessage="This PDF is password-protected and cannot be read automatically.",
                            guidance=[
                                "Unlock or print-to-PDF an unencrypted copy before uploading.",
                                "Do not share passwords with external tools.",
                            ],
                        )

                total_pages = len(reader.pages)
                digital_texts: list[str] = []
                pages_needing_ocr: list[int] = []

                for idx, page in enumerate(reader.pages):
                    raw_text = (page.extract_text() or "").strip()
                    digital_texts.append(raw_text)
                    if _alnum_count(raw_text) < MIN_MEANINGFUL_CHARS:
                        pages_needing_ocr.append(idx)

            ocr_used = False
            ocr_version: str | None = None
            ocr_results: dict[
                int, tuple[str, float | None, list[int], list[OcrUncertainSpan]]
            ] = {}
            warnings: list[str] = []
            unreadable_pages: list[int] = []

            if pages_needing_ocr:
                if not settings.ocr_enabled:
                    if len(pages_needing_ocr) == total_pages:
                        return ExtractionResponse(
                            status="error",
                            filename=safe_name,
                            fileType="Scanned / Image PDF",
                            fileSizeBytes=size_bytes,
                            pageCount=total_pages,
                            extractedText="",
                            requiresOcr=True,
                            errorCode="OCR_REQUIRED",
                            errorMessage=(
                                "This PDF appears to contain scanned images with no readable embedded text, "
                                "and OCR is disabled (OCR_ENABLED=false) on this server."
                            ),
                            guidance=[
                                "Upload the original digital PDF (with selectable text) if available.",
                                "Or enable OCR_ENABLED=true on the server with Tesseract OCR installed.",
                            ],
                        )
                    skipped = ", ".join(str(i + 1) for i in pages_needing_ocr)
                    warnings.append(
                        f"Pages [{skipped}] had no selectable text and were skipped because OCR is disabled."
                    )
                    unreadable_pages.extend(i + 1 for i in pages_needing_ocr)
                else:
                    available, version_or_reason = check_tesseract_available(settings)
                    if not available:
                        if len(pages_needing_ocr) == total_pages:
                            return ExtractionResponse(
                                status="error",
                                filename=safe_name,
                                fileType="Scanned / Image PDF",
                                fileSizeBytes=size_bytes,
                                pageCount=total_pages,
                                extractedText="",
                                requiresOcr=True,
                                errorCode="OCR_ENGINE_MISSING",
                                errorMessage=(
                                    "This scanned PDF requires OCR, but the Tesseract engine is unavailable: "
                                    f"{version_or_reason}"
                                ),
                                guidance=[
                                    "Install Tesseract OCR on the server and ensure it is on PATH or set TESSERACT_CMD.",
                                    "Or upload a digitally generated PDF with selectable text.",
                                ],
                            )
                        skipped = ", ".join(str(i + 1) for i in pages_needing_ocr)
                        warnings.append(
                            f"Pages [{skipped}] appear scanned and could not be OCR-processed ({version_or_reason})."
                        )
                        unreadable_pages.extend(i + 1 for i in pages_needing_ocr)
                    else:
                        ocr_version = version_or_reason
                        rendered_images = render_pdf_pages_with_pymupdf(
                            tmp_path, pages_needing_ocr, settings.ocr_dpi
                        )
                        for idx in pages_needing_ocr:
                            img = rendered_images.get(idx)
                            if img is None:
                                unreadable_pages.append(idx + 1)
                                continue
                            res = ocr_pil_image(img, settings)
                            if _alnum_count(res.text) >= MIN_MEANINGFUL_CHARS:
                                ocr_used = True
                                ocr_results[idx] = (
                                    res.text,
                                    res.mean_confidence,
                                    res.low_confidence_lines,
                                    res.uncertain_spans,
                                )
                            else:
                                unreadable_pages.append(idx + 1)
                                ocr_results[idx] = ("", res.mean_confidence, [], [])

            # Combine digital and OCR pages in exact 1..N page order without duplication.
            pages_out: list[ExtractionPage] = []
            combined_chunks: list[str] = []
            total_uncertain = 0
            ocr_page_numbers: list[int] = []
            low_conf_pages: list[int] = []

            for idx in range(total_pages):
                page_num = idx + 1
                if idx not in pages_needing_ocr:
                    page_text = digital_texts[idx]
                    uncertain_spans = _detect_uncertain_spans(page_text)
                    uncertain = sorted(
                        {page_text.count("\n", 0, span.start) + 1 for span in uncertain_spans}
                    )
                    total_uncertain += len(uncertain_spans)
                    pages_out.append(
                        ExtractionPage(
                            pageNumber=page_num,
                            text=page_text,
                            uncertainLines=uncertain,
                            uncertainSpans=uncertain_spans,
                            extractionMethod="digital",
                        )
                    )
                    combined_chunks.append(page_text)
                elif idx in ocr_results and _alnum_count(ocr_results[idx][0]) >= MIN_MEANINGFUL_CHARS:
                    ocr_text, mean_conf, low_lines, low_spans = ocr_results[idx]
                    ocr_page_numbers.append(page_num)
                    uncertain_spans = _merge_uncertain_spans(ocr_text, low_spans)
                    uncertain = sorted(
                        set(
                            [
                                ocr_text.count("\n", 0, span.start) + 1
                                for span in uncertain_spans
                            ]
                            + low_lines
                        )
                    )
                    total_uncertain += len(uncertain_spans)
                    page_warn = None
                    if mean_conf is not None and mean_conf < LOW_CONFIDENCE_THRESHOLD:
                        low_conf_pages.append(page_num)
                        page_warn = f"Low OCR confidence ({mean_conf}%). Verify digits and units."
                    pages_out.append(
                        ExtractionPage(
                            pageNumber=page_num,
                            text=ocr_text,
                            uncertainLines=uncertain,
                            uncertainSpans=uncertain_spans,
                            extractionMethod="ocr",
                            ocrConfidence=mean_conf,
                            warning=page_warn,
                        )
                    )
                    combined_chunks.append(ocr_text)
                else:
                    if page_num not in unreadable_pages:
                        unreadable_pages.append(page_num)
                    pages_out.append(
                        ExtractionPage(
                            pageNumber=page_num,
                            text="",
                            uncertainLines=[],
                            extractionMethod="unreadable",
                            warning="Little or no readable text could be recognized on this page.",
                        )
                    )

            full_text = "\n\n".join(chunk for chunk in combined_chunks if chunk).strip()
            global_uncertain_spans: list[UncertainSpan] = []
            search_from = 0
            for page in pages_out:
                if not page.text:
                    continue
                page_start = full_text.find(page.text, search_from)
                if page_start < 0:
                    continue
                global_uncertain_spans.extend(
                    UncertainSpan(
                        start=page_start + span.start,
                        end=page_start + span.end,
                        text=span.text,
                        confidence=span.confidence,
                        source=span.source,
                    )
                    for span in page.uncertainSpans
                )
                search_from = page_start + len(page.text) + 2
            total_uncertain = len(global_uncertain_spans)

            if _alnum_count(full_text) < MIN_MEANINGFUL_CHARS:
                return ExtractionResponse(
                    status="error",
                    filename=safe_name,
                    fileType="Scanned / Unreadable PDF",
                    fileSizeBytes=size_bytes,
                    pageCount=total_pages,
                    extractedText="",
                    pages=pages_out,
                    requiresOcr=True,
                    ocrUsed=ocr_used,
                    ocrEngineVersion=ocr_version,
                    unreadablePages=sorted(set(unreadable_pages)),
                    errorCode="OCR_NO_READABLE_TEXT",
                    errorMessage=(
                        "No usable medical report text could be recognized from this PDF. "
                        "Pages may be blank, blurry, or image-only without legible text."
                    ),
                    guidance=[
                        "Upload a sharper, higher-contrast scan or the original digital PDF.",
                        "Verify the document is not blank before uploading.",
                    ],
                )

            if ocr_page_numbers:
                warnings.insert(
                    0,
                    f"OCR was used on page(s) {ocr_page_numbers}. OCR output may contain misread characters—"
                    "please verify all numbers, decimal points, units, and abbreviations against your original report.",
                )
            if low_conf_pages:
                warnings.append(
                    f"OCR confidence was low on page(s) {low_conf_pages}. Double-check values on those pages."
                )
            if unreadable_pages:
                warnings.append(
                    f"Page(s) {sorted(set(unreadable_pages))} produced little or no usable text and could not be read reliably."
                )

            has_warnings = bool(warnings) or total_uncertain > 0 or ocr_used
            if ocr_used and len(ocr_page_numbers) < total_pages:
                file_type_label = "Mixed PDF (Digital + OCR)"
            elif ocr_used:
                file_type_label = "Scanned PDF (OCR)"
            else:
                file_type_label = "PDF Document"

            return ExtractionResponse(
                status="partial" if has_warnings else "success",
                filename=safe_name,
                fileType=file_type_label,
                fileSizeBytes=size_bytes,
                pageCount=total_pages,
                extractedText=full_text,
                pages=pages_out,
                uncertainSpans=global_uncertain_spans,
                uncertainCount=total_uncertain,
                requiresOcr=False,
                ocrUsed=ocr_used,
                ocrEngineVersion=ocr_version,
                unreadablePages=sorted(set(unreadable_pages)),
                warnings=warnings,
            )

        except PdfReadError:
            return ExtractionResponse(
                status="error",
                filename=safe_name,
                fileType="Corrupted PDF",
                fileSizeBytes=size_bytes,
                pageCount=0,
                extractedText="",
                errorCode="CORRUPT_OR_ENCRYPTED_PDF",
                errorMessage="This PDF appears corrupted or malformed and could not be parsed.",
                guidance=[
                    "Try opening and re-saving the PDF in a PDF viewer.",
                    "Upload a fresh copy downloaded from your healthcare portal.",
                ],
            )
        except Exception as exc:
            logger.warning("PDF extraction failed (%s)", type(exc).__name__)
            return ExtractionResponse(
                status="error",
                filename=safe_name,
                fileType="Unreadable PDF",
                fileSizeBytes=size_bytes,
                pageCount=0,
                extractedText="",
                errorCode="EXTRACTION_FAILED",
                errorMessage="An unexpected error occurred while reading this PDF.",
                guidance=[
                    "Try uploading a different copy of the report.",
                ],
            )
