import json
import httpx
import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import app
from app.services.ai_service import (
    AIProviderError,
    BaseAIProvider,
    GeminiProvider,
    OpenAICompatibleProvider,
)

client = TestClient(app)


def test_interpret_produces_different_a2ui_layouts_for_different_reports():
    lab_res = client.post(
        "/api/reports/interpret",
        json={
            "filename": "cbc.pdf",
            "confirmedText": (
                "LABORATORY REPORT — COMPLETE BLOOD COUNT (CBC)\n"
                "Hemoglobin (Hb): 10.8 g/dL (Ref: 12.0 - 15.5 g/dL)\n"
                "WBC Count: 7,400 /uL (Ref: 4,000 - 11,000 /uL)\n"
                "MCV: 7?.4 fL (Ref: 80.0 - 100.0 fL)\n"
                "Comment: Mild microcytic picture noted."
            ),
        },
    )
    assert lab_res.status_code == 200
    lab_data = lab_res.json()
    assert lab_data["isMock"] is True
    assert lab_data["reportCategory"] == "Laboratory & Blood Report"
    lab_primary_types = [m["type"] for m in lab_data["dashboardLayout"]["primary"]]
    assert "NumericalValueCard" in lab_primary_types
    assert "SummaryCard" in lab_primary_types
    assert "FindingCard" in lab_primary_types

    rx_res = client.post(
        "/api/reports/interpret",
        json={
            "filename": "rx.pdf",
            "confirmedText": (
                "OUTPATIENT MEDICATION RECORD\n"
                "Rx 1: Amoxicillin 500 mg — Take 1 capsule PO TID for 7 days.\n"
                "Notes: Complete the full course as directed."
            ),
        },
    )
    assert rx_res.status_code == 200
    rx_data = rx_res.json()
    assert rx_data["reportCategory"] == "Prescription"
    rx_primary_types = [m["type"] for m in rx_data["dashboardLayout"]["primary"]]
    assert "NumericalValueCard" not in rx_primary_types
    assert "InformationCard" in rx_primary_types
    assert rx_primary_types != lab_primary_types


def test_interpret_rejects_empty_text():
    res = client.post(
        "/api/reports/interpret",
        json={"filename": "empty.pdf", "confirmedText": "   "},
    )
    assert res.status_code == 400


def test_interpret_handles_ai_provider_error_cleanly(monkeypatch):
    class FailingProvider(BaseAIProvider):
        async def interpret(self, confirmed_text, filename, category_hint=None):
            raise AIProviderError(
                "Rate limit reached", error_code="AI_RATE_LIMIT", status_code=429
            )

    monkeypatch.setattr(
        "app.services.report_service.get_ai_provider",
        lambda _settings: FailingProvider(),
    )

    res = client.post(
        "/api/reports/interpret",
        json={"filename": "cbc.pdf", "confirmedText": "Hemoglobin: 12.5 g/dL"},
    )
    assert res.status_code == 429
    assert res.json()["detail"]["errorCode"] == "AI_RATE_LIMIT"


@pytest.mark.anyio
async def test_openai_compatible_provider_error_modes(monkeypatch):
    settings = Settings(
        ai_provider="openai_compatible",
        ai_api_key="sk-test-fake",
        ai_model="gpt-4o-mini",
        ai_base_url="https://api.example.com/v1",
        ai_timeout_seconds=5.0,
    )
    provider = OpenAICompatibleProvider(settings)

    def make_client_with_response(response_or_exc):
        class FakeClient:
            def __init__(self, *args, **kwargs):
                pass

            async def __aenter__(self):
                return self

            async def __aexit__(self, *args):
                return False

            async def post(self, *args, **kwargs):
                if isinstance(response_or_exc, Exception):
                    raise response_or_exc
                return response_or_exc

        return FakeClient

    # Timeout
    monkeypatch.setattr(
        "app.services.ai_service.httpx.AsyncClient",
        make_client_with_response(httpx.ReadTimeout("timeout")),
    )
    with pytest.raises(AIProviderError) as exc_timeout:
        await provider.interpret("Hb: 12 g/dL", "cbc.pdf")
    assert exc_timeout.value.error_code == "AI_TIMEOUT"

    # Invalid API key (401)
    req = httpx.Request("POST", "https://api.example.com/v1/chat/completions")
    monkeypatch.setattr(
        "app.services.ai_service.httpx.AsyncClient",
        make_client_with_response(httpx.Response(401, request=req)),
    )
    with pytest.raises(AIProviderError) as exc_auth:
        await provider.interpret("Hb: 12 g/dL", "cbc.pdf")
    assert exc_auth.value.error_code == "AI_AUTH_ERROR"

    # Rate limit (429)
    monkeypatch.setattr(
        "app.services.ai_service.httpx.AsyncClient",
        make_client_with_response(httpx.Response(429, request=req)),
    )
    with pytest.raises(AIProviderError) as exc_rate:
        await provider.interpret("Hb: 12 g/dL", "cbc.pdf")
    assert exc_rate.value.error_code == "AI_RATE_LIMIT"

    # Network failure
    monkeypatch.setattr(
        "app.services.ai_service.httpx.AsyncClient",
        make_client_with_response(httpx.ConnectError("network down", request=req)),
    )
    with pytest.raises(AIProviderError) as exc_net:
        await provider.interpret("Hb: 12 g/dL", "cbc.pdf")
    assert exc_net.value.error_code == "AI_NETWORK_ERROR"

    # Invalid JSON output
    monkeypatch.setattr(
        "app.services.ai_service.httpx.AsyncClient",
        make_client_with_response(
            httpx.Response(
                200,
                request=req,
                json={"choices": [{"message": {"content": "not valid json"}}]},
            )
        ),
    )
    with pytest.raises(AIProviderError) as exc_json:
        await provider.interpret("Hb: 12 g/dL", "cbc.pdf")
    assert exc_json.value.error_code == "AI_INVALID_OUTPUT"


