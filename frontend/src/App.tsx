import { useEffect, useRef, useState } from "react";
import { A2UIRenderer } from "@/a2ui/A2UIRenderer";
import { Icon } from "@/a2ui/catalogue";
import type { A2UIInterpretationResponse, A2UIMessage } from "@/a2ui/types";
import ReportReview, {
  confirmedText,
  findUncertainties,
  pendingUncertaintyCount,
  type ReviewState,
} from "@/ReportReview";
import {
  ApiRequestError,
  extractReportFile,
  fetchSampleReports,
  interpretReportText,
  type ExtractionResponse,
  type SampleReportInfo,
} from "@/api/client";
import type { IssueKind, QuestionItem, Screen, UncertainSpan } from "@/types/workflow";
import "./index.css";

const MAX_SIZE_BYTES = 20 * 1024 * 1024;

const FALLBACK_SAMPLES: SampleReportInfo[] = [
  {
    id: "cbc-lab",
    title: "Blood Test (CBC)",
    category: "Laboratory & Blood Report",
    filename: "CBC_Blood_Test_Report_Nov2026.pdf",
    description: "Fictional CBC report with one unclear MCV digit and low hemoglobin.",
    text: `LABORATORY REPORT — COMPLETE BLOOD COUNT (CBC)
Fictional sample • 12 November 2026

Hemoglobin (Hb): 10.8 g/dL (Ref: 12.0 - 15.5 g/dL)
WBC Count: 7,400 /uL (Ref: 4,000 - 11,000 /uL)
Platelet Count: 245,000 /uL (Ref: 150,000 - 450,000 /uL)
RBC Count: 4.1 M/uL (Ref: 3.8 - 5.2 M/uL)
MCV: 7?.4 fL (Ref: 80.0 - 100.0 fL)

Comment: Mild microcytic picture noted.`,
  },
  {
    id: "chest-xray",
    title: "Chest X-Ray",
    category: "Radiology & Imaging Report",
    filename: "Chest_Radiograph_Sample_Nov2026.pdf",
    description: "Fictional imaging report with radiological terms and impression.",
    text: `RADIOLOGY REPORT — CHEST X-RAY (PA & LATERAL)
Fictional sample • 18 November 2026

Indication: Persistent dry cough for 2 weeks.
Findings: Lungs are clear bilaterally without focal consolidation, pleural effusion, or pneumothorax. Cardiothoracic ratio is within normal limits. No acute osseous abnormality seen.
Impression: No acute cardiopulmonary process identified. Clinical correlation recommended if symptoms persist.`,
  },
  {
    id: "prescription",
    title: "Prescription",
    category: "Prescription",
    filename: "Outpatient_Prescription_Sample_Nov2026.pdf",
    description: "Fictional outpatient prescription with medical abbreviations.",
    text: `OUTPATIENT MEDICATION RECORD
Fictional sample • 20 November 2026

Rx 1: Amoxicillin 500 mg — Take 1 capsule PO TID for 7 days as prescribed.
Rx 2: Ibuprofen 400 mg — Take 1 tablet PO PRN for fever or mild pain, after food.
Notes: Complete the full antibiotic course as directed by your clinician. Return if fever persists beyond 72 hours.`,
  },
];

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "Sample document";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function classifyIssue(errorCode?: string | null, requiresOcr?: boolean): IssueKind {
  if (errorCode === "OCR_NO_READABLE_TEXT") return "unreadable";
  if (requiresOcr || errorCode === "OCR_REQUIRED" || errorCode === "OCR_ENGINE_MISSING") {
    return "ocr_required";
  }
  if (errorCode === "UNSUPPORTED_FORMAT" || errorCode === "FILE_TOO_LARGE") return "unsupported";
  if (errorCode === "EMPTY_FILE" || errorCode === "CORRUPT_OR_ENCRYPTED_PDF") return "corrupt";
  if (errorCode === "PARTIAL_EXTRACTION") return "partial";
  return "unreadable";
}

function Button({
  children,
  onClick,
  secondary = false,
  disabled = false,
  type = "button",
  ariaLabel,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  secondary?: boolean;
  disabled?: boolean;
  type?: "button" | "submit";
  ariaLabel?: string;
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      aria-label={ariaLabel}
      className={secondary ? "btn secondary" : "btn"}
    >
      {children}
    </button>
  );
}

