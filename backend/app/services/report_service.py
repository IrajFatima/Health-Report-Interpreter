from app.core.config import Settings
from app.schemas.a2ui import A2UIInterpretationResponse
from app.schemas.report import SampleReportInfo
from app.services.a2ui_service import validate_and_sanitize_a2ui_payload
from app.services.ai_service import BaseAIProvider, get_ai_provider

FICTIONAL_SAMPLE_REPORTS: list[SampleReportInfo] = [
    SampleReportInfo(
        id="cbc-lab",
        title="Blood Test (CBC)",
        category="Laboratory & Blood Report",
        filename="CBC_Blood_Test_Report_Nov2026.pdf",
        description="Fictional CBC report with an unclear MCV digit and low hemoglobin.",
        text=(
            "LABORATORY REPORT — COMPLETE BLOOD COUNT (CBC)\n"
            "Fictional sample • 12 November 2026\n\n"
            "Hemoglobin (Hb): 10.8 g/dL (Ref: 12.0 - 15.5 g/dL)\n"
            "WBC Count: 7,400 /uL (Ref: 4,000 - 11,000 /uL)\n"
            "Platelet Count: 245,000 /uL (Ref: 150,000 - 450,000 /uL)\n"
            "RBC Count: 4.1 M/uL (Ref: 3.8 - 5.2 M/uL)\n"
            "MCV: 7?.4 fL (Ref: 80.0 - 100.0 fL)\n\n"
            "Comment: Mild microcytic picture noted."
        ),
    ),
    SampleReportInfo(
        id="chest-xray",
        title="Chest X-Ray",
        category="Radiology & Imaging Report",
        filename="Chest_Radiograph_Sample_Nov2026.pdf",
        description="Fictional radiology report illustrating non-numeric A2UI composition.",
        text=(
            "RADIOLOGY REPORT — CHEST X-RAY (PA & LATERAL)\n"
            "Fictional sample • 18 November 2026\n\n"
            "Indication: Persistent dry cough for 2 weeks.\n"
            "Findings: Lungs are clear bilaterally without focal consolidation, pleural effusion, or pneumothorax. "
            "Cardiothoracic ratio is within normal limits. No acute osseous abnormality seen.\n"
            "Impression: No acute cardiopulmonary process identified. Clinical correlation recommended if symptoms persist."
        ),
    ),
    SampleReportInfo(
        id="prescription",
        title="Prescription",
        category="Prescription",
        filename="Outpatient_Prescription_Sample_Nov2026.pdf",
        description="Fictional medication record with clinical abbreviations (PO, TID, PRN).",
        text=(
            "OUTPATIENT MEDICATION RECORD\n"
            "Fictional sample • 20 November 2026\n\n"
            "Rx 1: Amoxicillin 500 mg — Take 1 capsule PO TID for 7 days as prescribed.\n"
            "Rx 2: Ibuprofen 400 mg — Take 1 tablet PO PRN for fever or mild pain, after food.\n"
            "Notes: Complete the full antibiotic course as directed by your clinician. Return if fever persists beyond 72 hours."
        ),
    ),
]


async def interpret_confirmed_report(
    confirmed_text: str,
    filename: str,
    category_hint: str | None,
    settings: Settings,
    provider: BaseAIProvider | None = None,
) -> A2UIInterpretationResponse:
    active_provider = provider or get_ai_provider(settings)
    raw_output = await active_provider.interpret(confirmed_text, filename, category_hint)
    return validate_and_sanitize_a2ui_payload(
        raw_output,
        confirmed_text,
        is_mock=getattr(active_provider, "is_mock", True),
        provider_label=getattr(active_provider, "provider_label", "Simulated local mock provider"),
    )
