from typing import Any
from pydantic import ValidationError

from app.schemas.a2ui import (
    A2UI_ALLOWLIST,
    A2UIDashboardLayout,
    A2UIInterpretationResponse,
    A2UIMessage,
    A2UISection,
)
from app.services.ai_service import has_uncertainty_marker

NON_DIAGNOSTIC_DISCLAIMER = (
    "This explanation is for informational understanding only. It does not diagnose medical "
    "conditions, prescribe medications, or replace advice from a qualified healthcare professional."
)


def _validate_message_list(raw_items: Any) -> tuple[list[A2UIMessage], int]:
    if not isinstance(raw_items, list):
        return [], 1

    valid: list[A2UIMessage] = []
    rejected = 0
    for item in raw_items:
        if not isinstance(item, dict) or item.get("type") not in A2UI_ALLOWLIST:
            rejected += 1
            continue
        try:
            valid.append(A2UIMessage.model_validate(item))
        except ValidationError:
            rejected += 1
    return valid, rejected


def validate_and_sanitize_a2ui_payload(
    raw_payload: dict[str, Any],
    confirmed_text: str,
    *,
    is_mock: bool,
    provider_label: str,
) -> A2UIInterpretationResponse:
    """
    Validates AI-produced A2UI structured payloads against the strict allowlist.
    Unsupported or unsafe components are rejected and counted rather than rendered.
    Guarantees a safe fallback UI if all components fail validation.
    """
    rejected_count = 0

    layout_raw = raw_payload.get("dashboardLayout") or {}
    if not isinstance(layout_raw, dict):
        layout_raw = {}

    primary_msgs, rej_p = _validate_message_list(layout_raw.get("primary", []))
    secondary_msgs, rej_s = _validate_message_list(layout_raw.get("secondary", []))
    rejected_count += rej_p + rej_s

    sections_out: list[A2UISection] = []
    raw_sections = raw_payload.get("sections", [])
    if isinstance(raw_sections, list):
        for idx, sec in enumerate(raw_sections):
            if not isinstance(sec, dict):
                rejected_count += 1
                continue
            sec_msgs, rej_sec = _validate_message_list(sec.get("messages", []))
            rejected_count += rej_sec
            try:
                sections_out.append(
                    A2UISection(
                        id=str(sec.get("id") or f"section-{idx + 1}"),
                        title=str(sec.get("title") or f"Section {idx + 1}"),
                        sourceExcerpt=str(sec.get("sourceExcerpt") or confirmed_text[:500]),
                        messages=sec_msgs,
                        clarificationPrompt=(
                            str(sec["clarificationPrompt"])
                            if sec.get("clarificationPrompt")
                            else None
                        ),
                    )
                )
            except ValidationError:
                rejected_count += 1

    has_uncertainty_in_text = has_uncertainty_marker(confirmed_text)
    all_messages = primary_msgs + secondary_msgs

    # Guarantee safe fallback if no valid dashboard cards survived validation.
    if not primary_msgs:
        primary_msgs.append(
            A2UIMessage(
                type="UncertaintyNotice",
                id="fallback-notice",
                title="Safe fallback explanation",
                text=(
                    "The structured explanation could not be fully validated, so only safe "
                    "fallback guidance is shown. Please review your confirmed report text with "
                    "a qualified healthcare professional."
                ),
                tone="caution",
            )
        )

    if has_uncertainty_in_text and not any(m.type == "UncertaintyNotice" for m in all_messages):
        secondary_msgs.append(
            A2UIMessage(
                type="UncertaintyNotice",
                id="auto-uncertainty-notice",
                title="Unclear content detected in report",
                text=(
                    "Your confirmed report text includes an explicit uncertainty marker or an unresolved digit. "
                    "Missing or unclear values were not guessed—please verify them with the "
                    "original clinic or lab."
                ),
                tone="caution",
            )
        )
    elif not any(m.type == "UncertaintyNotice" for m in all_messages):
        secondary_msgs.append(
            A2UIMessage(
                type="UncertaintyNotice",
                id="standard-limitations",
                title="Understanding the limitations",
                text=(
                    "This explanation covers only the confirmed report text and does not include "
                    "your medical history, symptoms, or physical examination."
                ),
                tone="info",
            )
        )

    topics_raw = raw_payload.get("unresolvedTopics", [])
    unresolved_topics = (
        [str(t).strip() for t in topics_raw if isinstance(t, str) and t.strip()]
        if isinstance(topics_raw, list)
        else []
    )
    if not unresolved_topics:
        unresolved_topics = [
            "How these findings relate to your personal medical history and symptoms",
            "Whether any follow-up checks are needed",
        ]

    questions_raw = raw_payload.get("suggestedQuestions", [])
    suggested_questions = (
        [str(q).strip() for q in questions_raw if isinstance(q, str) and q.strip()]
        if isinstance(questions_raw, list)
        else []
    )
    if not suggested_questions:
        suggested_questions = [
            "Can you walk me through the main findings in this report in the context of my health?",
            "Are any follow-up tests or appointments recommended based on this report?",
        ]

    report_category = str(raw_payload.get("reportCategory") or "General Medical Report").strip()

    return A2UIInterpretationResponse(
        reportCategory=report_category,
        isMock=is_mock,
        providerLabel=provider_label,
        disclaimer=NON_DIAGNOSTIC_DISCLAIMER,
        dashboardLayout=A2UIDashboardLayout(primary=primary_msgs, secondary=secondary_msgs),
        sections=sections_out,
        unresolvedTopics=unresolved_topics,
        suggestedQuestions=suggested_questions,
        rejectedComponentsCount=rejected_count,
    )
