import io
import os
import tempfile
from fpdf import FPDF
from fastapi.testclient import TestClient
from PIL import Image, ImageDraw
from pypdf import PdfWriter

from app.core.config import Settings, get_settings
from app.main import app
from app.services.ocr_service import OcrPageResult, OcrUncertainSpan, ocr_pil_image

client = TestClient(app)


def _build_pdf_bytes(lines: list[str]) -> bytes:
    pdf = FPDF()
    pdf.add_page()
    pdf.set_font("Helvetica", size=11)
    for line in lines:
        pdf.cell(0, 8, text=line, new_x="LMARGIN", new_y="NEXT")
    return bytes(pdf.output())


def _build_image_only_pdf_bytes(lines: list[str]) -> bytes:
    """Builds a PDF whose pages are embedded raster images (no selectable PDF text)."""
    img = Image.new("RGB", (1000, 500), color="white")
    draw = ImageDraw.Draw(img)
    y = 40
    for line in lines:
        draw.text((40, y), line, fill="black")
        y += 32
    img_buf = io.BytesIO()
    img.save(img_buf, format="PNG")
    img_buf.seek(0)

    pdf = FPDF()
    pdf.add_page()
    pdf.image(img_buf, x=10, y=10, w=180)
    return bytes(pdf.output())


def _build_mixed_pdf_bytes(digital_lines: list[str], scanned_lines: list[str]) -> bytes:
    """Builds a 2-page PDF: Page 1 digital text, Page 2 image-only scanned page."""
    img = Image.new("RGB", (1000, 500), color="white")
    draw = ImageDraw.Draw(img)
    y = 40
    for line in scanned_lines:
        draw.text((40, y), line, fill="black")
        y += 32
    img_buf = io.BytesIO()
    img.save(img_buf, format="PNG")
    img_buf.seek(0)

    pdf = FPDF()
    pdf.add_page()
    pdf.set_font("Helvetica", size=11)
    for line in digital_lines:
        pdf.cell(0, 8, text=line, new_x="LMARGIN", new_y="NEXT")
    pdf.add_page()
    pdf.image(img_buf, x=10, y=10, w=180)
    return bytes(pdf.output())


def _build_blank_pdf_bytes() -> bytes:
    writer = PdfWriter()
    writer.add_blank_page(width=200, height=200)
    buf = io.BytesIO()
    writer.write(buf)
    return buf.getvalue()


def _build_encrypted_pdf_bytes() -> bytes:
    writer = PdfWriter()
    writer.add_blank_page(width=200, height=200)
    writer.encrypt("secret123")
    buf = io.BytesIO()
    writer.write(buf)
    return buf.getvalue()


