export type FigureType = "diagram" | "photo";
export type CheckStatus = "pass" | "warn" | "fail";

export type Journal = {
  id: string;
  name: string;
  columnWidthMm: number;
  fullWidthMm: number;
  maxHeightMm: number | null;
  dpi: Record<FigureType, number>;
  formats: string[];
  dpiNote: string;
  colorMode: string;
  font: string;
  note: string;
  verified: boolean;
};

export type PaletteColor = [number, number, number];

export type CheckResult = {
  id: string;
  label: string;
  status: CheckStatus;
  value: string;
  detail: string;
  action: string;
  scope: "file" | "source";
};

export const JOURNALS: Journal[] = [
  { id: "nature", name: "Nature · main figure (verified)", columnWidthMm: 89, fullWidthMm: 183, maxHeightMm: 170, dpi: { diagram: 450, photo: 300 }, formats: ["ai", "eps", "pdf"], dpiNote: "Photographic images: at least 300 dpi. Main figure artwork should remain editable vector where applicable.", colorMode: "RGB recommended; print production may convert to CMYK", font: "Editable Arial or Helvetica, 5–7 pt at final size", note: "Profile checked against Nature’s Research Figure Guide. Requirements can change; open the source guidance before submission.", verified: true },
  { id: "custom", name: "Custom planning baseline (unverified)", columnWidthMm: 90, fullWidthMm: 180, maxHeightMm: null, dpi: { diagram: 450, photo: 300 }, formats: ["pdf", "eps", "tif", "tiff", "png", "jpg", "jpeg"], dpiNote: "Planning baseline only; replace with the target publisher’s current specification.", colorMode: "Confirm with the target publisher", font: "Confirm family, editability, and final-size range", note: "This is not a publisher profile. Use it only for early planning and verify every requirement with the target journal.", verified: false },
];

export function getExtension(name: string) {
  return name.split(".").pop()?.toLowerCase() ?? "";
}

export function effectiveDpi(pixelWidth: number, widthMm: number) {
  return pixelWidth / (widthMm / 25.4);
}

export function buildChecks(args: { pixelWidth: number; pixelHeight: number; fileName: string; widthMm: number; journal: Journal; figureType: FigureType; colorRisk: number | null }): CheckResult[] {
  const { pixelWidth, pixelHeight, fileName, widthMm, journal, figureType, colorRisk } = args;
  const dpi = effectiveDpi(pixelWidth, widthMm);
  const required = journal.dpi[figureType];
  const dpiStatus: CheckStatus = dpi >= required ? "pass" : dpi >= required * 0.85 ? "warn" : "fail";
  const ext = getExtension(fileName);
  const formatStatus: CheckStatus = journal.formats.includes(ext) ? "pass" : ext === "png" || ext === "jpg" || ext === "jpeg" ? "warn" : "fail";
  const colorStatus: CheckStatus = colorRisk === null ? "warn" : colorRisk > 0.4 ? "fail" : "pass";
  const heightMm = widthMm * pixelHeight / pixelWidth;
  const heightStatus: CheckStatus = journal.maxHeightMm && heightMm > journal.maxHeightMm ? "fail" : "pass";

  return [
    { id: "resolution", label: "Resolution at intended size", status: dpiStatus, value: `${Math.round(dpi)} effective dpi`, detail: journal.id === "nature" && figureType === "diagram" ? `This checks the raster preview against ${required} dpi; Nature still requires editable vector artwork for lines, arrows, scale bars, and text.` : `${journal.dpiNote}`, action: dpiStatus === "pass" ? "Keep the current pixel dimensions for placed photographic content." : `Export placed image content at least ${Math.ceil((widthMm / 25.4) * required).toLocaleString()} px wide, or reduce the intended print width.`, scope: "file" },
    ...(journal.maxHeightMm && heightMm ? [{ id: "height", label: "Figure height", status: heightStatus, value: `${Math.round(heightMm)} mm estimated`, detail: `Nature allows a maximum main-figure height of ${journal.maxHeightMm} mm so the legend can fit below.`, action: heightStatus === "pass" ? "Keep the final layout at or below this estimated height." : `Reduce the layout height to ${journal.maxHeightMm} mm or less.`, scope: "file" as const }] : []),
    { id: "format", label: "Submission file format", status: formatStatus, value: ext ? ext.toUpperCase() : "Unknown", detail: journal.id === "nature" ? "Nature main figures require vector files with editable layers; preferred formats are AI, EPS, and PDF with editing retained." : `Planning formats: ${journal.formats.map((item) => item.toUpperCase()).join(", ")}.`, action: formatStatus === "pass" ? "Retain editable layers and embedded components in the final file." : `Return to the source artwork and export an editable ${journal.formats.slice(0, 3).map((item) => item.toUpperCase()).join(", ")}.`, scope: "file" },
    { id: "color", label: "Dominant-color separation", status: colorStatus, value: colorRisk === null ? "Not enough color data" : colorRisk > 0.4 ? `${Math.round(colorRisk * 100)}% separation loss` : "Separation holds", detail: colorRisk !== null && colorRisk > 0.4 ? "A dominant color pair converges in the red-green simulations." : "No high-risk dominant-color pair was detected in this approximation.", action: colorStatus === "fail" ? "Use distinctive hues plus direct labels, keys, or keylines; avoid relying on red and green alone." : "Keep redundant labels or keylines in the final figure.", scope: "file" },
    { id: "editable", label: "Editable vector artwork", status: "warn", value: "Requires source file", detail: "A flattened raster preview cannot prove that text, scale bars, arrows, and layers remain editable.", action: "Open the source export and confirm vector elements, editable layers, embedded components, and non-outlined text.", scope: "source" },
    { id: "color-mode", label: "Color space", status: "warn", value: journal.colorMode, detail: "A browser-decoded preview cannot reliably validate the production file’s embedded color profile.", action: journal.id === "nature" ? "Supply the production artwork in RGB; Nature notes that print artwork may be converted to CMYK." : "Confirm the production color-space requirement with the target publisher.", scope: "source" },
    { id: "typography", label: "Typography", status: "warn", value: journal.font, detail: "Font family, editability, embedding, and point size cannot be verified from a raster preview.", action: journal.id === "nature" ? "In the source file, use editable embedded Arial/Helvetica at 5–7 pt; do not outline text." : "Inspect labels at final print size and confirm the publisher’s font rules.", scope: "source" },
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
