import { useEffect, useRef, useState } from "react";
import ReportReview, { confirmedText, findUncertainties, type ReviewState } from "./ReportReview";
import "./index.css";
type Screen =
  | "upload"
  | "processing"
  | "review"
  | "error"
  | "dashboard"
  | "detail"
  | "questions"
  | "complete";
function Icon({ name = "file", size = 20 }: { name?: string; size?: number }) {
  const paths: Record<string, string> = {
    file: "M14 2H6a2 2 0 0 0-2 2v16h16V8z M14 2v6h6 M8 12h8 M8 16h6",
    upload: "M12 16V3 M7 8l5-5 5 5 M4 16v5h16v-5",
    shield: "M12 2l8 3v6c0 5-8 10-8 10S4 16 4 11V5z M8 11l3 3 5-6",
    arrow: "M5 12h14 M14 7l5 5-5 5",
    back: "M19 12H5 M10 7l-5 5 5 5",
    check: "M5 12l4 4L19 6",
    info: "M12 11v6 M12 7v.1 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
    spark: "M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z",
    book: "M12 5v16 M12 5C8 2 3 3 2 4v15c4-2 7-1 10 2 3-3 6-4 10-2V4c-3-2-7-2-10 1",
    chat: "M21 11a9 9 0 0 1-9 9H3l2-5a9 9 0 1 1 16-4z",
    lock: "M6 10V7a6 6 0 0 1 12 0v3 M4 10h16v12H4z",
    refresh: "M20 7a9 9 0 1 0 1 9 M20 2v6h-6",
    down: "M6 9l6 6 6-6",
    heart: "M3 12h4l3-7 4 14 3-7h4",
    plus: "M12 5v14 M5 12h14",
    copy: "M8 8h13v13H8z M16 8V3H3v13h5",
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name] || paths.file} />
    </svg>
  );
}
const initial = `LABORATORY REPORT — COMPLETE BLOOD COUNT (CBC)\nFictional sample • 12 November 2026\n\nHemoglobin (Hb): 10.8 g/dL (Ref: 12.0 - 15.5 g/dL)\nWBC Count: 7,400 /uL (Ref: 4,000 - 11,000 /uL)\nPlatelet Count: 245,000 /uL (Ref: 150,000 - 450,000 /uL)\nRBC Count: 4.1 M/uL (Ref: 3.8 - 5.2 M/uL)\nMCV: 7?.4 fL (Ref: 80.0 - 100.0 fL)\n\nComment: Mild microcytic picture noted.`;
const sections = ["Hemoglobin & red cells", "White blood cells", "Platelets", "Report comments"];
type Message = {
  type:
  | "SummaryCard"
  | "FindingCard"
  | "TerminologyCard"
  | "NumericalValueCard"
  | "InformationCard"
  | "UncertaintyNotice";
  title: string;
  text: string;
  source?: string;
};
function SummaryCard({ title, text }: Message) {
  return (
    <article className="card summary">
      <div className="card-title">
        <span className="icon-box">
          <Icon name="spark" />
        </span>
        <h2>{title}</h2>
        <span className="ai-label">AI EXPLANATION</span>
      </div>
      <p>{text}</p>
      <div className="summary-foot">
        <Icon name="shield" size={15} /> Based only on your confirmed report text
      </div>
    </article>
  );
}
function FindingCard({ title, text, source }: Message) {
  return (
    <article className="finding">
      <div className="finding-icon">
        <Icon name="info" size={18} />
      </div>
      <div>
        <h3>{title}</h3>
        <small className="source-label">ORIGINAL REPORT</small>
        <p className="source-inline">{source}</p>
        <p>{text}</p>
      </div>
    </article>
  );
}
function TerminologyCard({ title, text }: Message) {
  return (
    <details className="term">
      <summary>
        {title}
        <Icon name="down" size={15} />
      </summary>
      <p>{text}</p>
    </details>
  );
}
function NumericalValueCard({ title, text, source }: Message) {
  return (
    <div className="value-row">
      <strong>{title}</strong>
      <span>{source || "Not available"}</span>
      <span>{text}</span>
    </div>
  );
}
function InformationCard({ title, text, source }: Message) {
  return (
    <article className="card">
      <div className="card-title">
        <Icon name="book" />
        <h2>{title}</h2>
      </div>
      {source && (
        <blockquote>
          <small>ORIGINAL REPORT</small>
          {source}
        </blockquote>
      )}
      <p>
        <span className="explain-label">Plain English</span>
        {text}
      </p>
    </article>
  );
}
function UncertaintyNotice({ title, text }: Message) {
  return (
    <aside className="notice">
      <Icon name="info" />
      <div>
        <h3>{title}</h3>
        <p>{text}</p>
      </div>
    </aside>
  );
}
const catalogue = {
  SummaryCard,
  FindingCard,
  TerminologyCard,
  NumericalValueCard,
  InformationCard,
  UncertaintyNotice,
};
function A2UI({ messages }: { messages: Message[] }) {
  return (
    <>
      {messages.map((m, i) => {
        const Component = catalogue[m.type];
        return Object.prototype.hasOwnProperty.call(catalogue, m.type) &&
          typeof m.title === "string" &&
          typeof m.text === "string" ? (
          <div key={i} data-a2ui-component={m.type}>
            <Component {...m} />
          </div>
        ) : null;
      })}
    </>
  );
}
function Button({
  children,
  onClick,
  secondary = false,
  disabled = false,
}: {
  children: React.ReactNode;
  onClick: () => void;
  secondary?: boolean;
  disabled?: boolean;
}) {
  return (
    <button disabled={disabled} onClick={onClick} className={secondary ? "btn secondary" : "btn"}>
      {children}
    </button>
  );
}
export default function App() {
  const [reviewState, setReviewState] = useState<ReviewState>({ source: initial, changes: {} });
  const pendingAreas = findUncertainties(reviewState.source).filter(
    (area) => !reviewState.changes[area.start],
  ).length;
  const [screen, setScreen] = useState<Screen>("upload"),
    [filename, setFilename] = useState("CBC_Blood_Test_Report_Nov2026.pdf"),
    [text, setText] = useState(initial),
    [confirmed, setConfirmed] = useState(false),
    [progress, setProgress] = useState(0),
    [fail, setFail] = useState(false),
    [error, setError] = useState("The scan is blurry or the text is too faint to read reliably."),
    [section, setSection] = useState(0),
    [drag, setDrag] = useState(false),
    [cancelled, setCancelled] = useState(false),
    [toast, setToast] = useState(""),
    [own, setOwn] = useState(""),
    [adding, setAdding] = useState(false);
  const [questions, setQuestions] = useState([
    { text: "What do the values outside the listed ranges mean in my case?", selected: true },
    {
      text: "Part of the MCV value was unclear. Can we verify the original number together?",
      selected: true,
    },
    {
      text: "What does “mild microcytic picture” mean in the context of my health?",
      selected: false,
    },
    {
      text: "Are any follow-up checks needed alongside my symptoms or medical history?",
      selected: false,
    },
  ]);
  const input = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const step =
    screen === "upload" || screen === "processing" || screen === "error"
      ? 0
      : screen === "review"
        ? 1
        : screen === "dashboard" || screen === "detail"
          ? 2
          : 3;
  function go(s: Screen) {
    setScreen(s);
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    heading.current?.focus();
  }, [screen]);
  useEffect(() => {
    if (screen !== "processing") return;
    const t = setInterval(() => setProgress((p) => Math.min(100, p + 10)), 220);
    return () => clearInterval(t);
  }, [screen]);
  useEffect(() => {
    if (screen === "processing" && progress === 100) {
      go(fail ? "error" : "review");
    }
  }, [progress, screen, fail]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(""), 3500);
      return () => clearTimeout(t);
    }
  }, [toast]);
  function start(failure = false, name = filename) {
    setFilename(name);
    setProgress(0);
    setFail(failure);
    setConfirmed(false);
    setText(initial);
    setReviewState({ source: initial, changes: {} });
    setCancelled(false);
    go("processing");
  }
  function upload(file?: File) {
    if (!file) return;
    setFilename(file.name);
    if (!/\.(pdf|jpe?g|png)$/i.test(file.name) || file.size > 20 * 1024 * 1024 || file.size === 0) {
      setError(
        file.size > 20 * 1024 * 1024
          ? "This file exceeds the 20 MB limit. Please select a smaller file."
          : file.size === 0
            ? "This file is empty. Please select a complete document."
            : "This file format is not supported. Please select a PDF, JPG, JPEG, or PNG.",
      );
      go("error");
    } else start(false, file.name);
  }
  function reset() {
    setText(initial);
    setReviewState({ source: initial, changes: {} });
    setConfirmed(false);
    setCancelled(false);
    setQuestions((q) => q.slice(0, 4).map((v, i) => ({ ...v, selected: i < 2 })));
    go("upload");
  }
  const lines = text.split("\n");
  const getLine = (key: string) =>
    lines.find((l) => l.startsWith(key)) || `${key}: Not available in confirmed text`;
  const uncertainty = findUncertainties(text).length > 0;
  const summary: Message = {
    type: "SummaryCard",
    title: "Your report, in simple English",
    text:
      text === initial
        ? "This complete blood count (CBC) looks at different cells in your blood. White blood cells, platelets, and red blood cell count are within the ranges printed on your report. Hemoglobin is below the listed range. One value needs verification."
        : "You have updated the extracted report. The confirmed source is shown below. This prototype cannot reliably interpret edited medical content; please review the exact values with a healthcare professional.",
  };
  const uncertaintyMessage: Message = {
    type: "UncertaintyNotice",
    title: uncertainty ? "One value needs a second look" : "Understanding the limitations",
    text: uncertainty
      ? "The MCV value contains an unclear character. We have not guessed the missing number or drawn a conclusion from it. Your medical history is not included."
      : "These sample explanations do not include your medical history and cannot determine what a result means for your health.",
  };
  const selectedCount = questions.filter((q) => q.selected).length;
  return (
    <div className="app">
      <header>
        <div className="header-inner">
          <button className="brand" onClick={reset} aria-label="Health Report Interpreter home">
            <span className="brand-mark">
              <Icon name="heart" size={25} />
            </span>
            <span>
              Health Report <b>Interpreter</b>
            </span>
          </button>
          <div className="header-right">
            <span className="pill">
              <span className="dot" /> Informational support only
            </span>
            <span className="header-divider" />
            <span className="prototype-label">INTERACTIVE PROTOTYPE</span>
          </div>
        </div>
      </header>
      <div className="steps">
        <div className="steps-inner">
          {["Upload report", "Review text", "Understand report", "Prepare questions"].map(
            (s, i) => (
              <div
                className={`step ${i === step ? "active" : ""} ${i < step ? "done" : ""}`}
                key={s}
              >
                <span className="step-number">
                  {i < step ? <Icon name="check" size={16} /> : i + 1}
                </span>
                <span>{s}</span>
                {i < 3 && <div className="step-line" />}
              </div>
            ),
          )}
        </div>
      </div>
      <main>
        <input
          ref={input}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          className="hidden"
          onChange={(e) => {
            upload(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        {screen === "upload" && (
          <>
            <div className="page-heading">
              <span className="eyebrow">A LITTLE CLARITY. A MORE CONFIDENT CONVERSATION.</span>
              <h1 ref={heading} tabIndex={-1}>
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
                    <span className="small-number">01</span>
                    <h2>Start with your medical report</h2>
                  </div>
                  <p className="muted">
                    Upload a PDF or a clear photo. We’ll guide you from there.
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
                      upload(e.dataTransfer.files[0]);
                    }}
                  >
                    <span className="upload-icon">
                      <Icon name="upload" size={30} />
                    </span>
                    <h3>Drag and drop your report here</h3>
                    <p>or choose a file from your device</p>
                    <Button onClick={() => input.current?.click()}>
                      <Icon name="plus" size={18} /> Select a file
                    </Button>
                    <small>
                      PDF, JPG, JPEG or PNG <span>•</span> Up to 20 MB
                    </small>
                  </div>
                  <div className="sample-row">
                    <span>
                      <Icon name="file" size={18} /> Just exploring?
                    </span>
                    <button
                      className="text-button"
                      onClick={() => start(false, "CBC_Blood_Test_Report_Nov2026.pdf")}
                    >
                      Try a sample report <Icon name="arrow" size={16} />
                    </button>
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
                <div className="disclaimer">
                  <Icon name="info" />
                  <p>
                    <strong>Understanding, not diagnosis.</strong> This tool explains report text.
                    It does not diagnose conditions, prescribe medicines, or replace a healthcare
                    professional.
                  </p>
                </div>
              </div>
              <aside className="upload-sidebar">
                <div className="card how-card">
                  <span className="mini-label">A CLEAR PATH FORWARD</span>
                  <h2>How it works</h2>
                  <div className="how-list">
                    {[
                      ["upload", "Upload your report", "Use a PDF or a clear, well-lit photo."],
                      ["file", "Check the extracted text", "Review and correct anything unclear."],
                      [
                        "spark",
                        "Understand your results",
                        "Explore simple explanations, terms, and values.",
                      ],
                      [
                        "chat",
                        "Prepare for your doctor",
                        "Take useful questions to your next visit.",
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
                    <h3>Your report stays with you</h3>
                    <p>
                      In this prototype, files never leave your browser. Nothing is stored or sent
                      to an AI service. All explanations use fictional sample data.
                    </p>
                    <span>
                      <Icon name="lock" size={13} /> Private by design. You’re in control.
                    </span>
                  </div>
                </div>
              </aside>
            </div>
            <div className="demo-note">
              <span>HCI research prototype · Fictional data only</span>
              <button
                onClick={() => {
                  setError("The scan is blurry or the text is too faint to read reliably.");
                  start(true, "Sample_Blurry_Scan.jpg");
                }}
              >
                Explore extraction error & recovery <Icon name="arrow" size={14} />
              </button>
            </div>
          </>
        )}
        {screen === "processing" && (
          <div className="center-page">
            <span className="eyebrow">STEP 1 · DOCUMENT PROCESSING</span>
            <h1 ref={heading} tabIndex={-1}>
              A little clarity is on its way.
            </h1>
            <p>We’re preparing your report text for you to review.</p>
            <div className="card processing-card">
              <span className="large-icon">
                <Icon name="file" size={35} />
              </span>
              <h2>Extracting text from your report</h2>
              <div className="file-tag">
                <Icon />
                {filename}
              </div>
              <div className="progress-label">
                <span>
                  {progress < 40
                    ? "Preparing document"
                    : progress < 80
                      ? "Reading text and checking legibility"
                      : "Preparing your text review"}
                </span>
                <strong>{progress}%</strong>
              </div>
              <progress value={progress} max={100} aria-label="Text extraction progress" />
              <p className="muted">
                You’ll check the extracted text before any explanation is shown.
                <br />
                Simulated processing · No file content is being read.
              </p>
              <button
                className="text-button"
                onClick={() => {
                  setCancelled(true);
                  go("upload");
                }}
              >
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
                <h1 ref={heading} tabIndex={-1}>
                  Let’s check we read it right.
                </h1>
                <p>
                  Compare this sample text with the fictional report. You can edit it before
                  continuing.
                </p>
              </div>
              <button className="text-button" onClick={reset}>
                <Icon name="refresh" size={16} /> Retry upload
              </button>
            </div>
            <div className="review-grid">
              <div className="card text-card">
                <div className="document-bar">
                  <Icon />
                  <strong>{filename}</strong>
                  <span>Sample text</span>
                </div>
                <ReportReview
                  state={reviewState}
                  original={initial}
                  onChange={(next) => {
                    setReviewState(next);
                    setText(confirmedText(next));
                    setConfirmed(false);
                  }}
                />
              </div>
              <aside className="stack">
                <A2UI messages={[uncertaintyMessage]} />
                <div className="card">
                  <h2>Before you continue</h2>
                  <p>
                    Only the text you confirm will be shown as the source. Missing values will never
                    be guessed.
                  </p>
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={confirmed}
                      onChange={(e) => setConfirmed(e.target.checked)}
                    />
                    <span>
                      I have reviewed the extracted text and understand that unclear content remains
                      uncertain.
                    </span>
                  </label>
                  <small className="muted">
                    This prototype uses a fictional CBC report, regardless of the file selected.
                  </small>
                  {pendingAreas > 0 && (
                    <p className="review-gate-note">
                      Review each highlighted area using “Save correction” or “Keep original” before
                      continuing.
                    </p>
                  )}
                  {text !== initial && (
                    <p className="review-gate-note">
                      Your edits are user-provided, not clinically verified. The prototype will not
                      generate new medical interpretations for edited text.
                    </p>
                  )}
                </div>
              </aside>
            </div>
            <div className="action-bar">
              <Button
                secondary
                onClick={() => {
                  setCancelled(true);
                  go("upload");
                }}
              >
                Cancel session
              </Button>
              <Button
                disabled={!confirmed || !text.trim() || pendingAreas > 0}
                onClick={() => go("dashboard")}
              >
                Confirm and continue <Icon name="arrow" size={17} />
              </Button>
            </div>
          </>
        )}
        {screen === "error" && (
          <div className="center-page">
            <span className="eyebrow">EXTRACTION & RECOVERY</span>
            <h1 ref={heading} tabIndex={-1}>
              Let’s try a clearer report.
            </h1>
            <p>We couldn’t read this document reliably. No explanation has been generated.</p>
            <div className="card error-card">
              <span className="large-icon amber">
                <Icon name="info" size={32} />
              </span>
              <h2>We couldn’t extract enough clear text</h2>
              <div className="file-tag">
                <Icon />
                {filename}
              </div>
              <div className="notice">
                <Icon name="info" />
                <div>
                  <h3>What happened</h3>
                  <p>{error}</p>
                </div>
              </div>
              <h3>Here’s what you can try</h3>
              <ul>
                <li>Use a sharper, well-lit photo with the whole page visible.</li>
                <li>Choose the original PDF if you have one.</li>
                <li>Use PDF, JPG, JPEG, or PNG, up to 20 MB.</li>
              </ul>
              <div className="button-row">
                <Button onClick={reset}>Upload another file</Button>
                <Button
                  secondary
                  onClick={() => (/\.(pdf|jpe?g|png)$/i.test(filename) ? start(false) : reset())}
                >
                  <Icon name="refresh" size={17} /> Retry extraction
                </Button>
              </div>
              <small className="muted">Demo retry simulates successful extraction.</small>
              <button
                className="text-button"
                onClick={() => {
                  setCancelled(true);
                  go("upload");
                }}
              >
                Cancel session
              </button>
            </div>
          </div>
        )}
        {(screen === "dashboard" || screen === "detail") && (
          <>
            <div className="title-row">
              <div>
                <span className="eyebrow">STEP 3 · UNDERSTAND YOUR REPORT</span>
                <h1 ref={heading} tabIndex={-1}>
                  {screen === "dashboard" ? "A clearer picture of your report." : sections[section]}
                </h1>
                <p className="report-subtitle">
                  <Icon name="file" size={16} />
                  {filename}
                  <span className="sample-badge">Fictional sample</span>
                </p>
              </div>
              <Button secondary onClick={reset}>
                <Icon name="plus" size={16} /> New report
              </Button>
            </div>
            <div className="legend">
              <span>
                <i className="original-dot" /> Original report content
              </span>
              <span>
                <i className="ai-dot" /> AI-generated explanation (simulated)
              </span>
              <span className="catalogue-label">
                <Icon name="spark" size={14} /> A2UI · Predefined component catalogue
              </span>
            </div>
            {screen === "dashboard" ? (
              <div className="dashboard-grid">
                <div className="stack">
                  <A2UI messages={[summary]} />
                  <div className="card">
                    <div className="card-title">
                      <Icon name="heart" />
                      <h2>Important findings</h2>
                      <span className="muted small">FindingCard</span>
                    </div>
                    {[0, 1].map((i) => (
                      <div key={i}>
                        <A2UI
                          messages={[
                            {
                              type: "FindingCard",
                              title:
                                i === 0
                                  ? "Hemoglobin & red cells"
                                  : "White blood cells & platelets",
                              source: i === 0 ? getLine("Hemoglobin") : getLine("WBC"),
                              text:
                                text === initial
                                  ? i === 0
                                    ? "Hemoglobin is below the range printed on the report. This protein helps red blood cells carry oxygen."
                                    : "These counts are within the reference ranges listed in this sample report."
                                  : "The source text was edited. A clinician can help explain the confirmed result.",
                            },
                          ]}
                        />
                        <button
                          className="text-button finding-link"
                          onClick={() => {
                            setSection(i);
                            go("detail");
                          }}
                        >
                          Understand this finding <Icon name="arrow" size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="card">
                    <div className="card-title">
                      <Icon name="file" />
                      <h2>Values & reference ranges</h2>
                    </div>
                    <p className="muted small">
                      Ranges come from the report, not a personalised health assessment.
                    </p>
                    <div className="value-head">
                      <span>TEST</span>
                      <span>CONFIRMED SOURCE VALUE & RANGE</span>
                    </div>
                    <A2UI
                      messages={["Hemoglobin", "WBC", "Platelet", "RBC", "MCV"].map((key) => ({
                        type: "NumericalValueCard" as const,
                        title: key,
                        source: getLine(key).split(":").slice(1).join(":"),
                        text:
                          key === "MCV" && uncertainty
                            ? "? Unclear"
                            : text === initial
                              ? key === "Hemoglobin"
                                ? "↓ Below listed range"
                                : "Within listed range"
                              : "Edited · verify",
                      }))}
                    />
                  </div>
                </div>
                <aside className="stack">
                  <div className="card">
                    <div className="card-title">
                      <Icon name="book" />
                      <h2>Medical terms, simplified</h2>
                    </div>
                    <A2UI
                      messages={[
                        {
                          type: "TerminologyCard",
                          title: "Hb · Hemoglobin",
                          text: "A protein in red blood cells that carries oxygen around your body.",
                        },
                        {
                          type: "TerminologyCard",
                          title: "WBC · White blood cells",
                          text: "Cells that are part of your immune system.",
                        },
                        {
                          type: "TerminologyCard",
                          title: "MCV · Mean cell volume",
                          text: "The average size of your red blood cells.",
                        },
                        {
                          type: "TerminologyCard",
                          title: "Microcytic",
                          text: "A term describing red blood cells that appear smaller than typical.",
                        },
                      ]}
                    />
                  </div>
                  <A2UI
                    messages={[
                      {
                        type: "InformationCard",
                        title: "The report’s conclusion",
                        source: getLine("Comment"),
                        text:
                          text === initial
                            ? "The report describes slightly smaller red blood cells. It does not explain the cause. Discuss this observation with your healthcare professional."
                            : "The report was edited. Please discuss this confirmed comment with your healthcare professional.",
                      },
                      uncertaintyMessage,
                    ]}
                  />
                  <div className="question-cta">
                    <Icon name="chat" size={25} />
                    <h2>Still have questions?</h2>
                    <p>Turn what’s unclear into a useful conversation with your doctor.</p>
                    <button className="text-button" onClick={() => go("questions")}>
                      Prepare doctor questions <Icon name="arrow" size={16} />
                    </button>
                  </div>
                </aside>
              </div>
            ) : (
              <>
                <div className="section-nav">
                  <button className="text-button" onClick={() => go("dashboard")}>
                    <Icon name="back" size={16} /> Back to summary
                  </button>
                  <div>
                    <label htmlFor="section-select">Section </label>
                    <select
                      id="section-select"
                      value={section}
                      onChange={(e) => setSection(+e.target.value)}
                    >
                      {sections.map((s, i) => (
                        <option value={i} key={s}>
                          {i + 1} of 4 · {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="detail-grid">
                  <div className="card original-panel">
                    <span className="source-label">ORIGINAL REPORT CONTENT</span>
                    <h2>Your confirmed source text</h2>
                    <pre>{text}</pre>
                    <div className="editor-tip">
                      <Icon name="shield" size={18} /> This is the exact text you confirmed in the
                      review step.
                    </div>
                  </div>
                  <div className="stack">
                    <A2UI
                      messages={[
                        {
                          type: "SummaryCard",
                          title: "What this section means",
                          text:
                            text !== initial
                              ? "The source text was edited. This demonstration does not generate new medical interpretations. Compare your confirmed text on the left with a healthcare professional."
                              : section === 0
                                ? "Hemoglobin is the oxygen-carrying protein in red blood cells. The reported 10.8 g/dL is below the range printed on this lab sheet (12.0–15.5 g/dL). This comparison alone is not a diagnosis."
                                : section === 1
                                  ? "White blood cells help your body respond to infections. The sample count of 7,400 /uL is within this report’s listed range of 4,000–11,000 /uL."
                                  : section === 2
                                    ? "Platelets help blood clot. The sample platelet count of 245,000 /uL is within this report’s printed range of 150,000–450,000 /uL."
                                    : "“Mild microcytic picture” describes red blood cells that appear slightly smaller than typical. The report does not state the cause.",
                        },
                        {
                          type: "InformationCard",
                          title: "Relevant value & range",
                          source: getLine(["Hemoglobin", "WBC", "Platelet", "Comment"][section]),
                          text: "A reference range is a comparison interval printed by the laboratory. Your healthcare professional considers it alongside your history and other information.",
                        },
                        {
                          type: "TerminologyCard",
                          title: section === 0 ? "g/dL · Grams per decilitre" : "Reference range",
                          text:
                            section === 0
                              ? "A unit describing how much of a substance is in a volume of blood."
                              : "The interval supplied by the laboratory for comparison. Being inside or outside it does not by itself establish a diagnosis.",
                        },
                        uncertaintyMessage,
                      ]}
                    />
                    <details className="card clarification">
                      <summary>Need a little more clarity?</summary>
                      <p>
                        A single result does not tell the whole story. Your doctor can consider
                        symptoms, history, and other tests. You can add this topic to your question
                        list.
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
                        setQuestions((q) => [
                          ...q,
                          {
                            text: `Can you help me understand the ${sections[section].toLowerCase()} section?`,
                            selected: true,
                          },
                        ]);
                        setToast("Section added to your doctor questions.");
                      }}
                    >
                      Add to doctor questions
                    </Button>
                    <Button
                      onClick={() => (section < 3 ? setSection(section + 1) : go("questions"))}
                    >
                      {section < 3 ? "Next section" : "Suggested questions"}{" "}
                      <Icon name="arrow" size={16} />
                    </Button>
                  </div>
                </div>
              </>
            )}
            {screen === "dashboard" && (
              <div className="action-bar">
                <button className="text-button" onClick={() => go("review")}>
                  <Icon name="back" size={16} /> Back to extracted text
                </button>
                <Button onClick={() => go("questions")}>
                  Prepare doctor questions <Icon name="arrow" size={16} />
                </Button>
              </div>
            )}
          </>
        )}
        {screen === "questions" && (
          <>
            <div className="title-row">
              <div>
                <span className="eyebrow">STEP 4 · YOUR NEXT CONVERSATION</span>
                <h1 ref={heading} tabIndex={-1}>
                  Good questions bring more clarity.
                </h1>
                <p>Choose the questions you’d like to discuss with your healthcare professional.</p>
              </div>
              <button className="text-button" onClick={() => go("dashboard")}>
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
                    <li>Values outside the report’s listed ranges</li>
                    <li>
                      {uncertainty
                        ? "An unclear MCV value in the scan"
                        : "Verification of confirmed values"}
                    </li>
                    <li>The meaning of the report’s comments</li>
                    <li>How results relate to your medical history</li>
                  </ul>
                </div>
                <A2UI
                  messages={[
                    {
                      type: "UncertaintyNotice",
                      title: "A starting point, not medical advice",
                      text: "These are conversation prompts. Only your healthcare professional can explain what the findings mean for your health.",
                    },
                  ]}
                />
              </aside>
              <div className="card question-list">
                <div className="card-title">
                  <h2>Your question list</h2>
                  <span className="pill">{selectedCount} selected</span>
                </div>
                <p className="muted">Review, select, or add a question of your own.</p>
                {questions.map((q, i) => (
                  <label className={`question ${q.selected ? "selected" : ""}`} key={i}>
                    <input
                      type="checkbox"
                      checked={q.selected}
                      onChange={() =>
                        setQuestions((qs) =>
                          qs.map((v, j) => (j === i ? { ...v, selected: !v.selected } : v)),
                        )
                      }
                    />
                    <span>{q.text}</span>
                  </label>
                ))}
                {adding ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (own.trim()) {
                        setQuestions((q) => [...q, { text: own.trim(), selected: true }]);
                        setOwn("");
                        setAdding(false);
                        setToast("Your question was added.");
                      }
                    }}
                  >
                    <label htmlFor="own-question">Your question</label>
                    <textarea
                      id="own-question"
                      autoFocus
                      value={own}
                      onChange={(e) => setOwn(e.target.value)}
                      placeholder="What would you like to ask?"
                      required
                    />
                    <button className="btn" type="submit">
                      Add question
                    </button>
                    <button className="text-button" type="button" onClick={() => setAdding(false)}>
                      Cancel
                    </button>
                  </form>
                ) : (
                  <button className="text-button add-question" onClick={() => setAdding(true)}>
                    <Icon name="plus" size={17} /> Add your own question
                  </button>
                )}
                <div className="question-tools">
                  <button
                    disabled={!selectedCount}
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
                  <button className="text-button" onClick={() => window.print()}>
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
            <h1 ref={heading} tabIndex={-1}>
              {cancelled
                ? "You’re always in control."
                : "A little more clarity.\nA more prepared you."}
            </h1>
            <p>
              {cancelled
                ? "Processing has stopped. No report has been sent or saved."
                : "You’ve reviewed your report and prepared questions for your next conversation with a healthcare professional."}
            </p>
            <div className="card completion-card">
              <Icon name="file" size={27} />
              <h3>{filename}</h3>
              <p>
                {cancelled
                  ? "Session ended"
                  : `Report reviewed · ${selectedCount} questions selected`}
              </p>
            </div>
            <A2UI
              messages={[
                {
                  type: "InformationCard",
                  title: "Understanding is a starting point",
                  text: "This tool helps explain report text in simple English. It does not diagnose conditions, prescribe treatment, or replace a qualified healthcare professional.",
                },
              ]}
            />
            <div className="button-row">
              {!cancelled && (
                <Button secondary onClick={() => go("dashboard")}>
                  Return to report summary
                </Button>
              )}
              <Button onClick={reset}>
                Start another report <Icon name="arrow" size={17} />
              </Button>
            </div>
            <small className="muted">
              Session data is temporary and clears when you refresh or start over.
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
          Health Report Interpreter <span className="footer-dot">·</span> HCI Prototype
        </span>
      </footer>
      {toast && (
        <div role="status" className="toast">
          <Icon name="check" size={18} />
          {toast}
        </div>
      )}
    </div>
  );
}
