import { describe, expect, it } from "vitest";

import { buildChecks, effectiveDpi, extractPalette, findColorRisk, JOURNALS, prioritizeChecks, simulateColor, summarizeChecks } from "@/lib/preflight";

describe("preflight analysis", () => {
  it("calculates effective print resolution", () => {
    expect(effectiveDpi(3500, 89)).toBeCloseTo(998.9, 1);
  });

  it("flags a low-resolution diagram", () => {
    const checks = buildChecks({ pixelWidth: 900, pixelHeight: 520, fileName: "figure.png", widthMm: 89, journal: JOURNALS[0], figureType: "diagram", colorRisk: 0.6 });
    expect(checks.find((check) => check.id === "resolution")?.status).toBe("fail");
    expect(checks.find((check) => check.id === "color")?.status).toBe("fail");
  });

  it("passes a compliant photo resolution", () => {
    const checks = buildChecks({ pixelWidth: 1800, pixelHeight: 1000, fileName: "figure.jpg", widthMm: 89, journal: JOURNALS[0], figureType: "photo", colorRisk: 0.1 });
    expect(checks.find((check) => check.id === "resolution")?.status).toBe("pass");
    expect(checks.find((check) => check.id === "color")?.status).toBe("pass");
  });

  it("separates file-derived checks from source-artwork review", () => {
    const checks = buildChecks({ pixelWidth: 1800, pixelHeight: 1000, fileName: "figure.png", widthMm: 89, journal: JOURNALS[0], figureType: "diagram", colorRisk: 0.1 });
    expect(checks.find((check) => check.id === "resolution")?.scope).toBe("file");
    expect(checks.find((check) => check.id === "typography")?.scope).toBe("source");
    expect(checks.find((check) => check.id === "editable")?.value).toBe("Requires source file");
  });

  it("flags a Nature main figure above the maximum height", () => {
    const checks = buildChecks({ pixelWidth: 1000, pixelHeight: 2200, fileName: "figure.png", widthMm: 89, journal: JOURNALS[0], figureType: "diagram", colorRisk: 0.1 });
    expect(checks.find((check) => check.id === "height")?.status).toBe("fail");
  });

  it("describes Nature RGB as recommended rather than CMYK-required", () => {
    const checks = buildChecks({ pixelWidth: 1800, pixelHeight: 1000, fileName: "figure.png", widthMm: 89, journal: JOURNALS[0], figureType: "photo", colorRisk: 0.1 });
    expect(checks.find((check) => check.id === "color-mode")?.action).toContain("RGB");
    expect(checks.find((check) => check.id === "color-mode")?.action).toContain("converted to CMYK");
  });

  it("only presents publisher rules as verified when an official source is attached", () => {
    expect(JOURNALS.filter((journal) => journal.verified).every((journal) => Boolean(journal.sources.length && journal.sourceChecked))).toBe(true);
    expect(JOURNALS.find((journal) => journal.id === "plos")?.dpi.diagram).toBe(600);
    expect(JOURNALS.find((journal) => journal.id === "generic")?.name).toContain("Generic / Other");
  });

  it("uses official stage-specific profiles for Cell, flagship Science, and eLife", () => {
    const cell = JOURNALS.find((journal) => journal.id === "cell")!;
    const science = JOURNALS.find((journal) => journal.id === "science")!;
    const elife = JOURNALS.find((journal) => journal.id === "elife")!;

    expect([cell, science, elife].every((journal) => journal.verified)).toBe(true);
    expect(cell.widthRule).toMatchObject({ kind: "options", optionsMm: [85, 114, 174] });
    expect(cell.dpi).toEqual({ diagram: 1000, photo: 300 });
    expect(science.name).toContain("Science (flagship)");
    expect(science.widthRule).toMatchObject({ kind: "options", optionsMm: [57, 121, 184] });
    expect(elife.widthRule).toMatchObject({ kind: "minimum", minimumMm: 100 });
    expect(elife.formats).not.toContain("png");
  });

  it("checks a selected placement width against the publisher rule", () => {
    const cell = JOURNALS.find((journal) => journal.id === "cell")!;
    const elife = JOURNALS.find((journal) => journal.id === "elife")!;
    const cellChecks = buildChecks({ pixelWidth: 4000, pixelHeight: 2500, fileName: "figure.pdf", widthMm: 85, journal: cell, figureType: "diagram", colorRisk: 0.1 });
    const elifeChecks = buildChecks({ pixelWidth: 1800, pixelHeight: 1000, fileName: "figure.tif", widthMm: 90, journal: elife, figureType: "photo", colorRisk: 0.1 });

    expect(cellChecks.find((check) => check.id === "width")?.status).toBe("pass");
    expect(elifeChecks.find((check) => check.id === "width")?.status).toBe("fail");
  });

  it("keeps Generic / Other comparisons advisory rather than publisher verdicts", () => {
    const generic = JOURNALS.find((journal) => journal.id === "generic")!;
    const checks = buildChecks({ pixelWidth: 900, pixelHeight: 520, fileName: "figure.png", widthMm: generic.columnWidthMm, journal: generic, figureType: "diagram", colorRisk: 0.1 });
    expect(checks.find((check) => check.id === "resolution")?.status).toBe("warn");
    expect(checks.find((check) => check.id === "format")?.status).toBe("warn");
    expect(checks.find((check) => check.id === "width")?.status).toBe("warn");
  });

  it("summarizes only export-derived checks in the measured score", () => {
    const checks = buildChecks({ pixelWidth: 900, pixelHeight: 520, fileName: "figure.png", widthMm: 89, journal: JOURNALS[0], figureType: "diagram", colorRisk: 0.6 });
    const summary = summarizeChecks(checks);
    expect(summary.blockers).toBeGreaterThan(0);
    expect(summary.sourceReviews).toBe(4);
    expect(summary.verifiedPasses + summary.reviews + summary.blockers).toBe(checks.filter((check) => check.scope === "file").length);
  });

  it("prioritizes measured blockers before source-artwork review", () => {
    const checks = buildChecks({ pixelWidth: 900, pixelHeight: 520, fileName: "figure.png", widthMm: 89, journal: JOURNALS[0], figureType: "diagram", colorRisk: 0.6 });
    const ordered = prioritizeChecks(checks);
    expect(ordered[0].scope).toBe("file");
    expect(ordered[0].status).toBe("fail");
    expect(ordered.findIndex((check) => check.scope === "source")).toBeGreaterThan(ordered.findIndex((check) => check.status === "fail"));
  });

  it("applies color-vision simulation matrices deterministically", () => {
    expect(simulateColor([220, 69, 65], "deuteranopia")).toEqual([163, 175, 66]);
  });

  it("finds separation loss in red-green pairs", () => {
    expect(
      findColorRisk([
        [220, 69, 65],
        [78, 163, 73],
      ]),
    ).toBeGreaterThan(0.4);
  });

  it("extracts common non-neutral palette colors", () => {
    const data = new Uint8ClampedArray([255, 255, 255, 255, 220, 69, 65, 255, 220, 69, 65, 255, 78, 163, 73, 255]);
    expect(extractPalette(data, 2)).toHaveLength(2);
    expect(extractPalette(data, 2)[0]).toEqual([216, 72, 72]);
  });
});
