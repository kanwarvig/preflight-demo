export type FigureType = "diagram" | "photo";
export type CheckStatus = "pass" | "warn" | "fail";
export type Journal = { id: string; name: string; columnWidthMm: number; fullWidthMm: number; maxHeightMm: number | null; dpi: Record<FigureType, number>; formats: string[]; dpiNote: string; colorMode: string; font: string; note: string; verified: boolean; sourceUrl?: string; sourceLabel?: string };
export type PaletteColor = [number, number, number];
export type CheckResult = { id: string; label: string; status: CheckStatus; value: string; detail: string; action: string; scope: "file" | "source" };

export const JOURNALS: Journal[] = [
  { id: "nature", name: "Nature · production figure (verified)", columnWidthMm: 89, fullWidthMm: 183, maxHeightMm: 170, dpi: { diagram: 450, photo: 300 }, formats: ["ai", "eps", "pdf"], dpiNote: "Current Nature guidance targets 450 dpi for highest-quality exports; photographic content must be at least 300 dpi at intended size.", colorMode: "RGB recommended; CMYK is allowed for print control", font: "Editable Arial or Helvetica, 5–7 pt at final size", note: "Verified against Nature's official production guidance on 6 Aug 2026. Initial submission is more flexible; this profile does not guarantee acceptance.", verified: true, sourceUrl: "https://research-figure-guide.nature.com/figures/preparing-figures-our-specifications/", sourceLabel: "Nature Research Figure Guide" },
  { id: "cell", name: "Cell Press · planning profile (unverified)", columnWidthMm: 85, fullWidthMm: 178, maxHeightMm: 230, dpi: { diagram: 600, photo: 300 }, formats: ["pdf", "eps", "tif", "tiff"], dpiNote: "Planning values only; confirm in the current Cell Press artwork instructions.", colorMode: "Confirm RGB/CMYK handling with the journal", font: "Confirm final-size typography with the journal", note: "Unverified planning profile. No claim is made that these settings match current Cell Press requirements.", verified: false },
  { id: "science", name: "Science · planning profile (unverified)", columnWidthMm: 86, fullWidthMm: 178, maxHeightMm: 230, dpi: { diagram: 600, photo: 300 }, formats: ["pdf", "eps", "tif", "tiff"], dpiNote: "Planning values only; confirm in the current Science artwork instructions.", colorMode: "Confirm RGB/CMYK handling with the journal", font: "Confirm final-size typography with the journal", note: "Unverified planning profile. No claim is made that these settings match current Science requirements.", verified: false },
  { id: "custom", name: "Custom planning baseline (unverified)", columnWidthMm: 90, fullWidthMm: 180, maxHeightMm: null, dpi: { diagram: 450, photo: 300 }, formats: ["pdf", "eps", "tif", "tiff", "png", "jpg", "jpeg"], dpiNote: "Planning baseline only; replace with the target publisher's current specification.", colorMode: "Confirm with the target publisher", font: "Confirm family, editability, and final-size range", note: "This is not a publisher profile. Use it only for early planning and verify every requirement with the target journal.", verified: false },
];

export function getExtension(name: string) { return name.split(".").pop()?.toLowerCase() ?? ""; }
export function effectiveDpi(pixelWidth: number, widthMm: number) { return pixelWidth / (widthMm / 25.4); }

