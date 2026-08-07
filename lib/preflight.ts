export type FigureType = "diagram" | "photo";
export type CheckStatus = "pass" | "warn" | "fail";

export type Journal = {
  id: string;
  name: string;
  columnWidthMm: number;
  fullWidthMm: number;
  dpi: Record<FigureType, number>;
  formats: string[];
  dpiNote: string;
  colorMode: string;
  font: string;
  note: string;
};

export type PaletteColor = [number, number, number];

export type CheckResult = {
  id: string;
  label: string;
  status: CheckStatus;
  value: string;
  detail: string;
};

export const JOURNALS: Journal[] = [
  { id: "nature", name: "Nature", columnWidthMm: 89, fullWidthMm: 183, dpi: { diagram: 1000, photo: 300 }, formats: ["tif", "tiff", "eps", "pdf", "jpg", "jpeg"], dpiNote: "300 dpi for photos; up to 1000 dpi for line art", colorMode: "RGB accepted online; CMYK may be requested for print", font: "Arial or Helvetica, 5–7 pt at final size", note: "Avoid relying on red and green alone." },
  { id: "cell", name: "Cell Press", columnWidthMm: 85, fullWidthMm: 174, dpi: { diagram: 1000, photo: 300 }, formats: ["tif", "tiff", "eps", "pdf", "jpg", "jpeg", "png"], dpiNote: "300 dpi color, 500 dpi grayscale, 1000 dpi line art", colorMode: "RGB is generally accepted", font: "Arial, Helvetica, or journal-specified sans serif", note: "Keep individual figure files below the journal limit." },
  { id: "plos", name: "PLOS ONE", columnWidthMm: 83, fullWidthMm: 173, dpi: { diagram: 600, photo: 300 }, formats: ["tif", "tiff", "eps"], dpiNote: "300–600 dpi depending on figure type", colorMode: "RGB", font: "Arial, Times, or Symbol", note: "Final submission formats are more restrictive than drafts." },
  { id: "science", name: "Science", columnWidthMm: 57, fullWidthMm: 184, dpi: { diagram: 600, photo: 300 }, formats: ["tif", "tiff", "eps", "pdf"], dpiNote: "300 dpi halftone; vector preferred for line art", colorMode: "RGB", font: "Helvetica", note: "Multiple print widths are available; confirm the article type." },
  { id: "elife", name: "eLife", columnWidthMm: 90, fullWidthMm: 180, dpi: { diagram: 300, photo: 300 }, formats: ["tif", "tiff", "png", "pdf", "jpg", "jpeg"], dpiNote: "300 dpi minimum", colorMode: "RGB", font: "Legible sans serif at final size", note: "Confirm the latest author guidance before submission." },
  { id: "generic", name: "Generic / other", columnWidthMm: 90, fullWidthMm: 185, dpi: { diagram: 600, photo: 300 }, formats: ["tif", "tiff", "png", "pdf", "jpg", "jpeg"], dpiNote: "300 dpi is a common floor", colorMode: "RGB; verify any CMYK requirement", font: "Legible sans serif", note: "Safe defaults only—verify the target journal." },
];

export function getExtension(name: string) {
  return name.split(".").pop()?.toLowerCase() ?? "";
}

export function effectiveDpi(pixelWidth: number, widthMm: number) {
  return pixelWidth / (widthMm / 25.4);
}

export function buildChecks(args: { pixelWidth: number; fileName: string; widthMm: number; journal: Journal; figureType: FigureType; colorRisk: number | null }): CheckResult[] {
  const { pixelWidth, fileName, widthMm, journal, figureType, colorRisk } = args;
  const dpi = effectiveDpi(pixelWidth, widthMm);
  const required = journal.dpi[figureType];
  const dpiStatus: CheckStatus = dpi >= required ? "pass" : dpi >= required * 0.85 ? "warn" : "fail";
  const ext = getExtension(fileName);
  const formatStatus: CheckStatus = journal.formats.includes(ext) ? "pass" : ext === "png" || ext === "jpg" || ext === "jpeg" ? "warn" : "fail";
  const colorStatus: CheckStatus = colorRisk === null ? "warn" : colorRisk > 0.4 ? "fail" : "pass";

  return [
    { id: "resolution", label: "Resolution at intended size", status: dpiStatus, value: `${Math.round(dpi)} effective dpi`, detail: `${journal.name} expects ${required} dpi for ${figureType === "diagram" ? "diagrams" : "photos"}. ${journal.dpiNote}.` },
    { id: "format", label: "Submission format", status: formatStatus, value: ext ? ext.toUpperCase() : "Unknown", detail: `${journal.name} lists ${journal.formats.map((item) => item.toUpperCase()).join(", ")}. Browser previews are still useful for draft PNG/JPEG exports.` },
    { id: "color", label: "Color separation", status: colorStatus, value: colorRisk === null ? "Not enough color data" : colorRisk > 0.4 ? `${Math.round(colorRisk * 100)}% separation loss` : "Separation holds", detail: colorRisk !== null && colorRisk > 0.4 ? "Carry the distinction with labels, shapes, or patterns—not color alone." : "No high-risk dominant-color pair was detected in this approximation." },
    { id: "color-mode", label: "Color mode", status: "warn", value: journal.colorMode, detail: "Browsers decode uploads into RGB. Confirm production color requirements before final export." },
    { id: "typography", label: "Typography", status: "warn", value: journal.font, detail: "Font family and point size cannot be verified reliably from a flattened image." },
  ];
}

const CVD = {
  deuteranopia: [0.625, 0.375, 0, 0.7, 0.3, 0, 0, 0.3, 0.7],
  protanopia: [0.567, 0.433, 0, 0.558, 0.442, 0, 0, 0.242, 0.758],
} as const;

export type Simulation = keyof typeof CVD;

export function simulateColor([r, g, b]: PaletteColor, type: Simulation): PaletteColor {
  const m = CVD[type];
  const clamp = (value: number) => Math.max(0, Math.min(255, Math.round(value)));
  return [clamp(m[0] * r + m[1] * g + m[2] * b), clamp(m[3] * r + m[4] * g + m[5] * b), clamp(m[6] * r + m[7] * g + m[8] * b)];
}

function distance(a: PaletteColor, b: PaletteColor) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

export function findColorRisk(colors: PaletteColor[]) {
  let worst: number | null = null;
  for (let i = 0; i < colors.length; i += 1) {
    for (let j = i + 1; j < colors.length; j += 1) {
      const original = distance(colors[i], colors[j]);
      if (original < 100) continue;
      for (const type of ["deuteranopia", "protanopia"] as const) {
        const loss = 1 - distance(simulateColor(colors[i], type), simulateColor(colors[j], type)) / original;
        if (worst === null || loss > worst) worst = loss;
      }
    }
  }
  return worst;
}

export function extractPalette(data: Uint8ClampedArray, limit = 6): PaletteColor[] {
  const buckets = new Map<string, number>();
  for (let index = 0; index < data.length; index += 4) {
    const r = Math.min(255, Math.round(data[index] / 24) * 24);
    const g = Math.min(255, Math.round(data[index + 1] / 24) * 24);
    const b = Math.min(255, Math.round(data[index + 2] / 24) * 24);
    if ((r > 232 && g > 232 && b > 232) || (r < 18 && g < 18 && b < 18)) continue;
    const key = `${r},${g},${b}`;
    buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }
  return [...buckets.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([key]) => key.split(",").map(Number) as PaletteColor);
}
