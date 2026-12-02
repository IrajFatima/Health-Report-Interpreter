import pytest
from pydantic import ValidationError

from app.schemas.a2ui import A2UIMessage
from app.services.a2ui_service import validate_and_sanitize_a2ui_payload


def test_rejects_unsupported_component_type_in_schema():
    with pytest.raises(ValidationError):
        A2UIMessage.model_validate(
            {
                "type": "CustomHtmlWidget",
                "title": "Test",
                "text": "Should fail",
            }
        )


def test_rejects_script_injection_in_a2ui_message():
    with pytest.raises(ValidationError):
        A2UIMessage.model_validate(
            {
                "type": "SummaryCard",
                "title": "Overview",
                "text": "<script>alert('xss')</script>",
            }
        )


def test_validator_filters_unsupported_and_unsafe_components_with_fallback():
    raw_payload = {
        "reportCategory": "Laboratory & Blood Report",
        "dashboardLayout": {
            "primary": [
                {"type": "SummaryCard", "title": "Valid Summary", "text": "Plain English overview."},
                {"type": "ArbitraryWidget", "title": "Blocked", "text": "Should be rejected"},
                {"type": "FindingCard", "title": "Unsafe", "text": "javascript:alert(1)"},
            ],
            "secondary": [],
        },
        "sections": [],
    }

    validated = validate_and_sanitize_a2ui_payload(
        raw_payload,
        confirmed_text="Hemoglobin: 10.8 g/dL\nMCV: 7?.4 fL",
        is_mock=True,
        provider_label="Simulated local mock provider",
    )

    assert validated.rejectedComponentsCount == 2
    assert len(validated.dashboardLayout.primary) == 1
    assert validated.dashboardLayout.primary[0].type == "SummaryCard"
    # Auto-adds UncertaintyNotice because '?' was in confirmed_text
    assert any(m.type == "UncertaintyNotice" for m in validated.dashboardLayout.secondary)


def test_validator_provides_safe_fallback_when_all_primary_components_rejected():
    raw_payload = {
        "reportCategory": "Medical Report",
        "dashboardLayout": {
            "primary": [{"type": "UnknownCard", "title": "Bad", "text": "Invalid"}],
            "secondary": [],
        },
    }

    validated = validate_and_sanitize_a2ui_payload(
        raw_payload,
        confirmed_text="Simple report text",
        is_mock=False,
        provider_label="Test LLM",
    )

    assert validated.rejectedComponentsCount == 1
    assert len(validated.dashboardLayout.primary) == 1
    assert validated.dashboardLayout.primary[0].type == "UncertaintyNotice"