export function buildChecks(args: { pixelWidth: number; pixelHeight: number; fileName: string; widthMm: number; journal: Journal; figureType: FigureType; colorRisk: number | null }): CheckResult[] {
  const { pixelWidth, pixelHeight, fileName, widthMm, journal, figureType, colorRisk } = args;
  const dpi = effectiveDpi(pixelWidth, widthMm);
  const required = journal.dpi[figureType];
  const dpiStatus: CheckStatus = dpi >= required ? "pass" : dpi >= required * 0.85 ? "warn" : "fail";
  const ext = getExtension(fileName);
  const rasterFallback = ["png", "jpg", "jpeg", "tif", "tiff"].includes(ext);
  const formatStatus: CheckStatus = journal.formats.includes(ext) ? "pass" : rasterFallback ? "warn" : "fail";
  const colorStatus: CheckStatus = colorRisk === null ? "warn" : colorRisk > 0.4 ? "fail" : "pass";
  const heightMm = widthMm * pixelHeight / pixelWidth;
  const heightStatus: CheckStatus = journal.maxHeightMm && heightMm > journal.maxHeightMm ? "fail" : "pass";
  return [
    { id: "resolution", label: "Resolution at intended size", status: dpiStatus, value: `${Math.round(dpi)} effective dpi`, detail: journal.id === "nature" && figureType === "diagram" ? `Raster preview compared with Nature's ${required} dpi export target. This does not prove vector editability.` : journal.dpiNote, action: dpiStatus === "pass" ? "Keep these pixel dimensions at the intended placement." : `Export at least ${Math.ceil((widthMm / 25.4) * required).toLocaleString()} px wide, or reduce placement width.`, scope: "file" },
    ...(journal.maxHeightMm ? [{ id: "height", label: "Figure height", status: heightStatus, value: `${Math.round(heightMm)} mm estimated`, detail: `Estimated from the file aspect ratio at ${widthMm} mm placement width; profile target is ${journal.maxHeightMm} mm.`, action: heightStatus === "pass" ? "Keep the final layout within this height target." : `Reduce the layout height to ${journal.maxHeightMm} mm or less.`, scope: "file" as const }] : []),
    { id: "format", label: "Export format", status: formatStatus, value: ext ? ext.toUpperCase() : "Unknown", detail: journal.id === "nature" ? "Nature prefers editable vector main figures. Raster formats may be accepted in scope-specific cases, but this preview cannot establish that context." : `Planning formats: ${journal.formats.map((item) => item.toUpperCase()).join(", ")}.`, action: formatStatus === "pass" ? "Retain editable layers and embedded components." : "Return to the source artwork and create the publisher-requested production file; do not convert the preview in Preflight.", scope: "file" },
    { id: "color", label: "Dominant-color separation", status: colorStatus, value: colorRisk === null ? "Insufficient color data" : colorRisk > 0.4 ? `${Math.round(colorRisk * 100)}% separation loss` : "Separation holds", detail: colorRisk !== null && colorRisk > 0.4 ? "A dominant color pair converges in red-green simulations." : "No high-risk dominant pair was detected in this illustrative approximation.", action: colorStatus === "fail" ? "Use distinctive hues plus labels, keys, or keylines; do not rely on red and green alone." : "Keep redundant labels or keylines in the final figure.", scope: "file" },
    { id: "editable", label: "Editable vector artwork", status: "warn", value: "Requires source file", detail: "A flattened browser preview cannot prove editable layers, text, scale bars, arrows, or embedded components.", action: "Open the BioRender or design source and confirm vector editability. Preflight does not control BioRender or convert files.", scope: "source" },
    { id: "color-mode", label: "Embedded color space", status: "warn", value: journal.colorMode, detail: "Browser decoding does not reliably expose the production file's embedded profile.", action: journal.id === "nature" ? "Confirm RGB or intentional CMYK in the production artwork; Nature recommends RGB and notes that production artwork may be converted to CMYK for print." : "Confirm the current publisher requirement in the production artwork.", scope: "source" },
    { id: "typography", label: "Typography and strokes", status: "warn", value: journal.font, detail: "Font family, embedding, editability, point size, and stroke widths cannot be verified from this preview.", action: journal.id === "nature" ? "Confirm editable Arial/Helvetica at 5–7 pt, no outlined text, and 0.25–1 pt strokes at final size." : "Inspect labels and strokes at final print size against current guidance.", scope: "source" },
    { id: "integrity", label: "Image integrity declaration", status: "warn", value: "Author attestation", detail: "Preflight cannot prove faithful representation, detect all splices/duplication, or establish whether generative tools altered scientific content.", action: "Confirm source data are faithfully represented, edits are disclosed, and splices are clearly demarcated.", scope: "source" },
  ];
}

export type ReadinessSummary = { blockers: number; reviews: number; verifiedPasses: number; sourceReviews: number; score: number };
export function summarizeChecks(checks: CheckResult[]): ReadinessSummary {
  const fileChecks = checks.filter((check) => check.scope === "file");
  const blockers = fileChecks.filter((check) => check.status === "fail").length;
  const reviews = fileChecks.filter((check) => check.status === "warn").length;
  const verifiedPasses = fileChecks.filter((check) => check.status === "pass").length;
  const sourceReviews = checks.filter((check) => check.scope === "source").length;
  return { blockers, reviews, verifiedPasses, sourceReviews, score: fileChecks.length ? Math.max(0, Math.round((verifiedPasses + reviews * 0.45) / fileChecks.length * 100)) : 0 };
}
export function prioritizeChecks(checks: CheckResult[]) {
  const rank = (check: CheckResult) => check.scope === "file" && check.status === "fail" ? 0 : check.scope === "file" && check.status === "warn" ? 1 : check.scope === "source" ? 2 : 3;
  return [...checks].sort((a, b) => rank(a) - rank(b));
}

const CVD = { deuteranopia: [0.625, 0.375, 0, 0.7, 0.3, 0, 0, 0.3, 0.7], protanopia: [0.567, 0.433, 0, 0.558, 0.442, 0, 0, 0.242, 0.758] } as const;
export type Simulation = keyof typeof CVD;
export function simulateColor([r, g, b]: PaletteColor, type: Simulation): PaletteColor { const m = CVD[type]; const clamp = (value: number) => Math.max(0, Math.min(255, Math.round(value))); return [clamp(m[0] * r + m[1] * g + m[2] * b), clamp(m[3] * r + m[4] * g + m[5] * b), clamp(m[6] * r + m[7] * g + m[8] * b)]; }
function distance(a: PaletteColor, b: PaletteColor) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
export function findColorRisk(colors: PaletteColor[]) { let worst: number | null = null; for (let i = 0; i < colors.length; i += 1) for (let j = i + 1; j < colors.length; j += 1) { const original = distance(colors[i], colors[j]); if (original < 100) continue; for (const type of ["deuteranopia", "protanopia"] as const) { const loss = 1 - distance(simulateColor(colors[i], type), simulateColor(colors[j], type)) / original; if (worst === null || loss > worst) worst = loss; } } return worst; }
export function extractPalette(data: Uint8ClampedArray, limit = 6): PaletteColor[] { const buckets = new Map<string, number>(); for (let index = 0; index < data.length; index += 4) { const r = Math.min(255, Math.round(data[index] / 24) * 24); const g = Math.min(255, Math.round(data[index + 1] / 24) * 24); const b = Math.min(255, Math.round(data[index + 2] / 24) * 24); if ((r > 232 && g > 232 && b > 232) || (r < 18 && g < 18 && b < 18)) continue; const key = `${r},${g},${b}`; buckets.set(key, (buckets.get(key) ?? 0) + 1); } return [...buckets.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([key]) => key.split(",").map(Number) as PaletteColor); }
