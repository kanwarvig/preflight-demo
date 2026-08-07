import { describe, expect, it } from "vitest";

import { buildChecks, effectiveDpi, extractPalette, findColorRisk, JOURNALS, simulateColor } from "@/lib/preflight";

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

  it("applies color-vision simulation matrices deterministically", () => {
    expect(simulateColor([220, 69, 65], "deuteranopia")).toEqual([163, 175, 66]);
  });

  it("finds separation loss in red-green pairs", () => {
    expect(findColorRisk([[220, 69, 65], [78, 163, 73]])).toBeGreaterThan(0.4);
  });

  it("extracts common non-neutral palette colors", () => {
    const data = new Uint8ClampedArray([
      255, 255, 255, 255,
      220, 69, 65, 255,
      220, 69, 65, 255,
      78, 163, 73, 255,
    ]);
    expect(extractPalette(data, 2)).toHaveLength(2);
    expect(extractPalette(data, 2)[0]).toEqual([216, 72, 72]);
  });
});
