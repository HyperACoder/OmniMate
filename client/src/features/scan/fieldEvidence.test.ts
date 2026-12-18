import { describe, expect, it } from "vitest";
import { scanFieldEvidence } from "./fieldEvidence";

describe("scanFieldEvidence", () => {
  it("keeps a keyword match attached to its source page and excerpt", () => {
    const evidence = scanFieldEvidence([
      { page: 1, text: "Clinical history and specimen details." },
      {
        page: 2,
        text: "Final diagnosis: HER2 positive. Please correlate with clinical findings.",
      },
    ]);

    expect(evidence.find(item => item.label === "HER2")).toEqual({
      label: "HER2",
      found: true,
      page: 2,
      excerpt:
        "Final diagnosis: HER2 positive. Please correlate with clinical findings.",
    });
  });

  it("marks absent keywords as not reported instead of a negative finding", () => {
    const evidence = scanFieldEvidence([
      { page: 1, text: "Tissue received in formalin for examination." },
    ]);

    expect(evidence.find(item => item.label === "HER2")).toEqual({
      label: "HER2",
      found: false,
      page: 0,
      excerpt: "",
    });
  });

  it("returns not-reported entries when there are no extracted pages", () => {
    const evidence = scanFieldEvidence([]);

    expect(evidence.length).toBeGreaterThan(0);
    expect(evidence.every(item => !item.found)).toBe(true);
  });
});
