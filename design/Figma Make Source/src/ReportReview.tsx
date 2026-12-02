import { Fragment, useRef, useState } from "react";

export type ReviewChange = { original: string; replacement: string };
export type ReviewState = { source: string; changes: Record<number, ReviewChange> };

export function findUncertainties(text: string) {
  return Array.from(
    text.matchAll(/\[(?:unclear|illegible|uncertain|ocr[^\]]*)\]|\S*\?\S*|\bOCR uncertainty\b/gi),
  ).map((match) => ({ start: match.index!, value: match[0] }));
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

export default function ReportReview({
  state,
  original,
  onChange,
}: {
  state: ReviewState;
  original: string;
  onChange: (next: ReviewState) => void;
}) {
  const areas = findUncertainties(state.source);
  const pending = areas.filter((area) => !state.changes[area.start]);
  const [active, setActive] = useState(0);
  const [editing, setEditing] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const [fullDraft, setFullDraft] = useState(confirmedText(state));
  const [status, setStatus] = useState("");
  const markers = useRef<Record<number, HTMLButtonElement | null>>({});
  const area = editing === null ? null : areas.find((item) => item.start === editing);

  function navigate(direction: number) {
    const next = (active + direction + areas.length) % areas.length;
    setActive(next);
    const element = markers.current[areas[next].start];
    element?.scrollIntoView({ block: "center", behavior: "auto" });
    element?.focus({ preventScroll: true });
    setStatus(`Area ${next + 1} of ${areas.length}: ${areas[next].value}`);
  }
  function save(keep: boolean) {
    if (!area || (!keep && !draft.trim())) return;
    onChange({
      ...state,
      changes: {
        ...state.changes,
        [area.start]: {
          original: area.value,
          replacement: keep ? area.value : draft,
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
    cursor = item.start + item.value.length;
    const change = state.changes[item.start];
    const corrected =
      change &&
      change.replacement !== item.value &&
      findUncertainties(change.replacement).length === 0;
    return (
      <Fragment key={item.start}>
        {prefix}
        <button
          type="button"
          ref={(element) => {
            markers.current[item.start] = element;
          }}
          className={`uncertainty-marker ${corrected ? "corrected" : ""} ${active === index ? "current-marker" : ""}`}
          aria-label={`Area ${index + 1}: ${change?.replacement ?? item.value}. ${corrected ? "User corrected" : change ? "Reviewed, still uncertain" : "Uncertain text"}. Open correction.`}
          onClick={() => {
            setActive(index);
            setEditing(item.start);
            setDraft(change?.replacement ?? item.value);
          }}
        >
          <span aria-hidden="true">{corrected ? "✓" : "!"}</span>{" "}
          {change?.replacement ?? item.value}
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
          {pending.length
            ? `Review required — ${pending.length} uncertain ${pending.length === 1 ? "area" : "areas"} detected`
            : "All detected areas reviewed"}
        </h2>
        <p>
          Highlighted text may have been extracted incorrectly. Compare each area with your original
          report; never guess a missing value.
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
        EXTRACTED REPORT TEXT <span>Source + labelled corrections</span>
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
            Original extraction: <strong>{area.value}</strong>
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
              if (event.key === "Escape") save(true);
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
