import { Fragment, useRef, useState } from "react";
import type { UncertainSpan } from "@/types/workflow";

export type ReviewChange = { original: string; replacement: string };
export type ReviewState = { source: string; changes: Record<number, ReviewChange> };

const UNCERTAIN_MARKER_PATTERN =
  /\[(?:unclear|illegible|uncertain|ocr\s+uncertainty)\]|\b\d[\d,]*(?:\.\d+)?\?[\d,]*(?:\.\d+)?\b/gi;

export function findUncertainties(text: string, ocrSpans: UncertainSpan[] = []) {
  const spans = new Map<string, UncertainSpan>();
  for (const span of ocrSpans) {
    if (
      Number.isInteger(span.start) &&
      Number.isInteger(span.end) &&
      span.start >= 0 &&
      span.end > span.start &&
      text.slice(span.start, span.end) === span.text
    ) {
      spans.set(`${span.start}:${span.end}`, span);
    }
  }
  for (const match of text.matchAll(UNCERTAIN_MARKER_PATTERN)) {
    const start = match.index;
    if (start === undefined) continue;
    const end = start + match[0].length;
    if (!Array.from(spans.values()).some((span) => span.start < end && span.end > start)) {
      spans.set(`${start}:${end}`, {
        start,
        end,
        text: match[0],
        source: "marker",
      });
    }
  }
  return Array.from(spans.values()).sort((a, b) => a.start - b.start);
}

export function confirmedText(state: ReviewState) {
  return Object.entries(state.changes)
    .sort(([a], [b]) => Number(b) - Number(a))
    .reduce(
      (text, [start, change]) =>
        text.slice(0, Number(start)) +
        change.replacement +
        text.slice(Number(start) + change.original.length),
      state.source,
    );
}

export function pendingUncertaintyCount(state: ReviewState, spans: UncertainSpan[] = []) {
  return findUncertainties(state.source, spans).filter(
    (area) => !state.changes[area.start],
  ).length;
}

