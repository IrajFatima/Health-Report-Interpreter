import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { A2UIRenderer } from "./A2UIRenderer";
import { validateA2UIMessages } from "./types";

describe("A2UIRenderer", () => {
  it("renders all six allowlisted A2UI components safely", () => {
    const onOpenSection = vi.fn();
    render(
      <A2UIRenderer
        onOpenSection={onOpenSection}
        messages={[
          {
            type: "SummaryCard",
            title: "Plain Summary",
            text: "Overview of your fictional report.",
          },
          {
            type: "FindingCard",
            title: "Hemoglobin",
            source: "Hb: 10.8 g/dL",
            status: "Below listed range",
            tone: "caution",
            sectionId: "sec-1",
            text: "Below the printed laboratory range.",
          },
          {
            type: "NumericalValueCard",
            title: "WBC",
            source: "7,400 /uL (Ref: 4,000 - 11,000 /uL)",
            status: "Within listed range",
            tone: "highlight",
            text: "Within listed range",
          },
          {
            type: "TerminologyCard",
            title: "MCV · Mean cell volume",
            text: "Average size of red blood cells.",
          },
          {
            type: "InformationCard",
            title: "Report note",
            source: "Comment: Mild microcytic picture noted.",
            text: "Plain language note.",
          },
          {
            type: "UncertaintyNotice",
            title: "Verification needed",
            text: "One value was marked unclear.",
          },
        ]}
      />,
    );

    expect(screen.getByText("Plain Summary")).toBeInTheDocument();
    expect(screen.getByText("Hemoglobin")).toBeInTheDocument();
    expect(screen.getByText("WBC")).toBeInTheDocument();
    expect(screen.getByText("MCV · Mean cell volume")).toBeInTheDocument();
    expect(screen.getByText("Report note")).toBeInTheDocument();
    expect(screen.getByText("Verification needed")).toBeInTheDocument();
  });

  it("rejects unsupported component types and script injection with safe fallback", () => {
    const outcome = validateA2UIMessages([
      { type: "ArbitraryHtmlBlock", title: "Bad", text: "Nope" },
      { type: "SummaryCard", title: "XSS", text: "<script>alert(1)</script>" },
    ]);
    expect(outcome.validMessages).toHaveLength(0);
    expect(outcome.rejectedCount).toBe(2);

    render(
      <A2UIRenderer
        messages={[
          { type: "ArbitraryHtmlBlock", title: "Bad", text: "Nope" },
          { type: "SummaryCard", title: "XSS", text: "<script>alert(1)</script>" },
        ]}
      />,
    );

    expect(screen.getByText("Structured explanation unavailable")).toBeInTheDocument();
    expect(screen.queryByText("Bad")).not.toBeInTheDocument();
  });
});
