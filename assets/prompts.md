for fogma make :
# BUILD COMPLETE HIGH-FIDELITY CLICKABLE PROTOTYPE — HEALTH REPORT INTERPRETER

Act as a senior UI/UX designer and frontend prototyping engineer.

Build a complete, polished, interactive desktop-first web application prototype for my final-year HCI project, **Health Report Interpreter**.

I have attached:
1. My existing low-fidelity wireframes PDF.
2. User Requirements and To-Be Task Analysis.
3. User Flow and State Transition Network diagrams.

READ THE ATTACHMENTS BEFORE BUILDING.

The attached low-fidelity wireframes are the primary visual and structural reference. Preserve their screen structure and interaction logic while improving the visual design.

Do not ask questions. Make reasonable design decisions within the documented requirements.

## 1. APPLICATION PURPOSE

Health Report Interpreter helps users understand different types of medical reports in simple English.

Supported categories:
- Laboratory and blood reports.
- Radiology and imaging reports.
- Diagnostic and specialist reports.
- Prescriptions.
- Discharge summaries.
- ECG reports.
- General screening reports.

The application is informational only. It must not diagnose diseases, prescribe medication, recommend dosages, or make clinical decisions.

## 2. DESIGN DIRECTION

Create a modern, professional healthcare web application.

Visual direction:
- Calm navy/teal and light neutral colour palette.
- White or very light background.
- Clean typography.
- Consistent spacing.
- Rounded cards.
- Subtle borders and shadows.
- Accessible colour contrast.
- Clear information hierarchy.
- Professional icons.
- Responsive layout.

Avoid excessive gradients, animations, decorative illustrations, and overcrowded layouts.

Create reusable design components and maintain visual consistency across every screen.

## 3. BUILD THESE EIGHT SCREENS

Preserve the structure of the attached wireframes.

**Screen 1 — Welcome and Report Upload**
- Application name and introduction.
- Drag-and-drop upload area.
- Browse/select file action.
- Supported file formats.
- Non-diagnostic disclaimer.

**Screen 2 — Document Processing**
- Uploaded filename.
- Processing status.
- Extraction progress indicator.
- Clear system feedback.

**Screen 3 — Extracted Text Review**
- Extracted report text.
- Editable text where appropriate.
- Uncertain or unreadable content indicators.
- Confirm and Continue action.
- Retry upload option.

**Screen 4 — Extraction Error and Recovery**
- Clear error message.
- Reason for failure.
- Retry and upload another file actions.
- Cancellation option.

**Screen 5 — Report Explanation Dashboard**
This is the primary application screen.

Include:
- Report summary.
- Important findings and observations.
- Medical terminology explanations.
- Numerical values and reference ranges where available.
- Conclusions and recommendations where available.
- AI uncertainty and limitations.
- Navigation to detailed explanations.

Clearly distinguish original report information from AI-generated explanations.

**Screen 6 — Detailed Section Explanation**
- Selected report section.
- Original report content.
- Plain-language explanation.
- Terminology explanations.
- Relevant values and reference ranges where available.
- Return to summary action.

**Screen 7 — Suggested Questions**
- Unresolved questions.
- Suggested questions for a healthcare professional.
- Reviewable question list.
- Navigation back to the report.

**Screen 8 — Session Completion**
- Completion message.
- Appropriate return or restart action.
- Short non-diagnostic disclaimer.

## 4. CLICKABLE INTERACTIONS

Implement these complete navigation paths:

**Main flow:**
Upload → Processing → Extracted Text Review → Explanation Dashboard → Detailed Explanation → Suggested Questions → Completion.

**Error recovery:**
Upload → Extraction Error → Retry → Processing → Review.

**Alternative navigation:**
Dashboard → Select a report section → Detailed Explanation → Return to Dashboard.

Implement:
- Working buttons.
- Working navigation.
- Back actions.
- File selection interaction.
- Simulated processing.
- Simulated extraction success and failure.
- Section selection.
- Expand/collapse where appropriate.
- Clear feedback for user actions.

Use fictional sample report data. Do not use actual patient information.

No real backend or AI API integration is required for this prototype.

## 5. A2UI REQUIREMENT

My instructor specifically requires A2UI.

Visually represent structured AI-generated UI messages through a predefined component catalogue.

Include reusable component types such as:
- SummaryCard.
- FindingCard.
- TerminologyCard.
- NumericalValueCard.
- InformationCard.
- UncertaintyNotice.

The dashboard and detailed explanation screens must demonstrate how structured content is rendered through these predefined components.

Do not render arbitrary AI-generated HTML or code.

Do not create a separate A2UI screen.

## 6. RESEARCH ALIGNMENT

Reflect the actual user research findings:

- Medical terminology was confusing for 8 of 12 participants.
- Findings/observations were confusing for 7.
- Numerical values were confusing for 7.
- Abbreviations were confusing for 7.
- 8 participants reported feeling confused, worried, or uncertain.
- 10 preferred automatic text extraction.
- 9 preferred explanations of findings and conclusions.
- 11 preferred simple English.
- 7 preferred icons or illustrations.

Therefore:
- Use plain language.
- Make terminology explanations easy to access.
- Present findings clearly.
- Make numerical information understandable.
- Use calm, non-alarming language.
- Keep upload and extraction simple.
- Clearly communicate uncertainty.

Do not invent additional research results.

## 7. TECHNICAL IMPLEMENTATION

