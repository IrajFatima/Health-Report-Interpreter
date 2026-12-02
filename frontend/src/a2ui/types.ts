export const A2UI_ALLOWLIST = [
  "SummaryCard",
  "FindingCard",
  "TerminologyCard",
  "NumericalValueCard",
  "InformationCard",
  "UncertaintyNotice",
] as const;

export type A2UIComponentType = (typeof A2UI_ALLOWLIST)[number];

export type A2UITone = "neutral" | "info" | "caution" | "highlight";

export interface A2UIMessage {
  type: A2UIComponentType;
  id?: string;
  title: string;
  text: string;
  source?: string;
  status?: string;
  tone?: A2UITone;
  unit?: string;
  value?: string;
  referenceRange?: string;
  sectionId?: string;
}

export interface A2UISection {
  id: string;
  title: string;
  sourceExcerpt: string;
  messages: A2UIMessage[];
  clarificationPrompt?: string;
}

export interface A2UIInterpretationResponse {
  reportCategory: string;
  isMock: boolean;
  providerLabel: string;
  disclaimer: string;
  dashboardLayout: {
    primary: A2UIMessage[];
    secondary: A2UIMessage[];
  };
  sections: A2UISection[];
  unresolvedTopics: string[];
  suggestedQuestions: string[];
  rejectedComponentsCount?: number;
}

export interface ValidationOutcome {
  validMessages: A2UIMessage[];
  rejectedCount: number;
  rejectedTypes: string[];
}

const ALLOWLIST_SET = new Set<string>(A2UI_ALLOWLIST);
const TONE_SET = new Set<string>(["neutral", "info", "caution", "highlight"]);
const DANGEROUS_PATTERN = /<\s*script\b|javascript:|on\w+\s*=/i;

function isSafeString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0 && !DANGEROUS_PATTERN.test(value);
}

function isSafeOptionalString(value: unknown): value is string | undefined {
  if (value === undefined || value === null || value === "") return true;
  return typeof value === "string" && !DANGEROUS_PATTERN.test(value);
}

/**
 * Validates incoming A2UI payloads against the strict allowlist and prop schema.
 * Rejects unsupported component types and potentially unsafe strings without throwing.
 */
export function validateA2UIMessages(raw: unknown): ValidationOutcome {
  if (!Array.isArray(raw)) {
    return { validMessages: [], rejectedCount: 1, rejectedTypes: ["non-array-payload"] };
  }

  const validMessages: A2UIMessage[] = [];
  const rejectedTypes: string[] = [];

  for (const item of raw) {
    if (!item || typeof item !== "object") {
      rejectedTypes.push("invalid-entry");
      continue;
    }

    const candidate = item as Record<string, unknown>;
    const rawType = typeof candidate.type === "string" ? candidate.type : "unknown";

    if (!ALLOWLIST_SET.has(rawType)) {
      rejectedTypes.push(rawType);
      continue;
    }

    if (!isSafeString(candidate.title) || !isSafeString(candidate.text)) {
      rejectedTypes.push(`${rawType}:invalid-props`);
      continue;
    }

    if (
      !isSafeOptionalString(candidate.id) ||
      !isSafeOptionalString(candidate.source) ||
      !isSafeOptionalString(candidate.status) ||
      !isSafeOptionalString(candidate.unit) ||
      !isSafeOptionalString(candidate.value) ||
      !isSafeOptionalString(candidate.referenceRange) ||
      !isSafeOptionalString(candidate.sectionId)
    ) {
      rejectedTypes.push(`${rawType}:unsafe-field`);
      continue;
    }

    const tone =
      typeof candidate.tone === "string" && TONE_SET.has(candidate.tone)
        ? (candidate.tone as A2UITone)
        : undefined;

    validMessages.push({
      type: rawType as A2UIComponentType,
      id: typeof candidate.id === "string" ? candidate.id : undefined,
      title: candidate.title.trim(),
      text: candidate.text.trim(),
      source: typeof candidate.source === "string" && candidate.source.trim() ? candidate.source.trim() : undefined,
      status: typeof candidate.status === "string" && candidate.status.trim() ? candidate.status.trim() : undefined,
      tone,
      unit: typeof candidate.unit === "string" && candidate.unit.trim() ? candidate.unit.trim() : undefined,
      value: typeof candidate.value === "string" && candidate.value.trim() ? candidate.value.trim() : undefined,
      referenceRange:
        typeof candidate.referenceRange === "string" && candidate.referenceRange.trim()
          ? candidate.referenceRange.trim()
          : undefined,
      sectionId:
        typeof candidate.sectionId === "string" && candidate.sectionId.trim()
          ? candidate.sectionId.trim()
          : undefined,
    });
  }

  return {
    validMessages,
    rejectedCount: rejectedTypes.length,
    rejectedTypes,
  };
}
