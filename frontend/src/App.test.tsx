import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { findUncertainties } from "./ReportReview";
import * as apiClient from "./api/client";

vi.mock("./api/client", async () => {
  const actual = await vi.importActual<typeof import("./api/client")>("./api/client");
  return {
    ...actual,
    fetchSampleReports: vi.fn().mockResolvedValue([]),
    interpretReportText: vi.fn(),
    extractReportFile: vi.fn(),
  };
});

describe("Health Report Interpreter user journey", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("completes sample upload -> review gate -> A2UI dashboard -> detail -> questions -> complete -> reset", async () => {
    const user = userEvent.setup();
    vi.mocked(apiClient.interpretReportText).mockResolvedValue({
      reportCategory: "Laboratory & Blood Report",
      isMock: true,
      providerLabel: "Simulated local mock provider",
      disclaimer: "Informational support only.",
      dashboardLayout: {
        primary: [
          {
            type: "SummaryCard",
            title: "Your report, in simple English",
            text: "Summary of fictional CBC.",
          },
          {
            type: "FindingCard",
            title: "Hemoglobin & red cells",
            source: "Hemoglobin (Hb): 10.8 g/dL",
            status: "Below listed range",
            tone: "caution",
            sectionId: "sec-1",
            text: "Hemoglobin is below the listed range.",
          },
          {
            type: "NumericalValueCard",
            title: "Hemoglobin",
            source: "10.8 g/dL (Ref: 12.0 - 15.5 g/dL)",
            status: "Below listed range",
            tone: "caution",
            text: "Below listed range",
          },
        ],
        secondary: [
          {
            type: "TerminologyCard",
            title: "Hb · Hemoglobin",
            text: "Protein carrying oxygen.",
          },
          {
            type: "UncertaintyNotice",
            title: "Unclear content detected",
            text: "MCV contains a ? character.",
          },
        ],
      },
      sections: [
        {
          id: "sec-1",
          title: "Hemoglobin & red cells",
          sourceExcerpt: "Hemoglobin (Hb): 10.8 g/dL",
          messages: [
            {
              type: "SummaryCard",
              title: "What this section means",
              text: "Detailed explanation of hemoglobin.",
            },
          ],
        },
      ],
      unresolvedTopics: ["Hemoglobin is below the printed range."],
      suggestedQuestions: ["What might explain a lower hemoglobin value in my case?"],
    });

    render(<App />);

    // Semantic landmarks for WCAG
    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: /progress/i })).toBeInTheDocument();
    expect(screen.getByRole("main")).toBeInTheDocument();

    // Start sample report
    await user.click(screen.getByRole("button", { name: /Blood Test \(CBC\)/i }));

    // Review screen gate: button disabled until checkbox checked
    const continueBtn = screen.getByRole("button", { name: /Confirm and continue/i });
    expect(continueBtn).toBeDisabled();

    // Review, navigate to, and correct the exact uncertain value before continuing.
    expect(screen.getByText(/1 uncertain area detected/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Next uncertain area/i }));
    await user.click(screen.getByRole("button", { name: /Uncertain text 1/i }));
    const correction = screen.getByLabelText(/Corrected text/i);
    await user.clear(correction);
    await user.type(correction, "79.4");
    await user.click(screen.getByRole("button", { name: /Save correction/i }));
    expect(screen.getAllByText(/User corrected/).length).toBeGreaterThan(0);
    await user.click(screen.getByText("View initial extraction (unchanged)"));
    expect(
      screen.getByText(
        (_content, element) =>
          element?.tagName === "PRE" && element.textContent?.includes("MCV: 7?.4 fL") === true,
      ),
    ).toBeInTheDocument();

    const checkbox = screen.getByRole("checkbox");
    await user.click(checkbox);
    expect(continueBtn).toBeEnabled();

    await user.click(continueBtn);

    expect(apiClient.interpretReportText).toHaveBeenCalledWith(
      expect.objectContaining({ confirmedText: expect.stringContaining("MCV: 79.4 fL") }),
      expect.any(AbortSignal),
    );

    // Dashboard renders A2UI components
    await waitFor(() => {
      expect(screen.getByText("A clearer picture of your report.")).toBeInTheDocument();
    });
    expect(screen.getByText("Summary of fictional CBC.")).toBeInTheDocument();
    expect(screen.getByText("Simulated local mock provider")).toBeInTheDocument();

    // Navigate to detailed section
    await user.click(screen.getByRole("button", { name: /Understand this finding/i }));
    expect(screen.getByText("Detailed explanation of hemoglobin.")).toBeInTheDocument();

    // Add section to doctor questions & proceed to questions
    await user.click(screen.getByRole("button", { name: /Add to doctor questions/i }));
    await user.click(screen.getByRole("button", { name: /Suggested questions/i }));
    expect(screen.getByText("Good questions bring more clarity.")).toBeInTheDocument();

    // Complete session & reset clears state
    await user.click(screen.getByRole("button", { name: /Complete review/i }));
    expect(screen.getByText("SESSION COMPLETE")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Start another report/i }));
    expect(screen.getByText("Start with your medical report")).toBeInTheDocument();
  });

  it("handles unsupported file validation and recovery without dead ends", async () => {
    const user = userEvent.setup({ applyAccept: false });
    render(<App />);

    const fileInput = screen.getByLabelText(/Select a medical report file/i);
    const badFile = new File(["plain text"], "notes.txt", { type: "text/plain" });
    await user.upload(fileInput, badFile);

    expect(screen.getByText(/This file format is not supported/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Upload another file/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Cancel session/i })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Upload another file/i }));
    expect(screen.getByText("Start with your medical report")).toBeInTheDocument();
  });

  it("prompts confirmation before clearing an active explanation and allows adding custom questions", async () => {
    const user = userEvent.setup();
    vi.mocked(apiClient.interpretReportText).mockResolvedValue({
      reportCategory: "Prescription",
      isMock: true,
      providerLabel: "Simulated local mock provider",
      disclaimer: "Informational support only.",
      dashboardLayout: {
        primary: [
          {
            type: "SummaryCard",
            title: "Medication overview",
            text: "Two medications listed.",
          },
          {
            type: "InformationCard",
            title: "Medication entry 1",
            source: "Rx 1: Amoxicillin 500 mg PO TID",
            text: "Take by mouth three times daily.",
          },
        ],
        secondary: [
          {
            type: "TerminologyCard",
            title: "PO · By mouth",
            text: "Taken orally.",
          },
          {
            type: "UncertaintyNotice",
            title: "Understanding the limitations",
            text: "Check allergies with your pharmacist.",
          },
        ],
      },
      sections: [],
      unresolvedTopics: ["Duration of treatment"],
      suggestedQuestions: ["Should I take this with food?"],
    });

    render(<App />);
    await user.click(screen.getByRole("button", { name: /Prescription/i }));
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: /Confirm and continue/i }));

    await waitFor(() => {
      expect(screen.getByText("Medication overview")).toBeInTheDocument();
    });
    // Verify NumericalValueCard table is omitted when not in A2UI payload
    expect(screen.queryByText(/CONFIRMED SOURCE VALUE & RANGE/i)).not.toBeInTheDocument();

    // Clicking "New report" prompts confirmation instead of immediately wiping state
    await user.click(screen.getByRole("button", { name: /New report/i }));
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Keep current report/i }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();

    // Go to questions and add a custom question
    await user.click(screen.getAllByRole("button", { name: /Prepare doctor questions/i })[0]);
    await user.click(screen.getByRole("button", { name: /Add your own question/i }));
    await user.type(screen.getByLabelText(/Your question/i), "Can I take this with milk?");
    await user.click(screen.getByRole("button", { name: /^Add question$/i }));
    expect(screen.getByText("Can I take this with milk?")).toBeInTheDocument();
  });

  it("delivers OCR-extracted text and warnings to the review screen and into AI interpretation", async () => {
    const user = userEvent.setup();
    const extractedText = "Hemoglobin (Hb): 11.4 g/dL (Ref: 12.0 - 15.5 g/dL)";
    const uncertainStart = extractedText.indexOf("11.4");
    vi.mocked(apiClient.extractReportFile).mockResolvedValue({
      status: "partial",
      filename: "scanned_lab.pdf",
      fileType: "Scanned PDF (OCR)",
      fileSizeBytes: 54321,
      pageCount: 1,
      extractedText,
      uncertainSpans: [
        {
          start: uncertainStart,
          end: uncertainStart + "11.4".length,
          text: "11.4",
          confidence: 42,
          source: "ocr",
        },
      ],
      pages: [
        {
          pageNumber: 1,
          text: extractedText,
          uncertainLines: [1],
          uncertainSpans: [
            {
              start: uncertainStart,
              end: uncertainStart + "11.4".length,
              text: "11.4",
              confidence: 42,
              source: "ocr",
            },
          ],
          extractionMethod: "ocr",
          ocrConfidence: 89.2,
        },
      ],
      uncertainCount: 0,
      requiresOcr: false,
      ocrUsed: true,
      ocrEngineVersion: "5.5.0",
      unreadablePages: [],
      warnings: [
        "OCR was used on page(s) [1]. Please verify all numbers, decimal points, units, and abbreviations.",
      ],
    });

    vi.mocked(apiClient.interpretReportText).mockResolvedValue({
      reportCategory: "Laboratory & Blood Report",
      isMock: true,
      providerLabel: "Simulated local mock provider",
      disclaimer: "Informational support only.",
      dashboardLayout: {
        primary: [
          {
            type: "SummaryCard",
            title: "OCR report overview",
            text: "Hemoglobin is slightly below the listed range.",
          },
        ],
        secondary: [
          {
            type: "UncertaintyNotice",
            title: "Limitations",
            text: "Discuss with your doctor.",
          },
        ],
      },
      sections: [],
      unresolvedTopics: ["Hemoglobin value"],
      suggestedQuestions: ["Can we review my hemoglobin result?"],
    });

    render(<App />);
    const fileInput = screen.getByLabelText(/Select a medical report file/i);
    const pdfFile = new File(["%PDF-1.4 scanned"], "scanned_lab.pdf", {
      type: "application/pdf",
    });
    await user.upload(fileInput, pdfFile);

    await waitFor(() => {
      expect(screen.getByText("Let’s check we read it right.")).toBeInTheDocument();
    });
    expect(screen.getByText(/Uncertain text flagged \(1\)/i)).toBeInTheDocument();
    expect(screen.getByText(/OCR was used on page\(s\) \[1\]/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Uncertain text 1/i }));
    expect(screen.getByText(/OCR confidence: 42%/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Keep original/i }));
    expect(
      screen.getAllByText(extractedText).length,
    ).toBeGreaterThan(0);

    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: /Confirm and continue/i }));

    await waitFor(() => {
      expect(screen.getByText("OCR report overview")).toBeInTheDocument();
    });
    expect(apiClient.interpretReportText).toHaveBeenCalledWith(
      expect.objectContaining({
        filename: "scanned_lab.pdf",
        confirmedText: "Hemoglobin (Hb): 11.4 g/dL (Ref: 12.0 - 15.5 g/dL)",
      }),
      expect.any(AbortSignal),
    );
  });

  it("only flags explicit or numeric uncertainty markers, not ordinary question punctuation", () => {
    const text = "Is this result concerning?\nMCV: 7?.4 fL\nComment: [illegible]";
    expect(findUncertainties(text).map(({ text: value }) => value)).toEqual([
      "7?.4",
      "[illegible]",
    ]);
  });
});
