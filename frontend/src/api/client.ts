import type { A2UIInterpretationResponse } from "@/a2ui/types";
import type { UncertainSpan } from "@/types/workflow";

export interface ExtractionPage {
  pageNumber: number;
  text: string;
  uncertainLines: number[];
  uncertainSpans?: UncertainSpan[];
  extractionMethod?: "digital" | "ocr" | "unreadable";
  ocrConfidence?: number | null;
  warning?: string | null;
}

export type ExtractionStatus = "success" | "partial" | "error";

export interface ExtractionResponse {
  status: ExtractionStatus;
  filename: string;
  fileType: string;
  fileSizeBytes: number;
  pageCount: number;
  extractedText: string;
  pages: ExtractionPage[];
  uncertainSpans?: UncertainSpan[];
  uncertainCount: number;
  requiresOcr: boolean;
  ocrUsed?: boolean;
  ocrEngineVersion?: string | null;
  unreadablePages?: number[];
  warnings?: string[];
  errorCode?: string | null;
  errorMessage?: string | null;
  guidance?: string[];
}

export interface SampleReportInfo {
  id: string;
  title: string;
  category: string;
  filename: string;
  description: string;
  text: string;
}

export interface ApiErrorDetail {
  message: string;
  errorCode?: string;
  guidance?: string[];
  requiresOcr?: boolean;
}

export class ApiRequestError extends Error {
  detail: ApiErrorDetail;
  statusCode: number;

  constructor(statusCode: number, detail: ApiErrorDetail) {
    super(detail.message);
    this.name = "ApiRequestError";
    this.statusCode = statusCode;
    this.detail = detail;
  }
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");

async function parseErrorResponse(res: Response): Promise<ApiErrorDetail> {
  try {
    const data = await res.json();
    if (data && typeof data === "object") {
      if (typeof data.detail === "string") {
        return { message: data.detail };
      }
      if (data.detail && typeof data.detail === "object") {
        return {
          message: data.detail.message || "Request failed.",
          errorCode: data.detail.errorCode,
          guidance: Array.isArray(data.detail.guidance) ? data.detail.guidance : undefined,
          requiresOcr: Boolean(data.detail.requiresOcr),
        };
      }
      if (typeof data.errorMessage === "string") {
        return {
          message: data.errorMessage,
          errorCode: data.errorCode,
          guidance: data.guidance,
          requiresOcr: data.requiresOcr,
        };
      }
    }
  } catch {
    // ignore JSON parse errors
  }
  return { message: `Server returned status ${res.status}.` };
}

export function extractReportFile(
  file: File,
  onProgress?: (percent: number) => void,
  signal?: AbortSignal,
): Promise<ExtractionResponse> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_BASE}/api/reports/extract`);

    if (signal) {
      if (signal.aborted) {
        reject(new DOMException("Upload cancelled", "AbortError"));
        return;
      }
      signal.addEventListener("abort", () => {
        xhr.abort();
      });
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const uploadPct = Math.round((event.loaded / event.total) * 65);
        onProgress(Math.max(10, uploadPct));
      }
    };

    xhr.onload = () => {
      if (onProgress) onProgress(100);
      try {
        const data = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(data as ExtractionResponse);
        } else {
          const detailObj = data?.detail && typeof data.detail === "object" ? data.detail : data;
          reject(
            new ApiRequestError(xhr.status, {
              message:
                detailObj?.errorMessage ||
                detailObj?.message ||
                (typeof data?.detail === "string" ? data.detail : "Could not extract report text."),
              errorCode: detailObj?.errorCode,
              guidance: Array.isArray(detailObj?.guidance) ? detailObj.guidance : undefined,
              requiresOcr: Boolean(detailObj?.requiresOcr),
            }),
          );
        }
      } catch {
        reject(
          new ApiRequestError(xhr.status || 500, {
            message: "Unable to read the server response. Please try again.",
          }),
        );
      }
    };

    xhr.onerror = () => {
      reject(
        new ApiRequestError(0, {
          message: "Could not reach the backend server. Please verify it is running.",
        }),
      );
    };

    xhr.onabort = () => {
      reject(new DOMException("Processing cancelled", "AbortError"));
    };

    const formData = new FormData();
    formData.append("file", file);
    if (onProgress) onProgress(10);
    xhr.send(formData);
  });
}

export async function interpretReportText(
  payload: {
    confirmedText: string;
    filename: string;
    reportCategoryHint?: string;
  },
  signal?: AbortSignal,
): Promise<A2UIInterpretationResponse> {
  const res = await fetch(`${API_BASE}/api/reports/interpret`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });

  if (!res.ok) {
    throw new ApiRequestError(res.status, await parseErrorResponse(res));
  }
  return (await res.json()) as A2UIInterpretationResponse;
}

export async function fetchSampleReports(): Promise<SampleReportInfo[]> {
  const res = await fetch(`${API_BASE}/api/reports/samples`);
  if (!res.ok) {
    throw new ApiRequestError(res.status, await parseErrorResponse(res));
  }
  const data = await res.json();
  return Array.isArray(data?.samples) ? (data.samples as SampleReportInfo[]) : [];
}