export default function ReportReview({
  state,
  original,
  ocrUncertainSpans = [],
  onChange,
}: {
  state: ReviewState;
  original: string;
  ocrUncertainSpans?: UncertainSpan[];
  onChange: (next: ReviewState) => void;
}) {
  const areas = findUncertainties(state.source, ocrUncertainSpans);
  const pending = areas.filter((area) => !state.changes[area.start]);
  const [active, setActive] = useState(0);
  const [editing, setEditing] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const [fullDraft, setFullDraft] = useState(confirmedText(state));
  const [status, setStatus] = useState("");
  const markers = useRef<Record<number, HTMLButtonElement | null>>({});
  const area = editing === null ? null : areas.find((item) => item.start === editing);

  function navigate(direction: number) {
    if (areas.length === 0) return;
    const next = (active + direction + areas.length) % areas.length;
    setActive(next);
    const element = markers.current[areas[next].start];
    element?.scrollIntoView?.({ block: "center", behavior: "auto" });
    element?.focus({ preventScroll: true });
    setStatus(`Area ${next + 1} of ${areas.length}: ${areas[next].text}`);
  }

  function save(keep: boolean) {
    if (!area || (!keep && !draft.trim())) return;
    onChange({
      ...state,
      changes: {
        ...state.changes,
        [area.start]: {
          original: area.text,
          replacement: keep ? area.text : draft,
        },
      },
    });
    setStatus(
      keep
        ? "Original kept. Reviewed, but still uncertain — no missing value was inferred."
        : "Correction saved as user-provided text, not a medically verified result.",
    );
    setEditing(null);
    markers.current[area.start]?.focus();
  }

  let cursor = 0;
  const document = areas.map((item, index) => {
    const prefix = state.source.slice(cursor, item.start);
    cursor = item.start + item.text.length;
    const change = state.changes[item.start];
    const corrected =
      change &&
      change.replacement !== item.text &&
      findUncertainties(change.replacement).length === 0;
    return (
      <Fragment key={`${item.start}:${item.end}`}>
        {prefix}
        <button
          type="button"
          ref={(element) => {
            markers.current[item.start] = element;
          }}
          className={`uncertainty-marker ${corrected ? "corrected" : ""} ${active === index ? "current-marker" : ""}`}
          aria-label={`Uncertain text ${index + 1}: ${change?.replacement ?? item.text}. ${corrected ? "User corrected" : change ? "Reviewed, still uncertain" : "Needs review"}. Open correction.`}
          onClick={() => {
            setActive(index);
            setEditing(item.start);
            setDraft(change?.replacement ?? item.text);
          }}
        >
          <span aria-hidden="true">{corrected ? "✓" : "!"}</span>{" "}
          {change?.replacement ?? item.text}
          {change && (
            <span className="marker-tag">
              {corrected ? "User corrected" : "Reviewed · uncertain"}
            </span>
          )}
        </button>
      </Fragment>
    );
  });

  return (
    <>
      <section
        className={`ambiguity-summary ${pending.length ? "" : "reviewed-summary"}`}
        aria-label="Extraction review summary"
      >
        <h2>
          {areas.length === 0
            ? "No uncertain words identified"
            : pending.length
              ? `Review required — ${areas.length} uncertain ${areas.length === 1 ? "area" : "areas"} detected`
              : "All detected areas reviewed"}
        </h2>
        <p>
          {areas.length === 0
            ? "No explicit uncertain markers or low-confidence OCR words were reported. Review all extracted text against your original document."
            : `Highlighted text is based on explicit uncertainty markers or OCR confidence below the review threshold. ${pending.length} area${pending.length === 1 ? " needs" : "s need"} review.`}
          {" "}Compare each area with your original report; never guess a missing value.
        </p>
        <div className="marker-legend">
          <span>
            <b className="legend-uncertain">! Wavy underline</b> Uncertain
          </span>
          <span>
            <b className="legend-corrected">✓ User corrected</b> Not clinically verified
          </span>
        </div>
        {areas.length > 0 && (
          <nav className="ambiguity-nav" aria-label="Uncertain areas">
            <button type="button" className="btn secondary" onClick={() => navigate(-1)}>
              Previous uncertain area
            </button>
            <span aria-live="polite">
              {Math.min(active + 1, areas.length)} of {areas.length}
            </span>
            <button type="button" className="btn secondary" onClick={() => navigate(1)}>
              Next uncertain area
            </button>
          </nav>
        )}
      </section>
      <div className="editor-label">
        EXTRACTED REPORT TEXT <span>Original source + labelled corrections</span>
      </div>
      {state.source !== original && (
        <p className="review-status">
          <strong>User-edited document.</strong> General report edits have been applied. This text
          is not the original extraction or clinically verified. Compare with the unchanged initial
          extraction below.
        </p>
      )}
      <div className="review-document" aria-label="Extracted report with uncertainty annotations">
        {document}
        {state.source.slice(cursor)}
      </div>
      {area && (
        <section className="correction-panel" aria-label="Correct uncertain text">
          <h3>Review this uncertain area</h3>
          <p>
            Original extraction: <strong>{area.text}</strong>
            {area.confidence !== undefined && area.confidence !== null && (
              <> · OCR confidence: {area.confidence}%</>
            )}
          </p>
          <label htmlFor="correction-input">
            Corrected text — check against your original report
          </label>
          <input
            id="correction-input"
            autoFocus
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") setEditing(null);
            }}
          />
          <div className="button-row">
            <button
              type="button"
              className="btn"
              disabled={!draft.trim()}
              onClick={() => save(false)}
            >
              Save correction
            </button>
            <button type="button" className="btn secondary" onClick={() => save(true)}>
              Keep original
            </button>
          </div>
          <p>
            Keeping the original marks it reviewed, not resolved. It will remain labelled uncertain.
          </p>
        </section>
      )}
      <p className="review-status" role="status">
        {status || "Select a highlighted area to review or correct it."}
      </p>
      <details
        className="full-text-editor"
        onToggle={(event) => {
          if (event.currentTarget.open) setFullDraft(confirmedText(state));
        }}
      >
        <summary>Edit other report text</summary>
        <p>
          Use this for other misread words. Saving updates the review document and checks for
          uncertainty again. The initial extraction is preserved below.
        </p>
        <label htmlFor="report-text">Full report text</label>
        <textarea
          id="report-text"
          value={fullDraft}
          onChange={(event) => setFullDraft(event.target.value)}
          spellCheck={false}
        />
        <button
          type="button"
          className="btn secondary"
          disabled={!fullDraft.trim()}
          onClick={() => {
            onChange({ source: fullDraft, changes: {} });
            setActive(0);
            setEditing(null);
            setStatus(
              "Your report edits were saved. Any remaining uncertainty markers need review again.",
            );
          }}
        >
          Save report edits
        </button>
      </details>
      <details className="full-text-editor">
        <summary>View initial extraction (unchanged)</summary>
        <pre>{original}</pre>
      </details>
    </>
  );
}
