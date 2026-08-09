import { describe, expect, it } from "vitest";

import { buildChecks, effectiveDpi, extractPalette, findColorRisk, JOURNALS, prioritizeChecks, simulateColor, summarizeChecks, type ArtworkType, type VectorInspection } from "@/lib/preflight";

const journal = (id: string) => JOURNALS.find((item) => item.id === id)!;
const checks = (id: string, options: Partial<{ pixelWidth: number; pixelHeight: number; fileName: string; widthMm: number | null; artworkType: ArtworkType | null; colorRisk: number | null; fileRole: "preview" | "candidate"; confirmed: string[]; vectorInspection: VectorInspection }> = {}) => buildChecks({ pixelWidth: 2000, pixelHeight: 1200, fileName: "figure.tif", widthMm: 100, artworkType: "photo", colorRisk: 0.1, fileRole: "candidate", journal: journal(id), ...options });
const byId = (results: ReturnType<typeof checks>, id: string) => results.find((check) => check.id === id)!;

describe("source-backed preflight rules", () => {
  it("computes effective DPI only from pixels and an entered physical width", () => {
    expect(effectiveDpi(3500, 89)).toBeCloseTo(998.9, 1);
    expect(byId(checks("nature", { widthMm: null }), "resolution").status).toBe("input");
  });

  it("does not apply raster DPI to Nature vector and line artwork", () => {
    expect(byId(checks("nature", { artworkType: "vector", fileName: "figure.pdf" }), "resolution").status).toBe("na");
    expect(byId(checks("nature", { artworkType: "vector", fileName: "figure.svg" }), "format").status).toBe("pass");
    expect(byId(checks("nature", { artworkType: "vector", fileName: "figure.svg", widthMm: 89 }), "width").status).toBe("pass");
    expect(byId(checks("nature", { artworkType: "line", fileName: "figure.png" }), "format").status).toBe("fail");
  });

  it("passes only inspected, self-contained SVG vector structure", () => {
    const safeSvg: VectorInspection = { kind: "svg", hasVectorElements: true, hasEditableText: true, hasEmbeddedRaster: false, hasScripts: false, hasExternalReferences: false };
    expect(byId(checks("nature", { artworkType: "vector", fileName: "figure.svg", vectorInspection: safeSvg }), "vector-structure").status).toBe("pass");
    expect(byId(checks("nature", { artworkType: "vector", fileName: "figure.svg", vectorInspection: { ...safeSvg, hasScripts: true } }), "vector-structure").status).toBe("fail");
  });

  it("applies Nature photographic resolution and final-size rules without grace bands", () => {
    expect(byId(checks("nature", { pixelWidth: 1200, widthMm: 100, artworkType: "photo" }), "resolution").status).toBe("pass");
    expect(byId(checks("nature", { pixelWidth: 1100, widthMm: 100, artworkType: "photo" }), "resolution").status).toBe("fail");
  });

  it("models PLOS width as a continuous 66.8–190.5 mm range", () => {
    expect(byId(checks("plos", { widthMm: 100 }), "width").status).toBe("pass");
    expect(byId(checks("plos", { widthMm: 60 }), "width").status).toBe("fail");
    expect(byId(checks("plos", { widthMm: 191 }), "width").status).toBe("fail");
  });

  it("enforces the published PLOS 300–600 dpi range and TIFF/EPS list", () => {
    expect(byId(checks("plos", { pixelWidth: 1575, widthMm: 100 }), "resolution").status).toBe("pass");
    expect(byId(checks("plos", { pixelWidth: 2756, widthMm: 100 }), "resolution").status).toBe("fail");
    expect(byId(checks("plos", { fileName: "figure.png" }), "format").status).toBe("fail");
  });

  it("separates Cell final-production resolution classes", () => {
    expect(journal("cell").artwork.photo.resolution.minimumDpi).toBe(300);
    expect(journal("cell").artwork.blackWhite.resolution.minimumDpi).toBe(500);
    expect(journal("cell").artwork.line.resolution.minimumDpi).toBe(1000);
    expect(byId(checks("cell", { widthMm: 174 }), "width").status).toBe("warn");
    expect(byId(checks("cell", { widthMm: 175 }), "width").status).toBe("fail");
  });

  it("uses Science content-specific revised-production formats", () => {
    expect(byId(checks("science", { artworkType: "photo", fileName: "photo.tif" }), "format").status).toBe("pass");
    expect(byId(checks("science", { artworkType: "photo", fileName: "photo.jpg" }), "format").status).toBe("fail");
    expect(byId(checks("science", { artworkType: "combination", fileName: "mixed.pdf" }), "format").status).toBe("pass");
  });

  it("keeps eLife structural conditions in manual review", () => {
    const results = checks("elife", { artworkType: "vector", fileName: "figure.pdf" });
    expect(byId(results, "format").status).toBe("pass");
    expect(byId(results, "production").detail).toContain("PDF must be vector");
    expect(byId(results, "production").status).toBe("warn");
  });

  it("never turns the generic profile into a publisher verdict", () => {
    const results = checks("generic", { fileName: "figure.png" });
    expect(byId(results, "width").status).toBe("warn");
    expect(byId(results, "resolution").status).toBe("na");
    expect(byId(results, "format").status).toBe("warn");
  });

  it("labels evidence provenance and keeps colour screening unscored", () => {
    const results = checks("nature", { colorRisk: 0.8 });
    expect(byId(results, "width").evidence).toBe("author-entered");
    expect(byId(results, "format").evidence).toBe("filename");
    expect(byId(results, "color").evidence).toBe("screening");
    expect(byId(results, "color").status).toBe("screening");
  });

  it("summarizes counts without an invented readiness percentage", () => {
    const summary = summarizeChecks(checks("plos", { fileName: "figure.png", widthMm: 60 }));
    expect(summary.blockers).toBeGreaterThan(0);
    expect(summary).not.toHaveProperty("score");
    expect(summary.aligned + summary.reviews + summary.blockers + summary.inputs + summary.screenings).toBe(checks("plos", { fileName: "figure.png", widthMm: 60 }).filter((check) => check.scope === "file" && check.status !== "na" && check.status !== "observed").length);
  });

  it("attaches current primary sources and explicit stages to every publisher profile", () => {
    expect(JOURNALS.filter((item) => item.verified).every((item) => item.sources.length > 0 && item.sourceChecked && item.stage)).toBe(true);
  });

  it("prioritizes below-rule findings before manual source review", () => {
    const ordered = prioritizeChecks(checks("plos", { fileName: "figure.png" }));
    expect(ordered[0].status).toBe("fail");
    expect(ordered.findIndex((check) => check.scope === "source")).toBeGreaterThan(ordered.findIndex((check) => check.status === "fail"));
  });

  it("requires missing inputs instead of fabricating passes", () => {
    const results = checks("nature", { widthMm: null, artworkType: null, fileRole: "preview" });
    expect(byId(results, "width").status).toBe("input");
    expect(byId(results, "resolution").status).toBe("input");
    expect(byId(results, "height").status).toBe("input");
    expect(byId(results, "format").status).toBe("input");
  });

  it("does not judge a raster preview as the candidate production format", () => {
    expect(byId(checks("science", { artworkType: "vector", fileName: "preview.png", fileRole: "preview" }), "format").status).toBe("warn");
    expect(byId(checks("science", { artworkType: "vector", fileName: "candidate.png", fileRole: "candidate" }), "format").status).toBe("fail");
  });

  it("records manual confirmations as author attestations", () => {
    const results = checks("cell", { confirmed: ["production", "fonts"] });
    expect(byId(results, "production").status).toBe("pass");
    expect(byId(results, "typography").value).toBe("Author confirmed");
    expect(summarizeChecks(results).sourceReviews).toBe(2);
  });
});

describe("illustrative colour screening primitives", () => {
  it("applies the simulation deterministically", () => expect(simulateColor([220, 69, 65], "deuteranopia")).toEqual([163, 175, 66]));
  it("computes a separation-loss signal without assigning a compliance threshold", () => expect(findColorRisk([[220, 69, 65], [78, 163, 73]])).toBeGreaterThan(0));
  it("extracts common non-neutral palette colours", () => {
    const data = new Uint8ClampedArray([255, 255, 255, 255, 220, 69, 65, 255, 220, 69, 65, 255, 78, 163, 73, 255]);
    expect(extractPalette(data, 2)).toHaveLength(2);
  });
});
