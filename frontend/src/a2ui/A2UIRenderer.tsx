import { A2UI_COMPONENT_CATALOGUE, Icon } from "./catalogue";
import { validateA2UIMessages, type A2UIMessage } from "./types";

interface A2UIRendererProps {
  messages: unknown;
  aiLabel?: string;
  onOpenSection?: (sectionId: string) => void;
  groupRelatedCards?: boolean;
}

type RenderGroup =
  | { kind: "single"; message: A2UIMessage; index: number }
  | { kind: "findings"; messages: A2UIMessage[]; index: number }
  | { kind: "values"; messages: A2UIMessage[]; index: number }
  | { kind: "terms"; messages: A2UIMessage[]; index: number };

function groupMessages(messages: A2UIMessage[], enabled: boolean): RenderGroup[] {
  if (!enabled) {
    return messages.map((message, index) => ({ kind: "single", message, index }));
  }

  const groups: RenderGroup[] = [];
  for (let i = 0; i < messages.length; i++) {
    const msg = messages[i];
    const last = groups[groups.length - 1];

    if (msg.type === "FindingCard") {
      if (last && last.kind === "findings") {
        last.messages.push(msg);
      } else {
        groups.push({ kind: "findings", messages: [msg], index: i });
      }
    } else if (msg.type === "NumericalValueCard") {
      if (last && last.kind === "values") {
        last.messages.push(msg);
      } else {
        groups.push({ kind: "values", messages: [msg], index: i });
      }
    } else if (msg.type === "TerminologyCard") {
      if (last && last.kind === "terms") {
        last.messages.push(msg);
      } else {
        groups.push({ kind: "terms", messages: [msg], index: i });
      }
    } else {
      groups.push({ kind: "single", message: msg, index: i });
    }
  }
  return groups;
}

/**
 * Trusted A2UI Renderer:
 * Validates every incoming message against the allowlist, rejects unsupported
 * component identifiers or unsafe payloads, and maps approved messages to the
 * predefined React component catalogue without rendering arbitrary HTML/JS.
 */
export function A2UIRenderer({
  messages,
  aiLabel = "AI EXPLANATION",
  onOpenSection,
  groupRelatedCards = true,
}: A2UIRendererProps) {
  const { validMessages, rejectedCount } = validateA2UIMessages(messages);

  if (validMessages.length === 0 && rejectedCount > 0) {
    const Fallback = A2UI_COMPONENT_CATALOGUE.UncertaintyNotice;
    return (
      <div data-a2ui-component="UncertaintyNotice" data-a2ui-fallback="true">
        <Fallback
          message={{
            type: "UncertaintyNotice",
            title: "Structured explanation unavailable",
            text: "Some AI interface blocks could not be verified against the trusted component catalogue, so they were omitted safely. Please review your confirmed report text with a healthcare professional.",
          }}
        />
      </div>
    );
  }

  const groups = groupMessages(validMessages, groupRelatedCards);

  return (
    <div className="stack" data-a2ui-renderer="true">
      {groups.map((group) => {
        if (group.kind === "findings") {
          const Finding = A2UI_COMPONENT_CATALOGUE.FindingCard;
          return (
            <section className="card" key={`findings-${group.index}`} aria-label="Important findings">
              <div className="card-title">
                <Icon name="heart" />
                <h2>Important findings</h2>
                <span className="muted small">FindingCard</span>
              </div>
              {group.messages.map((m, idx) => (
                <div key={m.id || `finding-${group.index}-${idx}`} data-a2ui-component={m.type}>
                  <Finding message={m} aiLabel={aiLabel} onOpenSection={onOpenSection} />
                </div>
              ))}
            </section>
          );
        }

        if (group.kind === "values") {
          const NumCard = A2UI_COMPONENT_CATALOGUE.NumericalValueCard;
          return (
            <section
              className="card"
              key={`values-${group.index}`}
              aria-label="Values and reference ranges"
            >
              <div className="card-title">
                <Icon name="file" />
                <h2>Values &amp; reference ranges</h2>
                <span className="muted small">NumericalValueCard</span>
              </div>
              <p className="muted small">
                Ranges come only from the confirmed report text, not a personalised health assessment.
              </p>
              <div role="table" aria-label="Reported numerical values and reference ranges">
                <div className="value-head" role="row">
                  <span role="columnheader">TEST</span>
                  <span role="columnheader">CONFIRMED SOURCE VALUE &amp; RANGE</span>
                  <span role="columnheader">NOTE</span>
                </div>
                {group.messages.map((m, idx) => (
                  <div key={m.id || `value-${group.index}-${idx}`} data-a2ui-component={m.type}>
                    <NumCard message={m} aiLabel={aiLabel} />
                  </div>
                ))}
              </div>
            </section>
          );
        }

        if (group.kind === "terms") {
          const TermCard = A2UI_COMPONENT_CATALOGUE.TerminologyCard;
          return (
            <section
              className="card"
              key={`terms-${group.index}`}
              aria-label="Medical terms, simplified"
            >
              <div className="card-title">
                <Icon name="book" />
                <h2>Medical terms, simplified</h2>
                <span className="muted small">TerminologyCard</span>
              </div>
              {group.messages.map((m, idx) => (
                <div key={m.id || `term-${group.index}-${idx}`} data-a2ui-component={m.type}>
                  <TermCard message={m} aiLabel={aiLabel} />
                </div>
              ))}
            </section>
          );
        }

        const msg = group.message;
        const Component = A2UI_COMPONENT_CATALOGUE[msg.type];
        if (!Component) return null;

        return (
          <div key={msg.id || `single-${group.index}`} data-a2ui-component={msg.type}>
            <Component message={msg} aiLabel={aiLabel} onOpenSection={onOpenSection} />
          </div>
        );
      })}

      {rejectedCount > 0 && (
        <div data-a2ui-component="UncertaintyNotice" data-a2ui-partial-fallback="true">
          <A2UI_COMPONENT_CATALOGUE.UncertaintyNotice
            message={{
              type: "UncertaintyNotice",
              title: "Some unsupported items were omitted",
              text: `${rejectedCount} unapproved interface component(s) were blocked by the A2UI validator for safety.`,
            }}
          />
        </div>
      )}
    </div>
  );
}
