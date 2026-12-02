import type { A2UIComponentType, A2UIMessage } from "./types";

export function Icon({ name = "file", size = 20 }: { name?: string; size?: number }) {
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
    alert: "M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z M12 9v4 M12 17h.01",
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

export interface A2UIComponentProps {
  message: A2UIMessage;
  aiLabel?: string;
  onOpenSection?: (sectionId: string) => void;
}

export function SummaryCard({ message, aiLabel = "AI EXPLANATION" }: A2UIComponentProps) {
  return (
    <article className="card summary" aria-label={message.title}>
      <div className="card-title">
        <span className="icon-box">
          <Icon name="spark" />
        </span>
        <h2>{message.title}</h2>
        <span className="ai-label">{aiLabel}</span>
      </div>
      <p>{message.text}</p>
      <div className="summary-foot">
        <Icon name="shield" size={15} /> Based only on your confirmed report text
      </div>
    </article>
  );
}

export function FindingCard({ message, onOpenSection }: A2UIComponentProps) {
  const iconName = message.tone === "caution" ? "alert" : "info";
  return (
    <article className="finding-wrapper">
      <div className="finding">
        <div className={`finding-icon ${message.tone === "caution" ? "caution" : ""}`}>
          <Icon name={iconName} size={18} />
        </div>
        <div>
          <div className="finding-head">
            <h3>{message.title}</h3>
            {message.status && (
              <span className={`status-badge ${message.tone || "info"}`}>
                <Icon name={iconName} size={12} />
                {message.status}
              </span>
            )}
          </div>
          {message.source && (
            <>
              <small className="source-label">ORIGINAL REPORT</small>
              <p className="source-inline">{message.source}</p>
            </>
          )}
          <p>{message.text}</p>
        </div>
      </div>
      {message.sectionId && onOpenSection && (
        <button
          type="button"
          className="text-button finding-link"
          onClick={() => onOpenSection(message.sectionId!)}
        >
          Understand this finding <Icon name="arrow" size={15} />
        </button>
      )}
    </article>
  );
}

export function TerminologyCard({ message }: A2UIComponentProps) {
  return (
    <details className="term">
      <summary>
        <span>{message.title}</span>
        <Icon name="down" size={15} />
      </summary>
      <p>{message.text}</p>
    </details>
  );
}

export function NumericalValueCard({ message }: A2UIComponentProps) {
  const sourceDisplay =
    message.source ||
    [message.value, message.unit, message.referenceRange ? `(Ref: ${message.referenceRange})` : ""]
      .filter(Boolean)
      .join(" ") ||
    "Not available in confirmed text";

  const statusIcon =
    message.tone === "caution" ? "alert" : message.tone === "highlight" ? "check" : "info";

  return (
    <div className="value-row" role="row">
      <strong role="cell">{message.title}</strong>
      <span role="cell" className="value-source">
        {sourceDisplay}
      </span>
      <span role="cell" className={`value-status ${message.tone || "neutral"}`}>
        <Icon name={statusIcon} size={12} />
        <span>{message.status || message.text}</span>
      </span>
    </div>
  );
}

export function InformationCard({ message }: A2UIComponentProps) {
  return (
    <article className="card" aria-label={message.title}>
      <div className="card-title">
        <Icon name="book" />
        <h2>{message.title}</h2>
        <span className="ai-label">AI EXPLANATION</span>
      </div>
      {message.source && (
        <blockquote>
          <small>ORIGINAL REPORT</small>
          {message.source}
        </blockquote>
      )}
      <p>
        <span className="explain-label">Plain English</span>
        {message.text}
      </p>
    </article>
  );
}

export function UncertaintyNotice({ message }: A2UIComponentProps) {
  return (
    <aside className="notice" role="note" aria-label={message.title}>
      <Icon name="alert" />
      <div>
        <h3>{message.title}</h3>
        <p>{message.text}</p>
        {message.source && <p className="source-inline">{message.source}</p>}
      </div>
    </aside>
  );
}

export const A2UI_COMPONENT_CATALOGUE: Record<
  A2UIComponentType,
  React.ComponentType<A2UIComponentProps>
> = {
  SummaryCard,
  FindingCard,
  TerminologyCard,
  NumericalValueCard,
  InformationCard,
  UncertaintyNotice,
};