Build the prototype as a self-contained interactive web application using React-compatible frontend code.

Use reusable components and sensible state management.

Use local mock data and simulated interactions.

Do not introduce unnecessary libraries, backend infrastructure, authentication, payment systems, or unrelated features.

## 8. FINAL VALIDATION

Before finishing:
- Verify all eight screens.
- Test the complete primary flow.
- Test extraction failure and recovery.
- Test back navigation.
- Check that all important buttons work.
- Ensure consistency with the supplied wireframes, requirements, user flows, and STNs.
- Ensure the interface is visually polished.
- Ensure the A2UI component concept is represented accurately.

**PRIORITY: Deliver a complete, visually consistent, clickable prototype in one generation. Do not spend time generating multiple alternative designs or unnecessary features.**



for figma make improvement:
Edit my **existing Health Report Interpreter prototype**. Make the following two improvements while preserving the current application structure, screen flow, functionality, and overall visual identity.

Do not create a new prototype from scratch. Apply these changes directly to the existing screens and components.

## 1. Improve typography and readability throughout the application

The current typography is too small, and the text is difficult to read because of both font size and color contrast.

Make the typography more accessible and readable:

### Font family
- Use a clean, highly readable sans-serif font such as Inter, or another suitable modern UI font.
- Maintain consistent typography throughout all screens.

### Font sizes
Increase the current text sizes substantially. Use the following as a starting point:

- Main page headings: 28–32 px
- Section headings: 22–24 px
- Card headings: 18–20 px
- Body text and explanatory content: 17–18 px
- Form labels, buttons, navigation items, and important metadata: at least 16 px
- Secondary/helper text: 15–16 px, but do not make important information excessively small

Avoid tiny text, especially in medical explanations, extracted report text, numerical values, and warning messages.

### Color and contrast
- Replace low-contrast text colors with darker, clearly readable colors.
- Use dark charcoal or near-black for primary text on light backgrounds.
- Ensure secondary text remains readable and is not excessively faded.
- Maintain a minimum WCAG 2.2 AA contrast ratio of 4.5:1 for normal text and 3:1 for large text and meaningful UI components.
- Do not use pale gray text for important information.
- Keep the interface clean, professional, calm, and appropriate for a healthcare-related application.

Do not solve readability by making every element oversized. Maintain a clear visual hierarchy, appropriate spacing, and balanced layouts.

## 2. Redesign the Extracted Text Review section to identify ambiguity immediately

The current extracted-text review section is one of the most important screens, but the extracted text appears too small and visually dense.

Users need to review the text extracted from their medical reports and identify uncertain or incorrectly recognized content before proceeding to interpretation.

Improve this screen as follows:

### A. Make extracted text readable
- Display extracted report text in a large, readable text area or document-style panel.
- Use approximately 17–18 px text with comfortable line spacing.
- Use a clear font with sufficient contrast.
- Preserve the original extracted wording, paragraph structure, line breaks, headings, and numerical values as much as possible.
- Avoid displaying the extracted text as a tiny block of dense content.

### B. Introduce prominent ambiguity markers

Whenever the extraction process identifies uncertain, unclear, or potentially incorrectly recognized text, visually mark that exact location.

Examples of uncertain text include:
- `?`
- `[unclear]`
- `[illegible]`
- OCR uncertainty
- A partially recognized word or numerical value

Do not make users search manually for these indicators.

Use a clear inline annotation system:

- Highlight uncertain words or phrases with a soft amber background.
- Add a small warning or uncertainty icon beside the highlighted text.
- Use a visible dotted or wavy underline to distinguish uncertain text from ordinary text.
- Ensure the marker is visually noticeable but does not make the document look cluttered.
- Use a different visual treatment for confirmed text and uncertain text.

For example, if the extracted text contains:

`Hemoglobin: 1? g/dL`

The uncertain portion should be visibly highlighted and marked, rather than appearing as ordinary text.

If the extracted text contains:

`Diagnosis: [unclear]`

The `[unclear]` portion should appear as a clearly identifiable uncertainty marker.

### C. Add an ambiguity summary above the document

At the top of the extracted-text review panel, display a compact summary such as:

**Review required — 3 uncertain areas detected**

Include:
- Number of uncertain areas
- A brief explanation that highlighted text may have been extracted incorrectly
- A clear visual legend explaining the uncertainty markers

Use a warning-style information panel that is noticeable but not alarming.

### D. Allow users to navigate between uncertain areas

Add a simple navigation control near the ambiguity summary:

- Previous uncertain area
- Next uncertain area
- Current position, such as `1 of 3`

When the user selects Next or Previous:
- Automatically scroll to the corresponding highlighted text.
- Briefly emphasize the selected uncertainty marker.
- Keep the user within the extracted-text review screen.

### E. Allow users to correct uncertain text

When a user clicks or selects an uncertainty marker:
- Open a small inline editing control, popover, or focused correction panel.
- Show the original extracted text.
- Allow the user to enter the corrected text.
- Provide clear **Save correction** and **Keep original** actions.
- After saving, update the displayed text and mark the uncertainty as reviewed.
- Do not silently replace the original extracted text without user confirmation.

Make the correction interaction straightforward and accessible.

### F. Clearly distinguish uncertainty from ordinary content

Use the following visual distinction:

- Normal extracted text: neutral document styling
- Uncertain text: amber highlight and uncertainty icon
- User-corrected text: subtle green or blue reviewed indicator
- Critical extraction issue: clear warning message with an explanation