@pytest.mark.anyio
async def test_gemini_uses_native_request_and_sanitizes_components(monkeypatch):
    settings = Settings(
        ai_provider="gemini",
        ai_model="gemini-flash-latest",
    )
    request = httpx.Request(
        "POST",
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent",
    )
    raw_output = {
        "reportCategory": "Laboratory & Blood Report",
        "dashboardLayout": {
            "primary": [{"type": "div", "title": "Unsafe", "text": "Not approved"}],
            "secondary": [],
        },
        "sections": [],
        "unresolvedTopics": [],
        "suggestedQuestions": [],
    }
    response = httpx.Response(
        200,
        request=request,
        json={
            "candidates": [
                {
                    "finishReason": "STOP",
                    "content": {"parts": [{"text": json.dumps(raw_output)}]},
                }
            ]
        },
    )
    captured: dict = {}

    class FakeClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            return False

        async def post(self, url, **kwargs):
            captured["url"] = url
            captured.update(kwargs)
            return response

    monkeypatch.setattr("app.services.ai_service.httpx.AsyncClient", FakeClient)
    provider = GeminiProvider(settings)
    result = await provider.interpret("Hb: 12 g/dL", "cbc.pdf")

    assert captured["url"] == str(request.url)
    assert "X-goog-api-key" in captured["headers"]
    assert "Authorization" not in captured["headers"]
    generation = captured["json"]["generationConfig"]
    assert generation["responseMimeType"] == "application/json"
    assert generation["responseSchema"]["properties"]["dashboardLayout"]
    assert "systemInstruction" in captured["json"]

    from app.services.a2ui_service import validate_and_sanitize_a2ui_payload

    sanitized = validate_and_sanitize_a2ui_payload(
        result,
        "Hb: 12 g/dL",
        is_mock=provider.is_mock,
        provider_label=provider.provider_label,
    )
    assert sanitized.rejectedComponentsCount == 1
    assert sanitized.dashboardLayout.primary[0].type == "UncertaintyNotice"


@pytest.mark.anyio
async def test_gemini_provider_maps_safety_auth_rate_limit_timeout_and_invalid_output(monkeypatch):
    settings = Settings(ai_provider="gemini")
    provider = GeminiProvider(settings)
    request = httpx.Request(
        "POST",
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent",
    )

    class FakeClient:
        def __init__(self, result):
            self.result = result

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            return False

        async def post(self, *args, **kwargs):
            if isinstance(self.result, Exception):
                raise self.result
            return self.result

    async def check_error(result, expected_code):
        monkeypatch.setattr(
            "app.services.ai_service.httpx.AsyncClient",
            lambda *args, **kwargs: FakeClient(result),
        )
        with pytest.raises(AIProviderError) as exc:
            await provider.interpret("Hb: 12 g/dL", "cbc.pdf")
        assert exc.value.error_code == expected_code

    await check_error(
        httpx.Response(401, request=request),
        "AI_AUTH_ERROR",
    )
    await check_error(
        httpx.Response(429, request=request),
        "AI_RATE_LIMIT",
    )
    await check_error(
        httpx.Response(
            200,
            request=request,
            json={"promptFeedback": {"blockReason": "SAFETY"}},
        ),
        "AI_SAFETY_BLOCK",
    )
    await check_error(
        httpx.Response(200, request=request, json={"candidates": []}),
        "AI_INVALID_OUTPUT",
    )
    await check_error(httpx.ReadTimeout("timeout"), "AI_TIMEOUT")
    await check_error(
        httpx.ConnectError("network down", request=request),
        "AI_NETWORK_ERROR",
    )
