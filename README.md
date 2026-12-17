<!-- @format -->

# Health Report Interpreter

## Project Overview

Health Report Interpreter is an AI-assisted application designed to help users understand medical reports through simple, accessible explanations.

It supports different medical report categories, including laboratory reports, radiology reports, diagnostic reports, prescriptions, discharge summaries, ECG reports, and general screening reports.

The system is informational and does not provide medical diagnoses or treatment recommendations.

## Project Type

Individual HCI Project.

## Technology Stack

- Frontend: React + TypeScript
- Backend: Python + FastAPI
- Database and Authentication: Supabase
- AI Integration: LLM API
- AI-driven interface: A2UI (structured UI messages rendered through predefined React components)

## Design Reference

**Figma Make Prototype:**

https://www.figma.com/make/qapL4gWHcUjyYJfshRy4Vw/Health-Report-Interpreter-Prototype?fullscreen=1&t=HvLhP1jZpEjZhppu-1&code-node-id=0-6

The downloaded Figma Make source code is stored in:

`design/figma-make-source/`

The original ZIP backup is stored in:

`design/figma-make-prototype.zip`

Use the prototype as the primary UI reference. Preserve its visual design and existing interactions wherever practical.

## Project Documentation

All HCI research, analysis, requirements, task models, interaction diagrams, and wireframes are stored in the `docs/` directory.

Review these documents before implementing application functionality.

## Critical Requirement: A2UI and WCAG

The application must implement genuine A2UI functionality and follow WCAG:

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