export default function App() {
  const [screen, setScreen] = useState<Screen>("upload");
  const [filename, setFilename] = useState("");
  const [fileMeta, setFileMeta] = useState<{ type: string; pages: number; size: number }>({
    type: "PDF Document",
    pages: 1,
    size: 0,
  });
  const [lastFile, setLastFile] = useState<File | null>(null);
  const [isSample, setIsSample] = useState(false);
  const [samples, setSamples] = useState<SampleReportInfo[]>(FALLBACK_SAMPLES);
  const [categoryHint, setCategoryHint] = useState<string | undefined>(undefined);

  const [text, setText] = useState("");
  const [originalExtractedText, setOriginalExtractedText] = useState("");
  const [reviewState, setReviewState] = useState<ReviewState>({ source: "", changes: {} });
  const [uncertainSpans, setUncertainSpans] = useState<UncertainSpan[]>([]);
  const [extractionPages, setExtractionPages] = useState<ExtractionResponse["pages"]>([]);
  const [extractionWarnings, setExtractionWarnings] = useState<string[]>([]);
  const [ocrUsed, setOcrUsed] = useState(false);
  const [activePageIndex, setActivePageIndex] = useState<number | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  const [progress, setProgress] = useState(0);
  const [processingPhase, setProcessingPhase] = useState<"extracting" | "interpreting">(
    "extracting",
  );
  const [statusMessage, setStatusMessage] = useState("Preparing document");

  const [error, setError] = useState("The document could not be read reliably.");
  const [issueKind, setIssueKind] = useState<IssueKind>("unreadable");
  const [guidance, setGuidance] = useState<string[]>([
    "Use a sharper, well-lit scan or export the original digital PDF.",
    "Make sure the file is not password-protected or empty.",
    "Supported upload format for direct text extraction: PDF (up to 20 MB).",
  ]);

  const [interpretation, setInterpretation] = useState<A2UIInterpretationResponse | null>(null);
  const [sectionIndex, setSectionIndex] = useState(0);
  const [showFullSourceInDetail, setShowFullSourceInDetail] = useState(false);

  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [ownQuestion, setOwnQuestion] = useState("");
  const [addingQuestion, setAddingQuestion] = useState(false);

  const [drag, setDrag] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const [toast, setToast] = useState("");
  const [confirmNewReport, setConfirmNewReport] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    fetchSampleReports()
      .then((loaded) => {
        if (loaded.length > 0) setSamples(loaded);
      })
      .catch(() => {
        // Fallback samples remain available if backend is starting up.
      });
  }, []);

  useEffect(() => {
    headingRef.current?.focus();
  }, [screen]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const stepIndex =
    screen === "upload" || screen === "processing" || screen === "error"
      ? 0
      : screen === "review"
        ? 1
        : screen === "dashboard" || screen === "detail"
          ? 2
          : 3;

  function go(next: Screen) {
    setConfirmNewReport(false);
    setScreen(next);
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function clearSessionState(targetScreen: Screen = "upload") {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setFilename("");
    setFileMeta({ type: "PDF Document", pages: 1, size: 0 });
    setLastFile(null);
    setIsSample(false);
    setCategoryHint(undefined);
    setText("");
    setOriginalExtractedText("");
    setReviewState({ source: "", changes: {} });
    setUncertainSpans([]);
    setExtractionPages([]);
    setExtractionWarnings([]);
    setOcrUsed(false);
    setActivePageIndex(null);
    setConfirmed(false);
    setProgress(0);
    setInterpretation(null);
    setSectionIndex(0);
    setShowFullSourceInDetail(false);
    setQuestions([]);
    setOwnQuestion("");
    setAddingQuestion(false);
    setCancelled(false);
    setConfirmNewReport(false);
    go(targetScreen);
  }

  function requestReset() {
    if (screen === "dashboard" || screen === "detail" || screen === "questions") {
      setConfirmNewReport(true);
      return;
    }
    clearSessionState("upload");
  }

  async function handleFileUpload(file?: File) {
    if (!file) return;

    setFilename(file.name);
    setLastFile(file);
    setIsSample(false);
    setCategoryHint(undefined);
    setConfirmed(false);
    setCancelled(false);
    setInterpretation(null);
    setText("");
    setOriginalExtractedText("");
    setReviewState({ source: "", changes: {} });
    setUncertainSpans([]);
    setExtractionPages([]);
    setExtractionWarnings([]);
    setOcrUsed(false);
    setActivePageIndex(null);

    if (file.size === 0) {
      setIssueKind("corrupt");
      setError("This file is empty (0 bytes). Please select a complete report.");
      setGuidance([
        "Check that the PDF finished downloading before uploading.",
        "Select a valid PDF file up to 20 MB.",
      ]);
      go("error");
      return;
    }

    if (file.size > MAX_SIZE_BYTES) {
      setIssueKind("unsupported");
      setError("This file exceeds the 20 MB limit. Please select a smaller file.");
      setGuidance([
        "Compress or export a smaller PDF under 20 MB.",
        "Upload one report document at a time.",
      ]);
      go("error");
      return;
    }

    const extMatch = /\.(pdf|jpe?g|png)$/i.exec(file.name);
    if (!extMatch) {
      setIssueKind("unsupported");
      setError(
        "This file format is not supported. Please select a PDF document (or JPG/PNG to check OCR availability).",
      );
      setGuidance([
        "Export or save your report as a digital PDF.",
        "Supported formats: PDF (direct text extraction), JPG, JPEG, PNG.",
      ]);
      go("error");
      return;
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setProcessingPhase("extracting");
    setProgress(15);
    setStatusMessage("Validating document and uploading");
    setFileMeta({
      type: extMatch[1].toUpperCase() === "PDF" ? "PDF Document" : `${extMatch[1].toUpperCase()} Image`,
      pages: 1,
      size: file.size,
    });
    go("processing");

    try {
      const result = await extractReportFile(
        file,
        (pct) => {
          setProgress(pct);
          if (pct < 45) setStatusMessage("Uploading document securely for this session");
          else if (pct < 85) setStatusMessage("Extracting text and checking readability");
          else setStatusMessage("Preparing extracted text for your review");
        },
        controller.signal,
      );

      if (result.status === "error" || !result.extractedText.trim()) {
        setIssueKind(classifyIssue(result.errorCode, result.requiresOcr));
        setError(
          result.errorMessage ||
          "We could not extract readable text from this file.",
        );
        if (result.guidance && result.guidance.length > 0) {
          setGuidance(result.guidance);
        }
        go("error");
        return;
      }

      setFileMeta({
        type: result.fileType || "PDF Document",
        pages: result.pageCount || 1,
        size: result.fileSizeBytes || file.size,
      });
      setExtractionPages(result.pages || []);
      setExtractionWarnings(result.warnings || []);
      setOcrUsed(Boolean(result.ocrUsed));
      setActivePageIndex(null);
      setText(result.extractedText);
      setOriginalExtractedText(result.extractedText);
      setReviewState({ source: result.extractedText, changes: {} });
      setUncertainSpans(result.uncertainSpans || []);
      go("review");
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      if (err instanceof ApiRequestError) {
        setIssueKind(classifyIssue(err.detail.errorCode, err.detail.requiresOcr));
        setError(err.detail.message);
        if (err.detail.guidance && err.detail.guidance.length > 0) {
          setGuidance(err.detail.guidance);
        }
      } else {
        setIssueKind("unreadable");
        setError("An unexpected error occurred while processing your file.");
      }
      go("error");
    } finally {
      abortControllerRef.current = null;
    }
  }

  function startSampleReport(sample: SampleReportInfo) {
    setFilename(sample.filename);
    setLastFile(null);
    setIsSample(true);
    setCategoryHint(sample.category);
    setFileMeta({ type: "Sample PDF", pages: 1, size: 0 });
    const sampleSpans = findUncertainties(sample.text);
    setExtractionPages([
      {
        pageNumber: 1,
        text: sample.text,
        uncertainLines: Array.from(
          new Set(sampleSpans.map((span) => sample.text.slice(0, span.start).split("\n").length)),
        ),
      },
    ]);
    setExtractionWarnings([]);
    setOcrUsed(false);
    setActivePageIndex(null);
    setText(sample.text);
    setOriginalExtractedText(sample.text);
    setReviewState({ source: sample.text, changes: {} });
    setUncertainSpans([]);
    setConfirmed(false);
    setCancelled(false);
    setInterpretation(null);
    go("review");
  }

  function simulateExtractionErrorDemo() {
    setFilename("Sample_Blurry_Scan.pdf");
    setLastFile(null);
    setIsSample(true);
    setFileMeta({ type: "Scanned PDF", pages: 1, size: 420000 });
    setIssueKind("ocr_required");
    setError(
      "This scanned document contains image-only pages and OCR is not enabled on this server. No text could be extracted reliably.",
    );
    setGuidance([
      "Upload the original digital PDF exported from your lab or clinic portal.",
      "If you only have a paper copy, convert it using a text-searchable PDF tool before uploading.",
      "You can also try one of the fictional sample reports on the home screen.",
    ]);
    go("error");
  }

  async function handleConfirmAndInterpret() {
    if (!confirmed || !text.trim() || pendingAreas > 0) return;

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setProcessingPhase("interpreting");
    setProgress(25);
    setStatusMessage("Identifying report structure and terminology");
    go("processing");

    const progressTimer = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 88) return prev;
        if (prev >= 55) setStatusMessage("Composing validated A2UI explanation components");
        return prev + 12;
      });
    }, 280);

    try {
      const response = await interpretReportText(
        {
          confirmedText: text,
          filename: filename || "Uploaded_Report.pdf",
          reportCategoryHint: categoryHint,
        },
        controller.signal,
      );

      window.clearInterval(progressTimer);
      setProgress(100);
      setInterpretation(response);
      setSectionIndex(0);
      setShowFullSourceInDetail(false);
      setQuestions(
        response.suggestedQuestions.map((q, idx) => ({
          id: `suggested-${idx}`,
          text: q,
          selected: idx < 2,
        })),
      );
      go("dashboard");
    } catch (err) {
      window.clearInterval(progressTimer);
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      setIssueKind("unreadable");
      setError(
        err instanceof ApiRequestError
          ? err.detail.message
          : "We couldn't generate an explanation right now. Your confirmed text is preserved—please retry.",
      );
      setGuidance([
        "Return to your reviewed text or try uploading again.",
      ]);
      go("error");
    } finally {
      abortControllerRef.current = null;
    }
  }

  function handleCancelProcessing() {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setText("");
    setInterpretation(null);
    setQuestions([]);
    setConfirmed(false);
    setCancelled(true);
    go("complete");
  }

  const reviewUncertainties = findUncertainties(reviewState.source, uncertainSpans);
  const pendingAreas = pendingUncertaintyCount(reviewState, uncertainSpans);
  const reviewMessages: A2UIMessage[] = [
    {
      type: "UncertaintyNotice",
      title:
        reviewUncertainties.length > 0
          ? `Uncertain text flagged (${reviewUncertainties.length})`
          : ocrUsed
            ? "OCR extraction requires your verification"
            : "Before AI interpretation",
      text:
        reviewUncertainties.length > 0
          ? `${reviewUncertainties.length} exact word or value(s) are flagged from explicit markers or OCR confidence metadata. Review and correct them against your original document, or keep them marked uncertain so nothing is guessed.`
          : ocrUsed
            ? "Text on one or more pages was recognized with Tesseract OCR. Please verify all numbers, decimal points, units, and abbreviations against your original report."
            : "Only the text you confirm on the left will be interpreted. Missing values, reference ranges, and clinical history will never be invented.",
      source: reviewUncertainties[0]?.text,
    },
    ...extractionWarnings.map((warning, idx) => ({
      type: "UncertaintyNotice" as const,
      id: `extract-warn-${idx}`,
      title: "Extraction notice",
      text: warning,
    })),
  ];

  const sections = interpretation?.sections || [];
  const activeSection = sections[sectionIndex] || sections[0];
  const selectedQuestionsCount = questions.filter((q) => q.selected).length;
  const aiLabel = interpretation?.isMock ? "SIMULATED AI (MOCK)" : "AI EXPLANATION";

  return (
    <div className="app">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header>
        <div className="header-inner">
          <button
            type="button"
            className="brand"
            onClick={requestReset}
            aria-label="Health Report Interpreter home — start or reset session"
          >
            <span className="brand-mark">
              <Icon name="heart" size={25} />
            </span>
            <span>
              Health Report <b>Interpreter</b>
            </span>
          </button>
          <div className="header-right">
            <span className="pill">
              <span className="dot" aria-hidden="true" /> Informational support only
            </span>
          </div>
        </div>
      </header>

      <nav className="steps" aria-label="Report interpretation progress">
        <ol className="steps-inner">
          {["Upload report", "Review text", "Understand report", "Prepare questions"].map(
            (label, i) => (
              <li
                className={`step ${i === stepIndex ? "active" : ""} ${i < stepIndex ? "done" : ""}`}
                key={label}
                aria-current={i === stepIndex ? "step" : undefined}
              >
                <span className="step-number" aria-hidden="true">
                  {i < stepIndex ? <Icon name="check" size={16} /> : i + 1}
                </span>
                <span>{label}</span>
                {i < 3 && <div className="step-line" aria-hidden="true" />}
              </li>
            ),
          )}
        </ol>
      </nav>

      <main id="main-content" tabIndex={-1}>
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          aria-label="Select a medical report file (PDF, JPG, JPEG, or PNG)"
          className="hidden"
          onChange={(e) => {
            handleFileUpload(e.target.files?.[0]);
            e.target.value = "";
          }}
        />

        {confirmNewReport && (
          <div className="confirm-banner" role="alertdialog" aria-labelledby="confirm-reset-title">
            <p id="confirm-reset-title">
              <strong>Start a new report?</strong> Starting over will clear the current report text
              and explanation from this temporary session.
            </p>
            <div className="button-row">
              <Button secondary onClick={() => setConfirmNewReport(false)}>
                Keep current report
              </Button>
              <Button onClick={() => clearSessionState("upload")}>Clear and start new report</Button>
            </div>
          </div>
        )}

        {screen === "upload" && (
          <>
            <div className="page-heading">
              <span className="eyebrow">A LITTLE CLARITY. A MORE CONFIDENT CONVERSATION.</span>
              <h1 ref={headingRef} tabIndex={-1}>
                Your health report.
                <br />
                <span>Made easier to understand.</span>
              </h1>
              <p>
                Turn complex medical language into clear, simple English.
                <br />
                Understand your report and feel more prepared to talk to your doctor.
              </p>
            </div>

            <div className="upload-layout">
              <div>
                <div className="card upload-card">
                  <div className="card-title">
                    <span className="small-number" aria-hidden="true">
                      01
                    </span>
                    <h2>Start with your medical report</h2>
                  </div>
                  <p className="muted">
                    Upload a PDF or clear image report to extract text (with OCR for scanned pages),
                    review it, and view structured A2UI explanations.
                  </p>

                  <div
                    className={`dropzone ${drag ? "dragging" : ""}`}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDrag(true);
                    }}
                    onDragLeave={() => setDrag(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDrag(false);
                      handleFileUpload(e.dataTransfer.files[0]);
                    }}
                  >
                    <span className="upload-icon">
                      <Icon name="upload" size={30} />
                    </span>
                    <h3>Drag and drop your report here</h3>
                    <p>or choose a file from your device</p>
                    <Button onClick={() => fileInputRef.current?.click()}>
                      <Icon name="plus" size={18} /> Select a file
                    </Button>
                    <small>
                      PDF, JPG, JPEG or PNG (with OCR) <span>•</span> Up to 20 MB
                    </small>
                  </div>

                  <div className="sample-selector">
                    <span className="muted">
                      <Icon name="file" size={16} /> Try a fictional sample report:
                    </span>
                    <div className="sample-pills">
                      {samples.map((sample) => (
                        <button
                          key={sample.id}
                          type="button"
                          className="sample-pill"
                          onClick={() => startSampleReport(sample)}
                        >
                          {sample.title} <Icon name="arrow" size={14} />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="supported">
                    <span className="mini-label">SUPPORTED REPORT TYPES</span>
                    <div className="chips">
                      {[
                        "Lab & blood",
                        "Radiology & imaging",
                        "Diagnostic & specialist",
                        "Prescriptions",
                        "Discharge summaries",
                        "ECG reports",
                        "General screening",
                      ].map((t) => (
                        <span key={t}>{t}</span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="disclaimer" role="note">
                  <Icon name="info" />
                  <p>
                    <strong>Understanding, not diagnosis.</strong> This tool explains report text.
                    It does not diagnose conditions, prescribe medicines, or replace a healthcare
                    professional.
                  </p>
                </div>
              </div>

              <aside className="upload-sidebar" aria-label="How it works and privacy">
                <div className="card how-card">
                  <span className="mini-label">A CLEAR PATH FORWARD</span>
                  <h2>How it works</h2>
                  <div className="how-list">
                    {[
                      ["upload", "Upload your report", "Select a PDF report up to 20 MB."],
                      ["file", "Check the extracted text", "Review and edit anything unclear."],
                      [
                        "spark",
                        "Understand your results",
                        "Explore structured A2UI cards, terms, and values.",
                      ],
                      [
                        "chat",
                        "Prepare for your doctor",
                        "Select or add questions for your next visit.",
                      ],
                    ].map(([icon, title, desc], i) => (
                      <div className="how-item" key={title}>
                        <div className="how-icon">
                          <Icon name={icon} />
                        </div>
                        <div>
                          <h3>
                            <small>0{i + 1}</small> {title}
                          </h3>
                          <p>{desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="privacy">
                  <Icon name="shield" size={23} />
                  <div>
                    <h3>Temporary session privacy</h3>
                    <p>
                      Uploads are processed temporarily and are not saved to report history. Only
                      the text you confirm is sent to the configured AI provider (Gemini when
                      enabled) for an explanation; the original PDF is not sent to Gemini.
                    </p>
                    <span>
                      <Icon name="lock" size={13} /> No account required. You stay in control.
                    </span>
                  </div>
                </div>
              </aside>
            </div>

            <div className="demo-note">
              <span>Fictional sample reports &amp; real PDF extraction</span>
              <button type="button" className="text-button" onClick={simulateExtractionErrorDemo}>
                Explore extraction error &amp; recovery <Icon name="arrow" size={14} />
              </button>
            </div>
          </>
        )}

        {screen === "processing" && (
          <div className="center-page" aria-live="polite">
            <span className="eyebrow">
              {processingPhase === "extracting"
                ? "STEP 1 · DOCUMENT PROCESSING"
                : "STEP 2 · GENERATING A2UI EXPLANATION"}
            </span>
            <h1 ref={headingRef} tabIndex={-1}>
              {processingPhase === "extracting"
                ? "A little clarity is on its way."
                : "Organizing your report explanation."}
            </h1>
            <p>
              {processingPhase === "extracting"
                ? "We are extracting readable text from your document for you to verify."
                : "We are structuring plain-language cards from your confirmed text."}
            </p>
            <div className="card processing-card">
              <span className="large-icon">
                <Icon name={processingPhase === "extracting" ? "file" : "spark"} size={35} />
              </span>
              <h2>
                {processingPhase === "extracting"
                  ? "Extracting text from your report"
                  : "Generating structured A2UI components"}
              </h2>
              <div className="file-tag">
                <Icon />
                <span>
                  {filename} · {fileMeta.type} · {formatBytes(fileMeta.size)}
                </span>
              </div>
              <div className="progress-label">
                <span>{statusMessage}</span>
                <strong>{progress}%</strong>
              </div>
              <progress
                value={progress}
                max={100}
                aria-label={
                  processingPhase === "extracting"
                    ? "Text extraction progress"
                    : "Explanation generation progress"
                }
              />
              <p className="muted">
                {processingPhase === "extracting"
                  ? "You will inspect and confirm the extracted text before any AI interpretation runs."
                  : "All outputs are schema-validated and rendered through allowlisted A2UI components."}
              </p>
              <button type="button" className="text-button" onClick={handleCancelProcessing}>
                Cancel processing
              </button>
            </div>
          </div>
        )}

        {screen === "review" && (
          <>
            <div className="title-row">
              <div>
                <span className="eyebrow">STEP 2 · YOU’RE IN CONTROL</span>
                <h1 ref={headingRef} tabIndex={-1}>
                  Let’s check we read it right.
                </h1>
                <p>
                  Compare the extracted text with your original document. Edit any misread words or
                  numbers before continuing.
                </p>
              </div>
              <button
                type="button"
                className="text-button"
                onClick={() => clearSessionState("upload")}
              >
                <Icon name="refresh" size={16} /> Retry or replace file
              </button>
            </div>

            <div className="review-grid">
              <div className="card text-card">
                <div className="document-bar">
                  <Icon />
                  <strong>{filename}</strong>
                  <span>
                    {fileMeta.pages} page{fileMeta.pages === 1 ? "" : "s"} ·{" "}
                    {ocrUsed ? "OCR applied · " : ""}
                    {isSample ? "Fictional sample" : formatBytes(fileMeta.size)}
                  </span>
                  {extractionPages.length > 1 && (
                    <div className="page-controls" aria-label="Extracted page preview helper">
                      <button
                        type="button"
                        onClick={() =>
                          setActivePageIndex((prev) =>
                            prev === null ? 0 : Math.max(0, prev - 1),
                          )
                        }
                      >
                        Prev page
                      </button>
                      <span>
                        {activePageIndex === null
                          ? "All pages"
                          : `Page ${activePageIndex + 1} of ${extractionPages.length}`}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setActivePageIndex((prev) =>
                            prev === null
                              ? 0
                              : Math.min(extractionPages.length - 1, prev + 1),
                          )
                        }
                      >
                        Next page
                      </button>
                      {activePageIndex !== null && (
                        <button type="button" onClick={() => setActivePageIndex(null)}>
                          Show all
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {activePageIndex !== null && extractionPages[activePageIndex] ? (
                  <div className="editor-tip">
                    <Icon name="file" size={15} /> Viewing Page {activePageIndex + 1} snippet below
                    (full editable text remains below):{" "}
                    {extractionPages[activePageIndex].text.slice(0, 140)}...
                  </div>
                ) : null}

                <ReportReview
                  state={reviewState}
                  original={originalExtractedText}
                  ocrUncertainSpans={uncertainSpans}
                  onChange={(next) => {
                    setReviewState(next);
                    setText(confirmedText(next));
                    setConfirmed(false);
                    if (next.source !== originalExtractedText) setUncertainSpans([]);
                  }}
                />
              </div>

              <aside className="stack" aria-label="Verification gate and notices">
                <A2UIRenderer messages={reviewMessages} groupRelatedCards={false} />

                <div className="card">
                  <h2>Before you continue</h2>
                  <p>
                    Only the text you confirm will be interpreted. Unclear or missing values will
                    never be guessed.
                  </p>
                  {pendingAreas > 0 && (
                    <p className="review-gate-note" role="status">
                      Review each highlighted area using “Save correction” or “Keep original”
                      before continuing.
                    </p>
                  )}
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={confirmed}
                      onChange={(e) => setConfirmed(e.target.checked)}
                    />
                    <span>
                      I reviewed the extracted text, understand that unclear content remains
                      uncertain, and agree to send the confirmed text to the configured AI provider
                      for an explanation.
                    </span>
                  </label>
                  {!text.trim() && (
                    <p className="muted small" role="alert">
                      Please provide report text before continuing.
                    </p>
                  )}
                </div>
              </aside>
            </div>

            <div className="action-bar">
              <Button
                secondary
                onClick={() => {
                  setText("");
                  setConfirmed(false);
                  setCancelled(true);
                  go("upload");
                }}
              >
                Cancel session
              </Button>
              <Button
                disabled={!confirmed || !text.trim() || pendingAreas > 0}
                onClick={handleConfirmAndInterpret}
              >
                Confirm and continue <Icon name="arrow" size={17} />
              </Button>
            </div>
          </>
        )}

        {screen === "error" && (
          <div className="center-page" role="alert">
            <span className="eyebrow">EXTRACTION &amp; RECOVERY</span>
            <h1 ref={headingRef} tabIndex={-1}>
              Let’s try a clearer report.
            </h1>
            <p>We could not prepare this document reliably. No explanation has been generated.</p>
            <div className="card error-card">
              <span className="large-icon amber">
                <Icon name="alert" size={32} />
              </span>
              <h2>We couldn’t process your document safely</h2>
              {filename && (
                <div className="file-tag">
                  <Icon />
                  <span>{filename}</span>
                </div>
              )}
              <div className="notice">
                <Icon name="info" />
                <div>
                  <h3>What happened</h3>
                  <p>{error}</p>
                </div>
              </div>

              <div className="issue-list" aria-label="Detected issue classification">
                <h3>Detected Issue Type</h3>
                {[
                  ["unsupported", "Unsupported file format or size limit exceeded"],
                  ["ocr_required", "Scanned document or image requiring OCR support"],
                  ["unreadable", "Unreadable document or insufficient extractable text"],
                  ["corrupt", "Empty, corrupted, or password-protected file"],
                ].map(([kind, label]) => (
                  <div
                    key={kind}
                    className={`issue-item ${issueKind === kind ? "active" : ""}`}
                  >
                    <Icon name={issueKind === kind ? "alert" : "info"} size={14} />
                    <span>
                      {issueKind === kind ? "Detected: " : ""}
                      {label}
                    </span>
                  </div>
                ))}
              </div>

              <h3>Here’s what you can try</h3>
              <ul>
                {guidance.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>

              <div className="button-row">
                <Button onClick={() => clearSessionState("upload")}>Upload another file</Button>
                <Button
                  secondary
                  onClick={() => {
                    if (lastFile) {
                      handleFileUpload(lastFile);
                    } else if (text.trim()) {
                      go("review");
                    } else {
                      clearSessionState("upload");
                    }
                  }}
                >
                  <Icon name="refresh" size={17} /> {lastFile ? "Retry extraction" : "Back to upload"}
                </Button>
              </div>
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  setCancelled(true);
                  setText("");
                  setInterpretation(null);
                  go("upload");
                }}
              >
                Cancel session
              </button>
            </div>
          </div>
        )}

        {(screen === "dashboard" || screen === "detail") && interpretation && (
          <>
            <div className="title-row">
              <div>
                <span className="eyebrow">STEP 3 · UNDERSTAND YOUR REPORT</span>
                <h1 ref={headingRef} tabIndex={-1}>
                  {screen === "dashboard"
                    ? "A clearer picture of your report."
                    : activeSection?.title || "Section details"}
                </h1>
                <div className="report-subtitle">
                  <Icon name="file" size={16} />
                  <span>{filename}</span>
                  <div className="meta-badges">
                    <span className="category-badge">{interpretation.reportCategory}</span>
                    {isSample && <span className="sample-badge">Fictional sample</span>}
                    <span className={interpretation.isMock ? "mock-badge" : "category-badge"}>
                      {interpretation.providerLabel}
                    </span>
                  </div>
                </div>
              </div>
              <Button secondary onClick={requestReset}>
                <Icon name="plus" size={16} /> New report
              </Button>
            </div>

            <div className="legend">
              <span>
                <i className="original-dot" aria-hidden="true" /> Original report content
              </span>
              <span>
                <i className="ai-dot" aria-hidden="true" />{" "}
                {interpretation.isMock
                  ? "Simulated local mock explanation"
                  : "AI-generated explanation"}
              </span>
            </div>

            {screen === "dashboard" ? (
              <>
                <div className="dashboard-grid">
                  <div className="stack">
                    <A2UIRenderer
                      messages={interpretation.dashboardLayout.primary}
                      aiLabel={aiLabel}
                      onOpenSection={(targetId) => {
                        const idx = sections.findIndex((s) => s.id === targetId);
                        setSectionIndex(idx >= 0 ? idx : 0);
                        go("detail");
                      }}
                    />
                  </div>

                  <aside className="stack" aria-label="Medical terminology and notices">
                    <A2UIRenderer
                      messages={interpretation.dashboardLayout.secondary}
                      aiLabel={aiLabel}
                    />
                    {sections.length > 0 && (
                      <div className="card">
                        <div className="card-title">
                          <Icon name="file" />
                          <h2>Explore by section</h2>
                        </div>
                        <p className="muted">
                          Compare each section directly against your confirmed report text.
                        </p>
                        <div style={{ marginTop: 12 }}>
                          <Button secondary onClick={() => go("detail")}>
                            Open detailed section view <Icon name="arrow" size={15} />
                          </Button>
                        </div>
                      </div>
                    )}
                    <div className="question-cta">
                      <Icon name="chat" size={25} />
                      <h2>Still have questions?</h2>
                      <p>Turn what’s unclear into a useful conversation with your doctor.</p>
                      <button
                        type="button"
                        className="text-button"
                        onClick={() => go("questions")}
                      >
                        Prepare doctor questions <Icon name="arrow" size={16} />
                      </button>
                    </div>
                  </aside>
                </div>

                <div className="action-bar">
                  <button type="button" className="text-button" onClick={() => go("review")}>
                    <Icon name="back" size={16} /> Back to extracted text
                  </button>
                  <Button onClick={() => go("questions")}>
                    Prepare doctor questions <Icon name="arrow" size={16} />
                  </Button>
                </div>
              </>
            ) : (
              <>
                <div className="section-nav">
                  <button type="button" className="text-button" onClick={() => go("dashboard")}>
                    <Icon name="back" size={16} /> Back to summary
                  </button>
                  <div>
                    <label htmlFor="section-select">Section </label>
                    <select
                      id="section-select"
                      value={sectionIndex}
                      onChange={(e) => setSectionIndex(Number(e.target.value))}
                    >
                      {sections.map((s, i) => (
                        <option value={i} key={s.id}>
                          {i + 1} of {sections.length} · {s.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="detail-grid">
                  <div className="card original-panel">
                    <span className="source-label">ORIGINAL REPORT CONTENT</span>
                    <h2>
                      {showFullSourceInDetail
                        ? "Full confirmed source text"
                        : "Relevant excerpt from your report"}
                    </h2>
                    <pre>{showFullSourceInDetail ? text : activeSection?.sourceExcerpt || text}</pre>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: 10,
                      }}
                    >
                      <div className="editor-tip" style={{ padding: 0, borderTop: "none" }}>
                        <Icon name="shield" size={16} /> Exact text you confirmed in Step 2.
                      </div>
                      <button
                        type="button"
                        className="text-button"
                        onClick={() => setShowFullSourceInDetail((v) => !v)}
                      >
                        {showFullSourceInDetail ? "Show section excerpt" : "View full report text"}
                      </button>
                    </div>
                  </div>

                  <div className="stack">
                    <A2UIRenderer
                      messages={activeSection?.messages || []}
                      aiLabel={aiLabel}
                      groupRelatedCards={false}
                    />
                    <details className="card clarification">
                      <summary>Need a little more clarity?</summary>
                      <p>
                        {activeSection?.clarificationPrompt ||
                          "A single result or finding does not tell the whole story. Your doctor considers your symptoms, history, and other tests together."}
                      </p>
                    </details>
                  </div>
                </div>

                <div className="action-bar">
                  <Button secondary onClick={() => go("dashboard")}>
                    <Icon name="back" size={16} /> Return to summary
                  </Button>
                  <div className="button-row">
                    <Button
                      secondary
                      onClick={() => {
                        if (!activeSection) return;
                        const prompt = `Can you help me understand the "${activeSection.title}" section of my report?`;
                        setQuestions((prev) => {
                          if (prev.some((item) => item.text === prompt)) return prev;
                          return [
                            ...prev,
                            { id: `section-${activeSection.id}`, text: prompt, selected: true },
                          ];
                        });
                        setToast("Section added to your doctor questions.");
                      }}
                    >
                      Add to doctor questions
                    </Button>
                    <Button
                      onClick={() =>
                        sectionIndex < sections.length - 1
                          ? setSectionIndex(sectionIndex + 1)
                          : go("questions")
                      }
                    >
                      {sectionIndex < sections.length - 1 ? "Next section" : "Suggested questions"}{" "}
                      <Icon name="arrow" size={16} />
                    </Button>
                  </div>
                </div>
              </>
            )}
          </>
        )}

        {screen === "questions" && (
          <>
            <div className="title-row">
              <div>
                <span className="eyebrow">STEP 4 · YOUR NEXT CONVERSATION</span>
                <h1 ref={headingRef} tabIndex={-1}>
                  Good questions bring more clarity.
                </h1>
                <p>Choose the questions you’d like to discuss with your healthcare professional.</p>
              </div>
              <button type="button" className="text-button" onClick={() => go("dashboard")}>
                <Icon name="back" size={16} /> Back to report
              </button>
            </div>

            <div className="questions-grid">
              <aside className="stack">
                <div className="card">
                  <div className="card-title">
                    <Icon name="chat" />
                    <h2>Topics worth discussing</h2>
                  </div>
                  <ul className="topic-list">
                    {(interpretation?.unresolvedTopics?.length
                      ? interpretation.unresolvedTopics
                      : ["How these report findings relate to your medical history"]
                    ).map((topic, idx) => (
                      <li key={idx}>{topic}</li>
                    ))}
                  </ul>
                </div>

                <A2UIRenderer
                  groupRelatedCards={false}
                  messages={[
                    {
                      type: "UncertaintyNotice",
                      title: "A starting point, not medical advice",
                      text: "These are conversation prompts. Only a qualified healthcare professional can interpret findings in the context of your health.",
                    },
                  ]}
                />
              </aside>

              <div className="card question-list">
                <div className="card-title">
                  <h2>Your question list</h2>
                  <span className="pill">{selectedQuestionsCount} selected</span>
                </div>
                <p className="muted">Review, select, or add a question of your own.</p>

                {questions.map((q) => (
                  <label className={`question ${q.selected ? "selected" : ""}`} key={q.id}>
                    <input
                      type="checkbox"
                      checked={q.selected}
                      onChange={() =>
                        setQuestions((qs) =>
                          qs.map((v) => (v.id === q.id ? { ...v, selected: !v.selected } : v)),
                        )
                      }
                    />
                    <span>{q.text}</span>
                  </label>
                ))}

                {addingQuestion ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (ownQuestion.trim()) {
                        setQuestions((q) => [
                          ...q,
                          {
                            id: `custom-${Date.now()}`,
                            text: ownQuestion.trim(),
                            selected: true,
                            isCustom: true,
                          },
                        ]);
                        setOwnQuestion("");
                        setAddingQuestion(false);
                        setToast("Your question was added.");
                      }
                    }}
                  >
                    <label htmlFor="own-question">Your question</label>
                    <textarea
                      id="own-question"
                      autoFocus
                      value={ownQuestion}
                      onChange={(e) => setOwnQuestion(e.target.value)}
                      placeholder="What would you like to ask your doctor?"
                      required
                    />
                    <Button type="submit">Add question</Button>
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => setAddingQuestion(false)}
                    >
                      Cancel
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    className="text-button add-question"
                    onClick={() => setAddingQuestion(true)}
                  >
                    <Icon name="plus" size={17} /> Add your own question
                  </button>
                )}

                <div className="question-tools">
                  <button
                    type="button"
                    disabled={!selectedQuestionsCount}
                    className="text-button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(
                          questions
                            .filter((q) => q.selected)
                            .map((q, i) => `${i + 1}. ${q.text}`)
                            .join("\n"),
                        );
                        setToast("Selected questions copied to clipboard.");
                      } catch {
                        setToast("Clipboard unavailable. Use Print questions to keep a copy.");
                      }
                    }}
                  >
                    <Icon name="copy" size={16} /> Copy questions
                  </button>
                  <button type="button" className="text-button" onClick={() => window.print()}>
                    <Icon name="file" size={16} /> Print questions
                  </button>
                </div>
              </div>
            </div>

            <div className="action-bar">
              <Button secondary onClick={() => go("dashboard")}>
                <Icon name="back" size={16} /> Return to report
              </Button>
              <Button onClick={() => go("complete")}>
                Complete review <Icon name="check" size={17} />
              </Button>
            </div>
          </>
        )}

        {screen === "complete" && (
          <div className="center-page completion">
            <span className="complete-icon">
              <Icon name={cancelled ? "shield" : "check"} size={36} />
            </span>
            <span className="eyebrow">{cancelled ? "SESSION CANCELLED" : "SESSION COMPLETE"}</span>
            <h1 ref={headingRef} tabIndex={-1}>
              {cancelled
                ? "You’re always in control."
                : "A little more clarity.\nA more prepared you."}
            </h1>
            <p>
              {cancelled
                ? "Processing has stopped and temporary session content has been cleared."
                : "You’ve reviewed your report and prepared questions for your next conversation with a healthcare professional."}
            </p>
            <div className="card completion-card">
              <Icon name="file" size={27} />
              <h3>{filename || "No active report"}</h3>
              <p>
                {cancelled
                  ? "Session ended"
                  : `Report reviewed · ${selectedQuestionsCount} questions selected`}
              </p>
            </div>

            <A2UIRenderer
              groupRelatedCards={false}
              messages={[
                {
                  type: "InformationCard",
                  title: "Understanding is a starting point",
                  text:
                    interpretation?.disclaimer ||
                    "This tool helps explain report text in simple English. It does not diagnose conditions, prescribe treatment, or replace a qualified healthcare professional.",
                },
              ]}
            />

            <div className="button-row">
              {!cancelled && interpretation && (
                <Button secondary onClick={() => go("dashboard")}>
                  Return to report summary
                </Button>
              )}
              <Button onClick={() => clearSessionState("upload")}>
                Start another report <Icon name="arrow" size={17} />
              </Button>
            </div>
            <small className="muted">
              Session data is temporary and clears completely when you start another report or
              close this tab.
            </small>
          </div>
        )}
      </main>

      <footer>
        <div>
          <Icon name="shield" size={16} />
          <span>
            For understanding, not diagnosis. Always discuss medical decisions with a qualified
            healthcare professional.
          </span>
        </div>
        <span>
          Health Report Interpreter <span className="footer-dot">·</span> Informational Support Tool
        </span>
      </footer>

      {toast && (
        <div role="status" aria-live="polite" className="toast">
          <Icon name="check" size={18} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