def test_extract_valid_digital_pdf_and_cleanup_temp_files():
    before_dirs = {d for d in os.listdir(tempfile.gettempdir()) if d.startswith("hri_upload_")}
    pdf_bytes = _build_pdf_bytes(
        [
            "LABORATORY REPORT - COMPLETE BLOOD COUNT",
            "Hemoglobin (Hb): 10.8 g/dL (Ref: 12.0 - 15.5 g/dL)",
            "MCV: 7?.4 fL (Ref: 80.0 - 100.0 fL)",
        ]
    )

    response = client.post(
        "/api/reports/extract",
        files={"file": ("cbc_sample.pdf", pdf_bytes, "application/pdf")},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "partial"
    assert data["uncertainCount"] == 1
    assert data["ocrUsed"] is False
    assert data["pages"][0]["extractionMethod"] == "digital"
    assert "Hemoglobin" in data["extractedText"]

    after_dirs = {d for d in os.listdir(tempfile.gettempdir()) if d.startswith("hri_upload_")}
    assert after_dirs == before_dirs


def test_extract_flags_numeric_uncertainty_not_question_punctuation():
    pdf_bytes = _build_pdf_bytes(
        [
            "LABORATORY REPORT - COMPLETE BLOOD COUNT",
            "Patient asks: Is this result expected?",
            "MCV: 7?.4 fL",
        ]
    )
    response = client.post(
        "/api/reports/extract",
        files={"file": ("uncertain.pdf", pdf_bytes, "application/pdf")},
    )

    assert response.status_code == 200
    data = response.json()
    assert data["uncertainCount"] == 1
    assert len(data["uncertainSpans"]) == 1
    span = data["uncertainSpans"][0]
    assert span["text"] == "7?.4"
    assert span["source"] == "marker"
    assert data["extractedText"][span["start"] : span["end"]] == span["text"]


def test_ocr_confidence_is_attached_to_the_exact_low_confidence_word(monkeypatch):
    monkeypatch.setattr(
        "app.services.ocr_service.resolve_tesseract_command",
        lambda _settings: "tesseract-test",
    )
    monkeypatch.setattr(
        "app.services.ocr_service.pytesseract.image_to_string",
        lambda *_args, **_kwargs: "Hemoglobin: 1l.4 g/dL",
    )
    monkeypatch.setattr(
        "app.services.ocr_service.pytesseract.image_to_data",
        lambda *_args, **_kwargs: {
            "text": ["Hemoglobin:", "1l.4", "g/dL"],
            "conf": ["95", "42", "95"],
            "block_num": ["1", "1", "1"],
            "par_num": ["1", "1", "1"],
            "line_num": ["1", "1", "1"],
        },
    )

    result = ocr_pil_image(Image.new("RGB", (640, 200), color="white"), Settings())

    assert len(result.uncertain_spans) == 1
    span = result.uncertain_spans[0]
    assert result.text[span.start : span.end] == "1l.4"
    assert span.confidence == 42


def test_extract_image_upload_returns_low_confidence_spans(monkeypatch):
    monkeypatch.setattr(
        "app.services.pdf_service.check_tesseract_available",
        lambda _settings: (True, "5.4.0"),
    )
    monkeypatch.setattr(
        "app.services.pdf_service.ocr_pil_image",
        lambda _image, _settings: OcrPageResult(
            text="CBC REPORT\nHemoglobin: 1l.4 g/dL",
            mean_confidence=72.0,
            low_confidence_lines=[2],
            uncertain_spans=[OcrUncertainSpan(23, 27, "1l.4", 42.0)],
        ),
    )
    image_buffer = io.BytesIO()
    Image.new("RGB", (400, 200), color="white").save(image_buffer, format="PNG")

    response = client.post(
        "/api/reports/extract",
        files={"file": ("scan.png", image_buffer.getvalue(), "image/png")},
    )

    assert response.status_code == 200
    data = response.json()
    assert data["uncertainCount"] == 1
    assert data["uncertainSpans"][0]["text"] == "1l.4"
    assert data["uncertainSpans"][0]["confidence"] == 42
    assert data["pages"][0]["uncertainLines"] == [2]


def test_extract_empty_file_rejected():
    response = client.post(
        "/api/reports/extract",
        files={"file": ("empty.pdf", b"", "application/pdf")},
    )
    assert response.status_code == 422
    assert response.json()["detail"]["errorCode"] == "EMPTY_FILE"


def test_extract_unsupported_format_rejected():
    response = client.post(
        "/api/reports/extract",
        files={"file": ("notes.txt", b"hello", "text/plain")},
    )
    assert response.status_code == 422
    assert response.json()["detail"]["errorCode"] == "UNSUPPORTED_FORMAT"


def test_extract_corrupt_pdf_rejected():
    response = client.post(
        "/api/reports/extract",
        files={"file": ("broken.pdf", b"%PDF-1.4\ncorrupt-body", "application/pdf")},
    )
    assert response.status_code == 422
    assert response.json()["detail"]["errorCode"] == "CORRUPT_OR_ENCRYPTED_PDF"


def test_extract_encrypted_pdf_rejected():
    encrypted = _build_encrypted_pdf_bytes()
    response = client.post(
        "/api/reports/extract",
        files={"file": ("locked.pdf", encrypted, "application/pdf")},
    )
    assert response.status_code == 422
    assert response.json()["detail"]["errorCode"] == "CORRUPT_OR_ENCRYPTED_PDF"


def test_extract_ocr_disabled_configuration():
    app.dependency_overrides[get_settings] = lambda: Settings(ocr_enabled=False)
    try:
        scanned = _build_image_only_pdf_bytes(["Hemoglobin: 11.2 g/dL"])
        response = client.post(
            "/api/reports/extract",
            files={"file": ("scanned.pdf", scanned, "application/pdf")},
        )
        assert response.status_code == 422
        detail = response.json()["detail"]
        assert detail["errorCode"] == "OCR_REQUIRED"
        assert detail["requiresOcr"] is True
    finally:
        app.dependency_overrides.clear()


def test_extract_missing_tesseract_executable_handled_gracefully(monkeypatch):
    monkeypatch.setattr(
        "app.services.ocr_service.resolve_tesseract_command",
        lambda _settings: None,
    )
    app.dependency_overrides[get_settings] = lambda: Settings(ocr_enabled=True, tesseract_cmd="")
    try:
        scanned = _build_image_only_pdf_bytes(["Hemoglobin: 11.2 g/dL"])
        response = client.post(
            "/api/reports/extract",
            files={"file": ("scanned.pdf", scanned, "application/pdf")},
        )
        assert response.status_code == 422
        detail = response.json()["detail"]
        assert detail["errorCode"] == "OCR_ENGINE_MISSING"
        assert detail["requiresOcr"] is True
    finally:
        app.dependency_overrides.clear()


def test_extract_image_only_scanned_pdf_via_pymupdf_and_ocr(monkeypatch):
    before_dirs = {d for d in os.listdir(tempfile.gettempdir()) if d.startswith("hri_upload_")}
    rendered_sizes: list[tuple[int, int]] = []

    monkeypatch.setattr(
        "app.services.pdf_service.check_tesseract_available",
        lambda _s: (True, "5.5.0"),
    )

    def fake_ocr(img, _settings):
        rendered_sizes.append(img.size)
        return OcrPageResult(
            text="LABORATORY REPORT\nHemoglobin (Hb): 11.4 g/dL (Ref: 12.0 - 15.5 g/dL)",
            mean_confidence=91.5,
            low_confidence_lines=[],
        )

    monkeypatch.setattr("app.services.pdf_service.ocr_pil_image", fake_ocr)

    scanned_pdf = _build_image_only_pdf_bytes(["Hemoglobin (Hb): 11.4 g/dL"])
    response = client.post(
        "/api/reports/extract",
        files={"file": ("scanned_cbc.pdf", scanned_pdf, "application/pdf")},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "partial"
    assert data["ocrUsed"] is True
    assert data["ocrEngineVersion"] == "5.5.0"
    assert data["pages"][0]["extractionMethod"] == "ocr"
    assert "Hemoglobin (Hb): 11.4 g/dL" in data["extractedText"]
    assert any("OCR was used" in w for w in data["warnings"])
    # Verify PyMuPDF actually rendered the page at high DPI (~300 DPI on A4 > 2000px wide)
    assert rendered_sizes and rendered_sizes[0][0] > 1500

    # Verify OCR text flows cleanly into AI interpretation pipeline
    interp = client.post(
        "/api/reports/interpret",
        json={"filename": "scanned_cbc.pdf", "confirmedText": data["extractedText"]},
    )
    assert interp.status_code == 200
    assert interp.json()["reportCategory"] == "Laboratory & Blood Report"

    after_dirs = {d for d in os.listdir(tempfile.gettempdir()) if d.startswith("hri_upload_")}
    assert after_dirs == before_dirs


def test_extract_mixed_pdf_preserves_page_order_and_skips_digital_ocr(monkeypatch):
    ocr_calls = 0

    monkeypatch.setattr(
        "app.services.pdf_service.check_tesseract_available",
        lambda _s: (True, "5.5.0"),
    )

    def fake_ocr(_img, _settings):
        nonlocal ocr_calls
        ocr_calls += 1
        return OcrPageResult(
            text="Comment: Mild microcytic picture noted on scanned page 2.",
            mean_confidence=88.0,
            low_confidence_lines=[],
        )

    monkeypatch.setattr("app.services.pdf_service.ocr_pil_image", fake_ocr)

    mixed_pdf = _build_mixed_pdf_bytes(
        digital_lines=[
            "LABORATORY REPORT PAGE 1",
            "WBC Count: 7,400 /uL (Ref: 4,000 - 11,000 /uL)",
        ],
        scanned_lines=["Comment: Mild microcytic picture noted."],
    )

    response = client.post(
        "/api/reports/extract",
        files={"file": ("mixed_report.pdf", mixed_pdf, "application/pdf")},
    )
    assert response.status_code == 200
    data = response.json()
    assert ocr_calls == 1  # Page 1 digital text was NOT re-OCR'd
    assert data["pageCount"] == 2
    assert data["pages"][0]["extractionMethod"] == "digital"
    assert data["pages"][1]["extractionMethod"] == "ocr"
    assert data["extractedText"].index("WBC Count") < data["extractedText"].index("scanned page 2")


def test_extract_blank_pdf_returns_error_not_success(monkeypatch):
    monkeypatch.setattr(
        "app.services.pdf_service.check_tesseract_available",
        lambda _s: (True, "5.5.0"),
    )
    monkeypatch.setattr(
        "app.services.pdf_service.ocr_pil_image",
        lambda _img, _s: OcrPageResult(text="", mean_confidence=None, low_confidence_lines=[]),
    )

    blank = _build_blank_pdf_bytes()
    response = client.post(
        "/api/reports/extract",
        files={"file": ("blank.pdf", blank, "application/pdf")},
    )
    assert response.status_code == 422
    detail = response.json()["detail"]
    assert detail["errorCode"] == "OCR_NO_READABLE_TEXT"


def test_extract_unreadable_scanned_page_reported_in_mixed_pdf(monkeypatch):
    monkeypatch.setattr(
        "app.services.pdf_service.check_tesseract_available",
        lambda _s: (True, "5.5.0"),
    )
    monkeypatch.setattr(
        "app.services.pdf_service.ocr_pil_image",
        lambda _img, _s: OcrPageResult(text="x", mean_confidence=25.0, low_confidence_lines=[1]),
    )

    mixed_pdf = _build_mixed_pdf_bytes(
        digital_lines=[
            "LABORATORY REPORT PAGE 1",
            "Platelet Count: 245,000 /uL (Ref: 150,000 - 450,000 /uL)",
        ],
        scanned_lines=[""],
    )
    response = client.post(
        "/api/reports/extract",
        files={"file": ("partial_unreadable.pdf", mixed_pdf, "application/pdf")},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "partial"
    assert data["unreadablePages"] == [2]
    assert data["pages"][1]["extractionMethod"] == "unreadable"
    assert any("Page(s) [2]" in w for w in data["warnings"])
