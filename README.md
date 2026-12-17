<!-- @format -->

# Health Report Interpreter

**Plain-English medical report understanding powered by Hybrid OCR, Google Gemini, and Agent-to-User Interface (A2UI).**

> **Informational Support Only:** Health Report Interpreter is an educational and informational HCI project. It does not diagnose medical conditions, prescribe medications or dosages, or replace qualified healthcare professionals.

---

## Project Metadata

| Field               | Details                                                    |
| :------------------ | :--------------------------------------------------------- |
| **Student**         | Iraj Fatima (`BSEF23M502`)                                 |
| **Degree & Course** | BS Software Engineering — Human-Computer Interaction (HCI) |
| **Instructor**      | Mudassara Arshad                                           |
| **Submission Date** | 1 December 2026                                            |
| **Project Type**    | Individual HCI Course Project                              |

---

## Overview

Medical reports frequently contain unfamiliar terminology, abbreviations, numerical values, and clinical observations. **Health Report Interpreter** translates seven categories of medical reports into clear, accessible English while keeping users in control of extracted text verification and clinical safety boundaries:

- Laboratory & Blood Reports
- Radiology & Imaging Reports
- Diagnostic & Specialist Reports
- Prescriptions
- Discharge Summaries
- ECG Reports
- General Health Screening Reports

---

## Core Architecture & Stack

| Layer              | Technology                                   | Purpose                                                                                                                                       |
| :----------------- | :------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------- |
| **Frontend**       | React, TypeScript, Vite                      | 8-screen workflow, temporary session state, WCAG 2.2 AA-aligned UI, allowlisted A2UI renderer                                                 |
| **Backend**        | Python FastAPI, Pydantic                     | File validation, extraction orchestration, schema enforcement, temporary-file cleanup                                                         |
| **Document & OCR** | `pypdf`, PyMuPDF, Pillow, Tesseract OCR      | Digital PDF extraction, 300-DPI scanned page OCR, and direct JPG/JPEG/PNG OCR (`eng`)                                                         |
| **AI Integration** | Google Gemini (`gemini-flash-latest`) / Mock | Configurable provider generating schema-constrained A2UI JSON and clinician questions                                                         |
| **UI Protocol**    | A2UI (Agent-to-User Interface)               | Deterministic rendering via `SummaryCard`, `FindingCard`, `TerminologyCard`, `NumericalValueCard`, `InformationCard`, and `UncertaintyNotice` |

_Privacy by design:_ The application runs as a stateless, temporary-session workflow with immediate temporary-file deletion and no persistent medical report storage.

---

## 8-Screen User Workflow

1. **Welcome & Report Upload** — Drag-and-drop or file selection (PDF, JPG, JPEG, PNG) with non-diagnostic notice.
2. **Document Processing** — Real-time extraction/OCR progress feedback with cancellation support.
3. **Extracted Text Review** — Readable 17–18px review panel with amber uncertainty markers, Prev/Next jump navigation, and inline correction (`Save correction` / `Keep original`).
4. **Extraction Error & Recovery** — Clear failure diagnostics with Retry, Replace File, and Cancel actions.
5. **Report Explanation Dashboard** — Dynamically composed A2UI cards separating original report excerpts from AI explanations.
6. **Detailed Section Explanation** — Side-by-side comparison of verbatim source text and plain-language breakdown.
7. **Suggested Questions** — Non-diagnostic discussion prompts prepared for a healthcare professional.
8. **Session Completion** — Summary wrap-up, safety reminder, and session reset.

---

## Documentation & Artifacts

| Folder / File                              | Deliverable                                                                                         |
| :----------------------------------------- | :-------------------------------------------------------------------------------------------------- |
| `00_Project_Overview`                      | Project Overview & HCI Process Record                                                               |
| `01_` – `06_`                              | User Research, PACT Analysis, Personas, Empathy Maps, As-Is Journey Maps, As-Is HTA                 |
| `07_` – `10_`                              | Requirements & To-Be Task Analysis, User Flows, STNs, Low-Fidelity Wireframes, Figma Make Prototype |
| `11_System_Architecture`                   | System architecture, React/FastAPI interaction, data flow, and A2UI pipeline                        |
| `12_Implementation_and_System_Description` | Feature status, 8-screen walkthrough, OCR/Gemini workflow, A2UI catalogue, error handling           |
| `13_Test_Plan_and_User_Evaluation`         | Functional test cases, 12-participant evaluation plan, tasks, questionnaire, illustrative dataset   |
| `14_Design_Rationale_and_Accessibility`    | Research-to-design traceability, typography/contrast, WCAG 2.2 AA, A2UI rationale                   |
| `15_AI_Prompts_and_Usage_Documentation`    | AI tools, prompting strategy, representative prompts, and human verification                        |

---

## Quick Links

1. AI generates structured UI messages.
2. Backend validates the message schema.
3. Frontend renders the messages through a predefined, allowlisted React component catalogue.
4. Arbitrary AI-generated HTML and executable code must never be rendered.

## Development Priorities

1. Inspect and reuse the existing prototype code.
2. Establish the React frontend.
3. Implement FastAPI backend.
4. Integrate Supabase authentication and persistence.
5. Implement report upload and text extraction.
6. Implement AI-powered report explanations.
7. Implement the A2UI message generation and rendering pipeline.
8. Test the complete application flow.

## Safety

- No medical diagnosis.
- No prescriptions or treatment instructions.
- Clearly communicate uncertainty and limitations.
- Use fictional medical reports for development and testing.

## Development Status

- [x] HCI research and analysis
- [x] User personas and empathy maps
- [x] User journey and task analysis
- [x] Requirements and interaction design
- [x] Low-fidelity wireframes
- [x] Figma Make prototype
- [ ] Frontend implementation
- [ ] Backend implementation
- [ ] A2UI integration
- [ ] End-to-end testing

## Groq API setup

The backend uses Groq by default. Copy `backend/.env.example` to `backend/.env`, add a key from [Groq Console](https://console.groq.com/keys) to `GROQ_API_KEY`, and start the app. The default model is `openai/gpt-oss-20b`; `AI_MODEL` can be changed to another model available to your Groq account.

- **Figma Make Prototype:** [Health Report Interpreter Prototype](https://www.google.com/search?q=https%3A%2F%2Fwww.figma.com%2Fmake%2FqapL4gWHcUjyYJfshRy4Vw%2FHealth-Report-Interpreter-Prototype%3Ffullscreen%3D1%26t%3DHvLhP1jZpEjZhppu-1%26code-node-id%3D0-6)
- **GitHub Repository:** [IrajFatima/Health-Report-Interpreter](https://www.google.com/search?q=https%3A%2F%2Fgithub.com%2FIrajFatima%2FHealth-Report-Interpreter)
