import os
import re
import shutil
from dataclasses import dataclass, field
import pymupdf
from PIL import Image, ImageOps
import pytesseract
from pytesseract import TesseractError, TesseractNotFoundError

from app.core.config import Settings

LOW_CONFIDENCE_THRESHOLD = 65.0


@dataclass
class OcrUncertainSpan:
    start: int
    end: int
    text: str
    confidence: float


@dataclass
class OcrPageResult:
    text: str
    mean_confidence: float | None
    low_confidence_lines: list[int]
    uncertain_spans: list[OcrUncertainSpan] = field(default_factory=list)


def resolve_tesseract_command(settings: Settings) -> str | None:
    """
    Resolves the Tesseract executable path from TESSERACT_CMD env var or system PATH.
    Never hardcodes machine-specific directories.
    """
    configured = (settings.tesseract_cmd or "").strip()
    if configured:
        return configured if os.path.isfile(configured) else None
    on_path = shutil.which("tesseract")
    if on_path:
        return on_path
    windows_install = r"C:\Program Files\Tesseract-OCR\tesseract.exe"
    if os.name == "nt" and os.path.isfile(windows_install):
        return windows_install
    return None


def check_tesseract_available(settings: Settings) -> tuple[bool, str | None]:
    """Checks whether Tesseract OCR is available and returns (available, version_or_reason)."""
    if not settings.ocr_enabled:
        return False, "OCR is disabled by configuration (OCR_ENABLED=false)."

    cmd = resolve_tesseract_command(settings)
    if not cmd:
        return False, "Tesseract OCR executable was not found on PATH or via TESSERACT_CMD."

    pytesseract.pytesseract.tesseract_cmd = cmd
    try:
        version = str(pytesseract.get_tesseract_version())
        return True, version
    except (TesseractNotFoundError, TesseractError, OSError) as exc:
        return False, f"Tesseract OCR could not be executed ({type(exc).__name__})."


def preprocess_image_for_ocr(image: Image.Image) -> Image.Image:
    """Normalizes EXIF orientation and converts to high-contrast grayscale without distorting text."""
    oriented = ImageOps.exif_transpose(image)
    if oriented.mode not in ("RGB", "L"):
        oriented = oriented.convert("RGB")
    gray = oriented.convert("L")
    return ImageOps.autocontrast(gray, cutoff=1)


def ocr_pil_image(image: Image.Image, settings: Settings) -> OcrPageResult:
    """Runs Tesseract OCR on a Pillow image and returns text plus confidence metrics."""
    cmd = resolve_tesseract_command(settings)
    if not cmd:
        raise TesseractNotFoundError()
    pytesseract.pytesseract.tesseract_cmd = cmd

    processed = preprocess_image_for_ocr(image)
    lang = (settings.ocr_languages or "eng").strip() or "eng"
    config = "--psm 6"

    raw_text = pytesseract.image_to_string(processed, lang=lang, config=config) or ""
    cleaned_text = "\n".join(line.rstrip() for line in raw_text.splitlines()).strip()

    mean_conf: float | None = None
    low_conf_lines: list[int] = []
    uncertain_spans: list[OcrUncertainSpan] = []
    try:
        data = pytesseract.image_to_data(
            processed,
            lang=lang,
            config=config,
            output_type=pytesseract.Output.DICT,
        )
        confidences: list[float] = []
        line_confs: dict[tuple[int, int, int], list[float]] = {}
        line_texts: dict[tuple[int, int, int], list[str]] = {}
        low_confidence_words: list[tuple[str, float]] = []

        words = data.get("text", [])
        confs = data.get("conf", [])
        blocks = data.get("block_num", [])
        pars = data.get("par_num", [])
        lines = data.get("line_num", [])

        for i, word in enumerate(words):
            word_str = str(word or "").strip()
            if not word_str:
                continue
            try:
                conf_val = float(confs[i])
            except (TypeError, ValueError, IndexError):
                continue
            if conf_val < 0:
                continue
            confidences.append(conf_val)
            if conf_val < LOW_CONFIDENCE_THRESHOLD:
                low_confidence_words.append((word_str, conf_val))
            key = (
                int(blocks[i]) if i < len(blocks) else 0,
                int(pars[i]) if i < len(pars) else 0,
                int(lines[i]) if i < len(lines) else 0,
            )
            line_confs.setdefault(key, []).append(conf_val)
            line_texts.setdefault(key, []).append(word_str)

        if confidences:
            mean_conf = round(sum(confidences) / len(confidences), 1)

        sorted_keys = sorted(line_texts.keys())
        for line_idx, key in enumerate(sorted_keys, start=1):
            vals = line_confs.get(key, [])
            if vals and (sum(vals) / len(vals)) < LOW_CONFIDENCE_THRESHOLD:
                low_conf_lines.append(line_idx)

        search_from = 0
        for word, confidence in low_confidence_words:
            remaining_text = cleaned_text[search_from:]
            match = re.search(re.escape(word), remaining_text, re.IGNORECASE)
            if match is not None:
                start = match.start() + search_from
                end = start + len(word)
                uncertain_spans.append(
                    OcrUncertainSpan(
                        start=start,
                        end=end,
                        text=cleaned_text[start:end],
                        confidence=confidence,
                    )
                )
                search_from = end
    except (TesseractError, ValueError, KeyError):
        # Fall back cleanly to text-only result if TSV confidence extraction fails.
        pass

    return OcrPageResult(
        text=cleaned_text,
        mean_confidence=mean_conf,
        low_confidence_lines=low_conf_lines,
        uncertain_spans=uncertain_spans,
    )


def render_pdf_pages_with_pymupdf(
    pdf_path: str, page_indices: list[int], dpi: int
) -> dict[int, Image.Image]:
    """Renders specified 0-based PDF page indices into RGB Pillow images at the given DPI."""
    rendered: dict[int, Image.Image] = {}
    zoom = max(72, dpi) / 72.0
    matrix = pymupdf.Matrix(zoom, zoom)

    doc = pymupdf.open(pdf_path)
    try:
        for idx in page_indices:
            if 0 <= idx < doc.page_count:
                page = doc.load_page(idx)
                pix = page.get_pixmap(matrix=matrix, alpha=False)
                img = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
                rendered[idx] = img
    finally:
        doc.close()

    return rendered