Do not rely on color alone. Include icons, labels, or underlines so that the meaning remains clear for users with color-vision deficiencies.

## 3. Preserve the healthcare context and existing workflow

This application helps users understand medical reports. It must not make uncertain extracted content appear confirmed or medically accurate.

- Preserve the original extracted text for review.
- Clearly distinguish extracted content from user corrections.
- Never invent missing medical values or complete unclear words automatically.
- Do not allow uncertain numerical values to appear confidently interpreted without review.
- Maintain the existing workflow: Upload report → Processing → Review extracted text → Interpret report.
- Keep the existing screens and navigation intact.

## 4. Design and interaction requirements

- Apply the typography improvements consistently across all existing screens, not only the review screen.
- Maintain responsive layouts for desktop and mobile.
- Use accessible focus states and keyboard navigation.
- Keep buttons and interactive controls comfortably sized.
- Avoid excessive decoration, unnecessary gradients, and clutter.
- Maintain the current design system and visual identity wherever possible.

**Final objective:** The prototype should feel significantly more readable, accessible, and trustworthy. A user should be able to open the extracted-text review screen and immediately recognize exactly which parts of the medical report are uncertain, navigate to them, and correct them before requesting an AI interpretation.


for developemnt(antigravity:
# MASTER DEVELOPMENT INSTRUCTION
# HEALTH REPORT INTERPRETER
## BS Software Engineering HCI Project

You are acting as a senior full-stack software engineer, AI application architect, UI/UX implementation specialist, and software testing engineer.

Your task is to inspect, develop, integrate, and test my complete HCI project, **Health Report Interpreter**, inside the currently opened project workspace.

This is an actual application development task, not a request to generate a mockup, a static dashboard, or a demonstration-only frontend.

You must produce a functional, maintainable application that follows the existing HCI research, requirements, task models, interaction designs, and Figma Make prototype.

**Important: Your primary objective is to IMPLEMENT THE APPLICATION. Do not waste time or credits generating plans, reports, documentation, or other unnecessary artifacts.**

---

# 1. PROJECT CONTEXT

**Project:** Health Report Interpreter

**Project type:** Individual HCI Project

**Student:** Iraj Fatima

**Roll number:** BSEF23M502

**Subject:** Human Computer Interaction

**Core purpose:**

Health Report Interpreter is an AI-assisted application that helps users understand medical reports by converting complex medical terminology, findings, observations, abbreviations, and numerical information into clear, accessible explanations.

The application should support different report categories, including:

- Laboratory and blood reports
- Radiology and imaging reports
- Diagnostic reports
- Specialist reports
- Prescriptions
- Discharge summaries
- ECG reports
- General screening reports

The system must be designed around user comprehension, accessibility, transparency, and responsible AI usage.

It is NOT a medical diagnosis system.

It must not independently diagnose diseases, prescribe medications, recommend dosages, or make treatment decisions.

---

# 2. FIRST: INSPECT THE ENTIRE PROJECT WORKSPACE

Before writing or modifying code, inspect the complete root directory.

The project workspace contains:

- README.md
- docs/
- design/
- frontend/
- backend/
- assets/

The docs directory contains the existing HCI process documentation, including:

- User Research and Analysis
- PACT Analysis
- User Personas
- Empathy Maps
- As-Is User Journey Maps
- As-Is HTA
- Requirements Document
- To-Be Task Model
- To-Be User Flow diagrams
- State Transition Network diagrams
- Low-Fidelity Wireframes

The design directory contains:

- The original Figma Make prototype ZIP.
- The extracted Figma Make source code.
- The original Figma Make prototype reference.

The README contains the project overview and prototype URL.

## Mandatory inspection procedure

1. Read README.md completely.
2. Inspect the existing files under docs/.
3. Carefully understand the Requirements Document and To-Be Task Model.
4. Examine the To-Be User Flows and State Transition Network diagrams.
5. Inspect the low-fidelity wireframes.
6. Inspect the Figma Make source code, package.json, components, routes, styles, assets, and dependencies.
7. Determine which screens, interactions, and components already exist.
8. Identify missing functionality and integration requirements.
9. Select the simplest appropriate implementation architecture.
10. Immediately proceed with implementation.

If a PDF contains important diagrams or screenshots that cannot be understood from extracted text, inspect its rendered pages.

Do not assume every feature is already implemented.

### CRITICAL: DO NOT MODIFY EXISTING DOCUMENTATION

The existing HCI documentation is already prepared.

You must read and use it as the source of requirements, but:

- Do not rewrite existing documents.
- Do not regenerate PDFs or Word documents.
- Do not update the existing README.
- Do not create architecture documents.
- Do not create implementation reports.
- Do not create separate planning documents.
- Do not create unnecessary Markdown documentation.
- Do not spend time documenting the development process.

Keep all existing HCI documents unchanged.

Focus development effort and available credits on implementing, integrating, and testing the application.

## Source-of-truth hierarchy

When implementation decisions conflict, use this priority:

1. Project Requirements Document
2. To-Be Task Model and user flows
3. State Transition Network diagrams
4. User research and PACT analysis
5. Low-fidelity wireframes
6. Figma Make prototype
7. README and general assumptions

The Figma Make prototype is the primary visual reference, but it must not override functional requirements or accessibility and safety requirements.

Do not invent user research findings, requirements, participant quotes, or completed functionality.

---

# 3. TECHNOLOGY STACK

Use the following simplified technology stack.

## Frontend

- React
- TypeScript
- Vite, if compatible with the existing prototype
- React Router, if needed
- Existing CSS/Tailwind or styling system
- Reusable React components
- Responsive layouts
- React-based A2UI component renderer

**Reuse the existing Figma Make source code.**

Do not unnecessarily recreate the frontend.

## Backend

- Python
- FastAPI
- Pydantic for request, response, and A2UI schema validation
- Appropriate Python PDF processing libraries
- Modular AI service

## AI integration

- Configurable LLM provider through environment variables.
- Structured model outputs.
- Schema validation.
- A2UI message generation and rendering.

## State and data management

There is NO requirement for:

- Supabase
- PostgreSQL
- Any other database
- SQLAlchemy
- User registration
- Login or logout
- Authentication
- User profiles
- Protected routes
- Report history
- Persistent report storage
- Database repositories or migrations

Do not introduce any of these features.

Use React state and appropriate component state management for the current report-processing workflow.

If state preservation is genuinely necessary, use browser-local state such as sessionStorage for appropriate non-sensitive workflow information.

Do not permanently store uploaded medical reports or their extracted medical content in browser storage, local files, or a database.

Keep the current report-processing session temporary. Provide a way to clear the current report and return to the welcome/upload screen.

Prioritize the complete report-upload-to-A2UI-explanation workflow.

Do not introduce paid services or unnecessary dependencies.

Do not introduce Next.js.

Do not replace the existing architecture without a clear technical reason.

---

# 4. CRITICAL REQUIREMENT: GENUINE A2UI IMPLEMENTATION

This is one of the most important requirements of the project.

My instructor explicitly emphasized A2UI (Agent-to-User Interface).

A2UI must be implemented as an actual structured UI generation and rendering mechanism, not simply mentioned in the application or represented by ordinary AI-generated text cards.

## Required architecture

Implement the following pipeline:

1. The user uploads a medical report.
2. The backend extracts and prepares the report content.
3. The AI service processes the report and generates an explanation.
4. The AI returns a structured UI message conforming to a predefined schema.
5. The backend validates the generated message.
6. The frontend receives the validated structured message.
7. A trusted React A2UI renderer maps component identifiers to predefined React components.
8. The user sees the dynamically composed explanation interface.

## A2UI component catalogue

Create a reusable, allowlisted component catalogue containing at least:

### SummaryCard
Displays a concise, plain-language overview.

### FindingCard
Displays an individual report finding or observation with its explanation.

### TerminologyCard
Explains medical terminology and abbreviations.

### NumericalValueCard
Displays a numerical value, its unit, and reference information only when present in the source report.

### InformationCard
Displays contextual explanatory information.

### UncertaintyNotice
Communicates uncertainty, missing information, limitations, or the need for professional clarification.

You may add other components when justified by the requirements, but do not create unnecessary component types.

## A2UI implementation rules

- Define a clear JSON schema using Pydantic.
- Define corresponding TypeScript types.
- Validate all incoming A2UI messages.
- Maintain an explicit allowlist of component types.
- Validate component properties.
- Reject unsupported component identifiers.
- Do not render arbitrary AI-generated HTML.
- Do not execute AI-generated JavaScript or code.
- Do not use eval or dynamically execute model output.
- Escape and safely render user-provided report content.
- Handle invalid or incomplete messages gracefully.
- Provide a safe fallback interface.
- Preserve the source and context of displayed information where possible.

The component catalogue must be independent of the AI provider.

The AI should determine which supported components are appropriate and provide their data. The React renderer should determine how those components are actually rendered.

The implementation must demonstrate that different AI responses can produce different combinations and arrangements of approved UI components.

Do not simply create a fixed dashboard and call it A2UI.

---

# 5. FRONTEND DEVELOPMENT

## Primary objective

Reuse the existing Figma Make source code.

Preserve its visual design, screen structure, color palette, typography, layouts, spacing, navigation, and interactions wherever practical.

Do not discard the prototype and generate a completely unrelated interface.

First understand how the existing prototype is structured and integrate it into the actual application.

If the prototype contains working UI interactions, preserve and improve them rather than replacing them unnecessarily.

## Required application screens

Use the existing prototype and HCI documents to determine the final screen structure.

The prototype currently includes these major screens:

1. Welcome / Report Upload
2. Processing
3. Extracted Text Review
4. Extraction Error / Recovery
5. Report Explanation Dashboard
6. Detailed Section Explanation
7. Suggested Questions
8. Session Completion

Preserve these screens and their intended interaction flow.

Do not force all functionality into one page.

## Frontend requirements

- Responsive interface.
- Consistent design system.
- Reusable components.
- Clear page hierarchy.
- Accessible form labels.
- Meaningful empty states.
- Loading indicators.
- Error states.
- Success feedback.
- Confirmation before destructive actions where appropriate.
- Functional navigation.
- Functional back buttons.
- Clear upload progress.
- Appropriate processing feedback.
- Consistent visual treatment of information, findings, and uncertainty.

All visible controls must have meaningful functionality.

Do not leave buttons decorative.

Do not create fake interactions that only change button text without performing the intended operation.

## Main user journey

Implement this workflow:

Welcome / Upload
→ Processing
→ Extracted Text Review
→ Explanation Dashboard
→ Detailed Explanation
→ Suggested Questions
→ Session Completion

## Error recovery journey

Upload
→ Extraction Error
→ Retry / Replace File
→ Processing
→ Extracted Text Review

Users must be able to return to previous appropriate screens without losing necessary current-session state.

Do not introduce account-related screens, login flows, report-history screens, or user-profile screens.

---

# 6. REPORT UPLOAD AND PROCESSING

Implement real PDF upload and processing.

## Upload requirements

- Accept PDF files initially.
- Validate file extensions and MIME types.
- Enforce a reasonable configurable file-size limit.
- Display upload progress.
- Handle unsupported, empty, corrupted, password-protected, and unreadable files.
- Show useful error messages.
- Allow users to retry or replace a file.

Design the processing pipeline so additional document types can be supported later.

## Text extraction

Implement actual PDF text extraction using an appropriate Python library.

The pipeline should:

1. Receive the uploaded file.
2. Validate the document.
3. Extract text.
4. Determine whether useful text was extracted.
5. Handle scanned PDFs or image-based pages appropriately.
6. Return extraction status and extracted content.
7. Allow the user to review and correct extracted text before AI interpretation.

Do not silently send an empty or corrupted document to the AI service.

If OCR is unavailable or not configured, clearly communicate that the document requires OCR support instead of pretending extraction succeeded.

## Extraction review

Users must be able to inspect the extracted content and correct obvious extraction mistakes before continuing.

Provide clear actions to proceed, edit, retry, or replace the report.

---

# 7. AI REPORT EXPLANATION ENGINE

Build a modular AI service.

Do not tightly couple the AI provider to the report-processing logic.

## Required processing stages

1. Receive reviewed report text.
2. Identify the report category when possible.
3. Extract important report sections.
4. Identify terminology, abbreviations, findings, and numerical values.
5. Explain the available information in plain English.
6. Generate structured A2UI messages.
7. Validate the output.
8. Return the validated explanation to the frontend.

## Explanation requirements

The explanations should:

- Use simple English.
- Explain unfamiliar terminology.
- Explain findings and observations without exaggerating their meaning.
- Explain numerical values without inventing reference ranges.
- Preserve units and values from the source.
- Distinguish source-report statements from AI-generated explanations.
- Clearly communicate missing information.
- Avoid unsupported conclusions.
- Encourage professional clarification where clinical context is necessary.

## Strict medical safety rules

Never:

- Diagnose a condition.
- Claim that a user has a disease based only on a report.
- Recommend medication.
- Suggest dosage changes.
- Recommend treatment plans.
- Claim that a value is normal or abnormal without sufficient source context.
- Invent reference ranges.
- Invent missing values.
- Present uncertainty as certainty.
- Tell a user to ignore professional medical advice.

Include appropriate informational disclaimers.

If the report contains urgent-sounding language, explain the report's wording without independently determining the user's emergency status. Direct users to appropriate medical professionals or emergency services when the source itself indicates an urgent concern.

## AI provider configuration

Create a provider abstraction.

Use environment variables for:

- API key
- Model name
- Provider/base URL where applicable

Create a `.env.example` containing placeholder values only.

If credentials are unavailable, implement a clearly labelled local mock provider using fictional report data so the rest of the application can be tested.

Never pretend that a mock AI response came from a real model.

Do not block implementation of the frontend, PDF extraction, A2UI renderer, or other independent features because an external API key is unavailable.

---

# 8. WCAG ACCESSIBILITY REQUIREMENTS

Accessibility is another central HCI requirement.

Use WCAG 2.2 Level AA as the target.

Apply the four WCAG principles:

## Perceivable

- Sufficient contrast.
- Do not communicate meaning through colour alone.
- Meaningful labels and accessible text alternatives.
- Readable typography.
- Content remains usable when zoomed.
- Clear distinction between different information types.

## Operable

- Full keyboard accessibility.
- Visible focus indicators.
- Logical focus order.
- Accessible navigation.
- Keyboard-operable dialogs and controls.
- Adequate target sizes.
- No unnecessary time restrictions.

## Understandable

- Plain English.
- Descriptive headings.
- Consistent navigation.
- Clear form instructions.
- Understandable error messages.
- Predictable interactions.

## Robust

- Semantic HTML.
- Correct accessible names, roles, and states.
- Accessible custom components.
- Compatibility with assistive technologies.

Do not claim WCAG conformance without testing.

Check the interface for keyboard operation, focus visibility, contrast, semantic structure, labels, errors, zoom/reflow, and screen-reader compatibility.

---

# 9. BACKEND ARCHITECTURE

Create a clean FastAPI backend with modular separation.

Suggested organization:

backend/
    app/
        main.py
        core/
            config.py
        api/
            routes/
        schemas/
        services/
            pdf_service.py
            report_service.py
            ai_service.py
            a2ui_service.py
        utils/
    tests/
    requirements.txt
    .env.example

Adapt this structure if the existing project already has a sensible architecture.

Keep responsibilities separated.

Suggested API capabilities:

- Health check.
- Report upload and validation.
- PDF extraction.
- Report analysis.
- A2UI message generation.
- Temporary report-processing workflow.

There must be no authentication endpoints, user-management endpoints, database endpoints, or report-history endpoints.

Use appropriate HTTP methods and status codes.

Validate requests and responses.

Handle exceptions centrally.

Do not expose stack traces or secrets to users.

Use FastAPI's built-in OpenAPI/Swagger support for API inspection. Do not create separate API documentation files.

## Temporary processing and privacy

- Process uploaded reports in memory or temporary storage only when necessary.
- Delete temporary files after processing.
- Do not permanently retain uploaded PDFs.
- Do not persist extracted medical content.
- Do not create report-history functionality.
- Do not introduce a database to manage temporary sessions.
- Clear current-session information when the user starts a new report or completes the session.

---

# 10. TESTING AND QUALITY ASSURANCE

Testing is part of development, not an optional final activity.

## Frontend

Test:

- Application rendering.
- Routing and navigation.
- File selection.
- Validation errors.
- Processing states.
- Extraction review.
- Explanation rendering.
- A2UI component rendering.
- Error recovery.
- Session clearing.
- Keyboard navigation.

## Backend

Test:

- Health endpoint.
- PDF validation.
- Text extraction.
- Invalid file handling.
- Empty extraction handling.
- A2UI schema validation.
- Unsupported component rejection.
- AI provider error handling.
- Temporary-file cleanup.

## Integration

Verify:

- Frontend communicates with FastAPI.
- Uploaded files reach the backend.
- Extracted text reaches the review screen.
- Reviewed text reaches the AI service.
- Validated A2UI messages reach the frontend.
- React renders the correct components.
- Different AI outputs can produce different component arrangements.
- Errors are handled without breaking the application.
- Starting a new report clears the previous session appropriately.

Run the available build and test commands.

Fix errors introduced by your changes.

Do not claim a test passed unless it was actually executed.

---

# 11. DEVELOPMENT EXECUTION STRATEGY

Work in the following sequence.

## Phase 1 — Inspection

- Inspect the workspace.
- Read the README.
- Read the existing HCI documents.
- Understand the requirements and task models.
- Inspect the Figma Make source.
- Identify reusable components and missing functionality.
- Select the implementation architecture.

Provide a concise assessment in the chat only.

**Do not create a separate assessment file, architecture document, implementation plan, or other documentation artifact.**

## Phase 2 — Start frontend implementation immediately

- Reuse the Figma Make source.
- Configure the React application.
- Configure routing if required.
- Preserve the existing visual design.
- Implement the required screens.
- Implement the actual user interactions.
- Implement the A2UI component catalogue and renderer.
- Implement temporary current-session state.

Do not stop after inspection or planning.

## Phase 3 — Backend implementation

- Set up FastAPI.
- Configure environment variables.
- Implement health checks.
- Implement upload validation.
- Implement PDF text extraction.
- Implement extraction review support.
- Implement temporary-file cleanup.

## Phase 4 — AI and A2UI integration

- Implement the A2UI schema.
- Implement backend validation.
- Integrate the configurable AI provider.
- Generate structured A2UI messages.
- Connect the frontend renderer.
- Implement safe fallback behaviour.
- Test dynamic component composition.

## Phase 5 — Integration and refinement

- Connect frontend and backend.
- Verify the complete user journey.
- Improve error handling.
- Check responsive behaviour.
- Verify accessibility requirements.
- Fix integration and runtime issues.

## Phase 6 — Final verification

- Run frontend build.
- Run backend tests.
- Run frontend tests.
- Verify the complete user journey.
- Verify the A2UI pipeline.
- Verify error recovery.
- Verify session clearing.
- Report remaining limitations honestly.

---

# 12. STRICT AGENT BEHAVIOUR RULES

Follow these rules throughout the task.

1. Inspect before modifying.
2. Reuse the Figma Make source instead of unnecessarily recreating the UI.
3. Read and follow the existing HCI documentation.
4. Do not modify existing HCI documentation.
5. Do not update README.md.
6. Do not generate new documentation or planning files.
7. Do not implement a database.
8. Do not implement authentication.
9. Do not implement report history.
10. Do not introduce Supabase or PostgreSQL.
11. Do not introduce unnecessary dependencies.
12. Do not skip the A2UI implementation.
13. Do not substitute ordinary static cards for genuine A2UI.
14. Do not use arbitrary AI-generated HTML or executable code.
15. Do not invent backend functionality.
16. Do not hardcode secrets.
17. Do not introduce paid dependencies.
18. Do not use Next.js.
19. Do not delete existing project documentation.
20. Do not overwrite the original prototype backup.
21. Do not create duplicate projects or nested frontend folders without a reason.
22. Do not leave nonfunctional buttons.
23. Do not claim successful builds or tests without executing them.
24. Preserve the visual design unless a change is needed for usability, accessibility, or technical correctness.
25. Keep the code understandable and maintainable.
26. Use fictional sample medical reports for demonstrations.
27. Clearly distinguish real AI responses from mock responses.
28. Do not ask me to repeat information already present in the repository.
29. Do not waste credits generating unnecessary explanations, plans, documentation, or summaries.
30. Do not stop after creating a plan or architecture document. Proceed with implementation.

When external credentials are missing, clearly identify the missing configuration in the chat and continue implementing all independent functionality.

Do not ask me to approve ordinary coding decisions. Make reasonable engineering decisions based on the existing project and requirements.

If an action genuinely requires my approval, explain why and wait for that approval.

Implement in coherent stages, run checks after each stage, and preserve working functionality.

---

# 13. FIRST RESPONSE AND CONTINUOUS EXECUTION

Start by inspecting the entire project workspace.

Your first response must contain only a concise summary of:

1. What already exists in the workspace.
2. What can be reused from the Figma Make source.
3. Any missing or unreadable HCI documents.
4. The architecture selected for implementation.
5. Any external credentials or setup requirements.

Then **IMMEDIATELY BEGIN IMPLEMENTATION**.

Do not wait for me to approve the architecture.

Do not stop after inspection.

Do not generate a separate plan or documentation file.

Do not spend credits rewriting the README or existing HCI documents.

After each major implementation stage, report briefly in the chat:

- Files created or modified.
- Functionality implemented.
- Commands executed.
- Actual test and build results.
- Issues remaining.
- The next implementation task.

**FINAL OBJECTIVE:** Deliver a functional Health Report Interpreter application that reuses the approved Figma Make design, follows the existing HCI requirements, implements genuine A2UI structured rendering, incorporates WCAG 2.2 accessibility practices, and completes the report-upload-to-explanation workflow without unnecessary database, authentication, report-history, or documentation functionality.

again devewleopenmt prompt(for antigravity):
# TASK: IMPLEMENT REAL OCR AND FINALIZE THE APPLICATION FOR DEPLOYMENT

The Health Report Interpreter application has already been implemented. Do not recreate it or unnecessarily refactor existing working functionality.

Your task is to take the existing implementation to a genuinely functional, deployment-ready state.

## 1. Implement actual OCR

The current backend uses `pypdf` for text extraction and returns `OCR_REQUIRED` when a scanned or image-only PDF is encountered.

This is incomplete.

Integrate **Tesseract OCR** into the existing FastAPI PDF extraction pipeline.

Use:
- Tesseract OCR as the OCR engine.
- pytesseract for Python integration.
- PyMuPDF for rendering scanned PDF pages into images.
- Pillow for image processing.

First inspect the current extraction implementation and dependencies. Preserve the existing PDF validation, error handling, temporary-file cleanup, and API contracts wherever possible.

### Required OCR behaviour

1. Accept and validate the uploaded PDF.
2. Attempt normal text extraction first.
3. Identify pages with insufficient or missing extractable text.
4. Render only those pages at an appropriate resolution, preferably 300 DPI.
5. Run Tesseract OCR on the rendered pages.
6. Combine digitally extracted and OCR-extracted text in the correct page order.
7. Return extraction status, extracted text, and appropriate warnings.
8. Detect completely unreadable pages and report them accurately.
9. Never report successful OCR if no useful text was recognized.
10. Continue to use the existing extracted-text review screen before interpretation.

Support mixed PDFs containing both digitally generated and scanned pages.

Preserve page ordering and avoid duplicating text from pages that already have usable extracted text.

Do not silently invent missing characters or numerical values.

### OCR quality and medical accuracy

Medical reports contain important numerical values, decimal points, units, abbreviations, and reference ranges.

- Preserve recognized text as accurately as possible.
- Do not silently normalize or alter numerical values.
- Indicate when extraction may be uncertain.
- Clearly identify pages where OCR produced little or no usable text.
- Allow users to correct extracted text before interpretation.
- Never claim that OCR output is perfectly accurate.

### Configuration

Add appropriate environment variables to the backend configuration, such as:

OCR_ENABLED=true
TESSERACT_CMD=
OCR_LANGUAGES=eng
OCR_DPI=300

Use sensible defaults and handle missing Tesseract installations gracefully.

Do not hardcode a machine-specific executable path.

Check whether Tesseract is installed in the current development environment.

If it is missing:
- Determine whether it can be installed using the available system package manager.
- Ask for permission only if the environment requires an approval step.
- Otherwise provide the exact installation instructions.
- Do not pretend the engine is installed when it is not.

Update backend requirements with the necessary Python packages.

## 2. Preserve existing functionality

Do not break:
- The eight existing application screens.
- The Figma Make visual design.
- The existing user journey.
- PDF validation and extraction.
- Extracted-text review.
- AI interpretation.
- Genuine A2UI structured rendering.
- Temporary session state.
- Session clearing.
- Existing medical safety restrictions.

Do not introduce a database, Supabase, authentication, user accounts, or report history.

Do not modify existing HCI documentation or README.md.

## 3. Configure the real AI integration

Inspect the existing AI provider implementation and environment configuration.

Ensure that a real OpenAI-compatible provider can be configured using environment variables.

Verify:
- API key configuration.
- Model configuration.
- Provider/base URL configuration.
- Request timeout handling.
- Invalid API key handling.
- Rate-limit handling.
- Network failure handling.
- Invalid structured model output handling.
- A2UI schema validation.

Keep the mock provider available for development, but make it obvious when mock responses are being used.

Never present simulated results as real AI interpretations.

Do not require an API key to run the frontend or test PDF extraction.

## 4. Complete environment configuration

Inspect both frontend and backend environment requirements.

Create a frontend `.env.example` if required.

Ensure:
- Backend environment variables are documented in `.env.example`.
- Frontend environment variables use the Vite `VITE_` prefix.
- No actual API keys or secrets are committed.
- `.gitignore` excludes `.env`, `.env.local`, and other secret-bearing environment files.
- Production configuration does not depend on the local Vite development proxy.

Do not create or modify README.md.

## 5. Deployment readiness

Audit the existing application for actual production deployment requirements.

Check:

- Frontend production build.
- Backend startup.
- API URL configuration.
- CORS configuration.
- File upload limits.
- Temporary-file cleanup.
- OCR executable availability.
- AI provider configuration.
- Error handling.
- Environment variables.
- Security of uploaded files.
- No hardcoded localhost URLs in production code.
- No exposed API keys.
- No development-only dependencies required at runtime.

Make the application deployable without requiring a database or authentication system.

If deployment requires system-level OCR packages, configure the appropriate deployment setup, preferably through a Dockerfile or deployment configuration when appropriate.

Do not assume that installing Tesseract on my Windows development machine automatically makes it available on a remote deployment server.

## 6. Testing

Add and execute tests for:

- Digitally generated PDFs.
- Image-only scanned PDFs.
- Mixed PDFs.
- Blank PDFs.
- Corrupted PDFs.
- Unreadable scanned pages.
- OCR-disabled configuration.
- Missing Tesseract executable.
- Temporary-file cleanup.
- Extraction warnings.
- OCR output reaching the review screen.
- OCR output reaching the AI interpretation pipeline.

Use fictional medical reports for testing.

Do not claim successful OCR testing without actually running OCR with an installed Tesseract engine.

Run the frontend build and tests, backend tests, and integration checks.

Fix errors caused by your changes.

## 7. Execution rules

Inspect the existing implementation first.

Make changes incrementally and preserve working functionality.

Do not generate documentation, planning reports, or unnecessary files.

Do not recreate existing components.

Do not stop after producing an assessment.

Implement OCR, integrate it with the existing workflow, and verify the actual functionality.

At the end, report:
- OCR engine installation status.
- Actual OCR test results.
- Files changed.
- Environment variables I must configure.
- Remaining deployment requirements.
- Any functionality that still requires external credentials or manual setup.

again developemnt prompt:(for copilot):
Continue working on my existing **Health Report Interpreter** project. Do not rebuild it.

## 1. Update frontend from the revised Figma prototype
Inspect the updated Figma Make prototype and its source, then compare it with the existing React frontend. Apply the prototype's changes to the actual application.
itspresent in design/Figma make source

Focus on typography, contrast, extracted-text review, uncertainty markers, navigation, correction interactions, and review summaries.

- Make typography consistently readable across screens (body text around 17–18px where appropriate); improve hierarchy and WCAG 2.2 AA contrast.
- Highlight exact uncertain OCR words/values with an icon or underline, not color alone.
- Show an uncertainty count and explanation.
- Add previous/next navigation that scrolls to and emphasizes the selected uncertainty.
- Allow users to select uncertain text, edit it, save a correction, or keep the original.
- Preserve original extracted text and distinguish user corrections.
- Use genuine OCR confidence/uncertainty metadata. If missing, implement conservative confidence detection. Do not fabricate markers or treat every `?` as uncertainty.
- Preserve all existing screens, workflow, architecture, and functionality.

## 2. Integrate Google Gemini
Replace mock-only interpretation with a real Gemini provider while retaining the mock provider for tests/development.

Project: `health_report_interpretor`
Project ID: `687594709433`
Model: `gemini-flash-latest`
Endpoint: `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent`

Implement Gemini's native request/response format and authenticate using the `X-goog-api-key` header. Do not assume the existing OpenAI-compatible provider works natively with Gemini.

- Request structured JSON where supported.
- Parse and validate output against existing Pydantic A2UI schemas.
- Preserve the component allowlist and safe React renderer.
- Handle malformed/empty responses, safety blocks, auth errors, rate limits, timeouts, and network failures.
- Never accept arbitrary HTML, JavaScript, or unapproved components.
Use backend environment variables:
`AI_PROVIDER=gemini`
`AI_API_KEY=`
`AI_MODEL=gemini-flash-latest`

Update `backend/.env.example`, but never expose, print, hardcode, or commit my API key. I will create a replacement key because the previous one was exposed, and add it directly to `backend/.env`. Never put it in frontend/VITE variables.

Verify a real Gemini API call and valid A2UI response—not just mock mode.

## 3. Verify Tesseract OCR on Windows
Tesseract is now installed at:

`C:\Program Files\Tesseract-OCR\tesseract.exe`

English language data (`eng`) is installed. Ensure the backend uses this path through `TESSERACT_CMD` or PATH.

Verify executable/version/languages, backend OCR health, and actual OCR recognition on a scanned PDF through the extraction endpoint. Test digital and mixed PDFs, page order, unreadable/low-confidence text, and temporary-file cleanup. Do not claim live OCR passed unless the real executable was used.

Keep Docker configured to install Tesseract and English data independently of Windows.

## 4. Tests and security
Run frontend build/tests and backend tests. Verify:

- Updated review UI, uncertainty navigation, and correction.
- Digital and real scanned PDF extraction.
- Real Gemini interpretation and A2UI validation.
- OCR/API error handling.
- No permanent report storage.
- No API key in frontend bundles or tracked files.
Do not weaken or remove tests to make them pass.

## 5. Deployment readiness
Inspect the actual project and hosting configuration. Report what is:

- Completed and verified
- Implemented but unverified
- Requires my action
- Required before deployment
- Optional/deferable
Check Vercel frontend, backend hosting, secrets/env vars, CORS, production Tesseract, Gemini quota/billing, HTTPS, upload limits, logging, privacy, and temporary-file cleanup.

Do not modify existing HCI documents or README. Do not generate plans or extra documentation. Implement changes, run checks, and report actual results in chat. Do not stop at recommendations or config files.