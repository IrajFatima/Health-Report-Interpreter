export type Screen =
  | "upload"
  | "processing"
  | "review"
  | "error"
  | "dashboard"
  | "detail"
  | "questions"
  | "complete";

export interface QuestionItem {
  id: string;
  text: string;
  selected: boolean;
  isCustom?: boolean;
}

export interface UncertainSpan {
  start: number;
  end: number;
  text: string;
  confidence?: number | null;
  source: "ocr" | "marker";
}

export type IssueKind = "unsupported" | "unreadable" | "partial" | "corrupt" | "ocr_required";
