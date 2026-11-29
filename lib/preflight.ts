import type { ColorProfile } from "@/lib/color-profile";

export type ArtworkType = "vector" | "line" | "combination" | "photo" | "blackWhite";
export type CheckStatus = "pass" | "warn" | "fail" | "input" | "na" | "screening" | "observed";
export type EvidenceType = "observed" | "computed" | "filename" | "author-entered" | "screening" | "manual";
export type JournalSource = { label: string; url: string };
export type WidthRule =
  | { kind: "bands"; optionsMm: number[]; rangesMm?: [number, number][]; label: string }
  | { kind: "range"; minimumMm: number; maximumMm: number; label: string }
  | { kind: "minimum"; minimumMm: number; label: string }
  | { kind: "maximum"; maximumMm: number; label: string }
  | { kind: "manual"; label: string };
export type ResolutionRule = { applicable: boolean; minimumDpi?: number; maximumDpi?: number; label: string };
export type ArtworkRule = { resolution: ResolutionRule; formats: string[]; formatLabel: string; manualChecks: string[] };
export type Journal = {
  id: string;
  name: string;
  stage: string;
  defaultWidthMm: number;
  maxHeightMm: number | null;
  heightIsRecommendation?: boolean;
  widthIsRecommendation?: boolean;
  widthRule: WidthRule;
  artwork: Record<ArtworkType, ArtworkRule>;
  colorMode: string;
  typography: string;
  note: string;
  verified: boolean;
  sources: JournalSource[];
  sourceChecked?: string;
};
export type PaletteColor = [number, number, number];
export type VectorInspection = { kind: "svg"; hasVectorElements: boolean; hasEditableText: boolean; hasEmbeddedRaster: boolean; hasScripts: boolean; hasExternalReferences: boolean };
export type CheckResult = {
  id: string;
  label: string;
  status: CheckStatus;
  value: string;
  detail: string;
  action: string;
  scope: "file" | "source";
  evidence: EvidenceType;
};

const manual = (resolution: ResolutionRule, formats: string[], formatLabel: string, manualChecks: string[]): ArtworkRule => ({ resolution, formats, formatLabel, manualChecks });
const vector = (formats: string[], formatLabel: string, manualChecks: string[]): ArtworkRule => manual({ applicable: false, label: "Vector elements are not assessed by raster DPI" }, formats, formatLabel, manualChecks);

export const ARTWORK_LABELS: Record<ArtworkType, string> = {
  vector: "Vector artwork",
  line: "Raster line art",
  combination: "Mixed vector/raster artwork",
  photo: "Continuous-tone colour/grayscale image",
  blackWhite: "Black-and-white raster image (not line art)",
};

export const JOURNALS: Journal[] = [
  {
    id: "nature",
    name: "Nature · final production",
    stage: "Accepted-in-principle / final production",
    defaultWidthMm: 89,
    maxHeightMm: 170,
    widthIsRecommendation: true,
    widthRule: { kind: "bands", optionsMm: [89, 183], rangesMm: [[120, 136]], label: "89 mm or 183 mm; 120–136 mm is allowed where needed" },
    artwork: {
      vector: vector(["ai", "ps", "eps", "pdf", "svg"], "Editable AI, EPS, PDF, plain SVG, or PS", ["Keep text, lines, arrows, and scale bars editable", "Embed fonts; do not outline text"]),
      line: vector(["ai", "ps", "eps", "pdf", "svg"], "Do not rasterize line art; supply editable AI, EPS, PDF, plain SVG, or PS", ["Confirm the production file is genuinely vector"]),
      combination: vector(["ai", "ps", "eps", "pdf", "svg"], "Editable AI, EPS, PDF, plain SVG, or PS; embedded images remain high resolution", ["Inspect each embedded raster panel at final size"]),
      photo: manual({ applicable: true, minimumDpi: 300, label: "At least 300 dpi at final size; the final-submission page describes 300–600 dpi preparation" }, ["psd", "tif", "tiff", "jpg", "jpeg"], "Layered PSD or TIFF preferred; high-quality JPEG may be accepted", ["Keep scale bars and labels on editable layers"]),
      blackWhite: manual({ applicable: true, minimumDpi: 300, label: "At least 300 dpi at final size; the final-submission page describes 300–600 dpi preparation" }, ["psd", "tif", "tiff", "jpg", "jpeg"], "Layered PSD or TIFF preferred; high-quality JPEG may be accepted", ["Keep scale bars and labels on editable layers"]),
    },
    colorMode: "Supply RGB; Nature production converts print artwork to CMYK",
    typography: "Arial or Helvetica, editable 5–7 pt text; 8 pt bold lowercase panel labels; 0.25–1 pt strokes",
    note: "Final-production profile. Nature's general figure guide prefers editable PDF/EPS, while the journal's final-submission instructions also permit content-specific raster formats; the rules here preserve that distinction.",
    verified: true,
    sources: [
      { label: "Nature final submission", url: "https://www.nature.com/nature/for-authors/final-submission" },
      { label: "Nature figure specifications", url: "https://research-figure-guide.nature.com/figures/preparing-figures-our-specifications/" },
      { label: "Nature figure building and export", url: "https://research-figure-guide.nature.com/figures/building-and-exporting-figure-panels/" },
    ],
    sourceChecked: "2026-08-07",
  },
  {
    id: "cell",
    name: "Cell · final production",
    stage: "Final production for ordinary research/review figures",
    defaultWidthMm: 85,
    maxHeightMm: 200,
    heightIsRecommendation: true,
    widthIsRecommendation: true,
    widthRule: { kind: "maximum", maximumMm: 174, label: "Maximum widths are 85, 114, or 174 mm by layout; 174 mm is the overall maximum" },
    artwork: {
      vector: vector(["tif", "tiff", "pdf", "eps", "jpg", "jpeg", "cdx"], "TIFF or PDF preferred; EPS, JPEG, and CDX accepted", ["Flatten ordinary final artwork to one layer", "Embed fonts and placed components"]),
      line: manual({ applicable: true, minimumDpi: 1000, label: "At least 1,000 dpi for raster line art" }, ["tif", "tiff", "pdf", "eps", "jpg", "jpeg", "cdx"], "TIFF or PDF preferred; EPS, JPEG, and CDX accepted", ["Flatten ordinary final artwork to one layer"]),
      combination: manual({ applicable: true, minimumDpi: 300, label: "At least 300 dpi for colour/grayscale content; inspect line elements separately" }, ["tif", "tiff", "pdf", "eps", "jpg", "jpeg", "cdx"], "TIFF or PDF preferred; EPS, JPEG, and CDX accepted", ["Inspect line elements separately", "Flatten ordinary final artwork to one layer"]),
      photo: manual({ applicable: true, minimumDpi: 300, label: "At least 300 dpi for colour or grayscale" }, ["tif", "tiff", "pdf", "eps", "jpg", "jpeg", "cdx"], "TIFF or PDF preferred; EPS, JPEG, and CDX accepted", ["Flatten ordinary final artwork to one layer"]),
      blackWhite: manual({ applicable: true, minimumDpi: 500, label: "At least 500 dpi for black-and-white figures" }, ["tif", "tiff", "pdf", "eps", "jpg", "jpeg", "cdx"], "TIFF or PDF preferred; EPS, JPEG, and CDX accepted", ["Flatten ordinary final artwork to one layer"]),
    },
    colorMode: "RGB; avoid red and green together",
    typography: "Arial, approximately 6–8 pt; 0.5–1.5 pt strokes; capital panel letters",
    note: "Final-production profile for ordinary Cell figures. The 165 × 200 mm overall size is a recommendation, not a hard acceptance limit. Leading Edge artwork has separate source-file exceptions.",
    verified: true,
    sources: [
      { label: "Cell Press figure guidelines", url: "https://www.cell.com/information-for-authors/figure-guidelines" },
      { label: "Cell final submission", url: "https://www.cell.com/cell/information-for-authors/final-submission" },
    ],
    sourceChecked: "2026-08-07",
  },
  {
    id: "plos",
    name: "PLOS Biology · acceptance-ready figures",
    stage: "Minor revision / acceptance-ready main figures",
    defaultWidthMm: 132,
    maxHeightMm: 222.3,
    widthRule: { kind: "range", minimumMm: 66.8, maximumMm: 190.5, label: "66.8–190.5 mm; 132 mm is a text-column alignment recommendation" },
    artwork: {
      vector: manual({ applicable: false, label: "EPS vector content is not assessed by raster DPI" }, ["eps"], "EPS (or flattened TIFF)", ["Embed EPS fonts or convert them to outlines", "One page per figure"]),
      line: manual({ applicable: true, minimumDpi: 300, maximumDpi: 600, label: "300–600 dpi; 600 is recommended for dense figures" }, ["tif", "tiff", "eps"], "TIFF or EPS only", ["TIFF: flatten, use LZW compression, remove alpha channels", "One page; file size ≤10 MB"]),
      combination: manual({ applicable: true, minimumDpi: 300, maximumDpi: 600, label: "300–600 dpi; 600 is recommended for dense figures" }, ["tif", "tiff", "eps"], "TIFF or EPS only", ["The lowest-resolution element controls quality", "TIFF: flatten, LZW, no alpha channels"]),
      photo: manual({ applicable: true, minimumDpi: 300, maximumDpi: 600, label: "300–600 dpi at submitted dimensions" }, ["tif", "tiff", "eps"], "TIFF or EPS only", ["TIFF: flatten, use LZW compression, remove alpha channels"]),
      blackWhite: manual({ applicable: true, minimumDpi: 300, maximumDpi: 600, label: "300–600 dpi at submitted dimensions" }, ["tif", "tiff", "eps"], "TIFF or EPS only", ["TIFF: flatten, use LZW compression, remove alpha channels"]),
    },
    colorMode: "RGB (8 bit/channel) or grayscale",
    typography: "Arial, Times, or Symbol only, 8–12 pt",
    note: "PLOS technical specifications must be met before formal acceptance and are encouraged at minor revision. They are not an initial embedded-manuscript format gate.",
    verified: true,
    sources: [{ label: "PLOS Biology figure requirements", url: "https://journals.plos.org/plosbiology/s/figures" }],
    sourceChecked: "2026-08-07",
  },
  {
    id: "science",
    name: "Science (flagship) · revised figures",
    stage: "Revised manuscript / production figures",
    defaultWidthMm: 57,
    maxHeightMm: null,
    widthIsRecommendation: true,
    widthRule: { kind: "bands", optionsMm: [57, 121, 184], label: "57, 121, or 184 mm for one-, two-, or three-column width" },
    artwork: {
      vector: vector(["pdf", "eps", "ai"], "Vector diagrams: PDF, EPS, or AI", ["Confirm text remains editable and fonts are embedded"]),
      line: vector(["pdf", "eps", "ai"], "Line diagrams should remain vector PDF, EPS, or AI", ["Do not substitute a raster preview for the vector production file"]),
      combination: manual({ applicable: true, minimumDpi: 300, label: "Embedded raster content at least 300 dpi; higher preferred for line art" }, ["pdf", "eps"], "Mixed vector/raster artwork: PDF or EPS", ["Inspect every embedded raster element at final size"]),
      photo: manual({ applicable: true, minimumDpi: 300, label: "At least 300 dpi at final size" }, ["tif", "tiff"], "Photographs and raster artwork: TIFF", ["Do not upsample"]),
      blackWhite: manual({ applicable: true, minimumDpi: 300, label: "At least 300 dpi; higher preferred for line art" }, ["tif", "tiff"], "Raster artwork: TIFF", ["Do not upsample"]),
    },
    colorMode: "Not specified in the cited current Science instructions; confirm manually",
    typography: "Sans-serif where possible; Helvetica preferred; about 7 pt, never below 5 pt; symbols ≥6 pt; lines ≥0.5 pt; panel labels 10 pt bold uppercase",
    note: "Flagship Science revised-production profile. Initial manuscript figures are more flexible, and other Science-family journals publish separate instructions.",
    verified: true,
    sources: [
      { label: "Science revised manuscript instructions", url: "https://www.science.org/content/page/instructions-preparing-revised-manuscript" },
      { label: "Science Guide to Preparing Figures", url: "https://www.science.org/cms/asset/62583409-a188-466e-8cc0-6fb5f083bbff/author_prep_guide_2025.pdf" },
    ],
    sourceChecked: "2026-08-07",
  },
  {
    id: "elife",
    name: "eLife · submission figures",
    stage: "Submission / Reviewed Preprint figures",
    defaultWidthMm: 100,
    maxHeightMm: null,
    widthRule: { kind: "minimum", minimumMm: 100, label: "At least 100 mm; use 200 mm for a full-page-equivalent figure" },
    artwork: {
      vector: vector(["eps", "ai", "pdf"], "EPS, AI, or vector PDF", ["PDF must be vector", "One page per figure; minimize whitespace"]),
      line: manual({ applicable: true, minimumDpi: 300, label: "At least 300 dpi at 100 mm or wider" }, ["tif", "tiff", "jpg", "jpeg", "eps", "ai", "pdf"], "TIFF, JPG, EPS, AI, or vector PDF", ["TIFF must be 8-bit", "PDF must be vector"]),
      combination: manual({ applicable: true, minimumDpi: 300, label: "At least 300 dpi at 100 mm or wider" }, ["tif", "tiff", "jpg", "jpeg", "eps", "ai", "pdf"], "TIFF, JPG, EPS, AI, or vector PDF", ["Inspect embedded raster panels", "One page per figure"]),
      photo: manual({ applicable: true, minimumDpi: 300, label: "At least 300 dpi at 100 mm or wider" }, ["tif", "tiff", "jpg", "jpeg", "eps", "ai", "pdf"], "TIFF, JPG, EPS, AI, or vector PDF", ["TIFF must be 8-bit", "PDF must be vector", "One page per figure"]),
      blackWhite: manual({ applicable: true, minimumDpi: 300, label: "At least 300 dpi at 100 mm or wider" }, ["tif", "tiff", "jpg", "jpeg", "eps", "ai", "pdf"], "TIFF, JPG, EPS, AI, or vector PDF", ["TIFF must be 8-bit", "PDF must be vector", "One page per figure"]),
    },
    colorMode: "RGB",
    typography: "No publisher-specified font family or point-size range in the submission guide; confirm legibility",
    note: "Submission / Reviewed Preprint profile. The Version of Record checklist has a different format set, including PNG and 16-bit TIFF; those rules are intentionally not merged here.",
    verified: true,
    sources: [{ label: "eLife Author Guide", url: "https://elife-rp.msubmit.net/html/elife-rp_author_instructions.html" }],
    sourceChecked: "2026-08-07",
  },
  {
    id: "generic",
    name: "Generic / Other · no publisher verdict",
    stage: "Exploratory planning only",
    defaultWidthMm: 90,
    maxHeightMm: null,
    widthRule: { kind: "manual", label: "Enter the intended width and confirm it with the target publisher" },
    artwork: Object.fromEntries((Object.keys(ARTWORK_LABELS) as ArtworkType[]).map((type) => [type, manual({ applicable: false, label: "No publisher resolution rule encoded" }, [], "No publisher format rule encoded", ["No publisher rule is encoded"])])) as Record<ArtworkType, ArtworkRule>,
    colorMode: "Confirm with the target publisher",
    typography: "Confirm with the target publisher",
    note: "No publisher rules are encoded. This profile never produces a publisher-compliance verdict.",
    verified: false,
    sources: [],
  },
];

export function getExtension(name: string) { return name.split(".").pop()?.toLowerCase() ?? ""; }
export function effectiveDpi(pixelWidth: number, widthMm: number) { return pixelWidth / (widthMm / 25.4); }

function widthMatches(widthMm: number, rule: WidthRule) {
  if (rule.kind === "range") return widthMm >= rule.minimumMm && widthMm <= rule.maximumMm;
  if (rule.kind === "minimum") return widthMm >= rule.minimumMm;
  if (rule.kind === "maximum") return widthMm <= rule.maximumMm;
  if (rule.kind === "manual") return false;
  const exact = rule.optionsMm.some((value) => widthMm === value);
  const ranged = rule.rangesMm?.some(([minimum, maximum]) => widthMm >= minimum && widthMm <= maximum) ?? false;
  return exact || ranged;
}

export function buildChecks(args: { pixelWidth: number; pixelHeight: number; fileName: string; widthMm: number | null; journal: Journal; artworkType: ArtworkType | null; colorRisk: number | null; fileRole?: "preview" | "candidate"; confirmed?: string[]; vectorInspection?: VectorInspection; colorProfile?: ColorProfile }): CheckResult[] {
  const { pixelWidth, pixelHeight, fileName, widthMm, journal, artworkType, colorRisk, fileRole = "preview", confirmed = [], vectorInspection, colorProfile } = args;
  const rule = journal.artwork[artworkType ?? "combination"];
  const validConfirmed = confirmed.filter((key) => key === "integrity" || (artworkType !== null && (key !== "fonts" || widthMm !== null)));
  const dpi = widthMm ? effectiveDpi(pixelWidth, widthMm) : null;
  const ext = getExtension(fileName);
  const generic = !journal.verified;
  const widthStatus: CheckStatus = widthMm === null ? "input" : generic || journal.widthRule.kind === "manual" ? "warn" : journal.widthIsRecommendation ? journal.widthRule.kind === "maximum" ? widthMatches(widthMm, journal.widthRule) ? "warn" : "fail" : widthMatches(widthMm, journal.widthRule) ? "pass" : "warn" : widthMatches(widthMm, journal.widthRule) ? "pass" : "fail";
  const dpiStatus: CheckStatus = artworkType === null ? "input" : !rule.resolution.applicable ? "na" : dpi === null ? "input" : generic ? "warn" : dpi < (rule.resolution.minimumDpi ?? 0) || (rule.resolution.maximumDpi !== undefined && dpi > rule.resolution.maximumDpi) ? "fail" : "pass";
  const extensionListed = rule.formats.includes(ext);
  const natureConflict = journal.id === "nature" && (artworkType === "photo" || artworkType === "blackWhite");
  const formatStatus: CheckStatus = artworkType === null ? "input" : fileRole === "preview" || generic ? "warn" : natureConflict && extensionListed ? "warn" : extensionListed ? "pass" : "fail";
  const heightMm = widthMm ? (widthMm * pixelHeight) / pixelWidth : null;
  const heightAbove = Boolean(heightMm && journal.maxHeightMm && heightMm > journal.maxHeightMm);
  const heightStatus: CheckStatus = widthMm === null ? "input" : journal.heightIsRecommendation && heightAbove ? "warn" : heightAbove ? "fail" : "pass";
  const screeningValue = colorRisk === null ? "Insufficient sampled colour data" : "Simulation generated for manual inspection";
  const svgStructurePasses = Boolean(vectorInspection?.hasVectorElements && !vectorInspection.hasScripts && !vectorInspection.hasExternalReferences);
  const profileValue = colorProfile?.kind === "icc" ? `Embedded ICC profile · ${colorProfile.space}`
    : colorProfile?.kind === "srgb" ? "Declared sRGB (PNG tag)"
    : colorProfile?.kind === "untagged" ? "No ICC profile or explicit sRGB tag found"
    : colorProfile?.kind === "unreadable" ? "Profile metadata could not be read"
    : "Profile detection unavailable for this file";
  const profileObserved = colorProfile?.kind === "icc" || colorProfile?.kind === "srgb";
  return [
    { id: "pixels", label: "Pixel dimensions", status: "observed", value: `${pixelWidth} × ${pixelHeight} px`, detail: "Read from the browser-decoded raster upload; this is evidence, not a publisher rule.", action: "Use with the author-entered placement width to compute effective DPI.", scope: "file", evidence: "observed" },
    { id: "width", label: "Intended placement width", status: widthStatus, value: widthMm === null ? "Not entered" : `${widthMm} mm (author-entered)`, detail: journal.widthRule.label, action: widthStatus === "pass" ? "The entered width matches the encoded publisher rule." : journal.widthIsRecommendation ? "Review the entered width against the publisher's recommended layout and article type; no hard verdict is applied." : generic ? "Confirm the intended width in the target journal's current instructions." : "Choose a width permitted by the linked publisher guidance.", scope: "file", evidence: "author-entered" },
    { id: "resolution", label: "Effective raster resolution", status: dpiStatus, value: dpi === null ? "Needs intended width" : `${Math.round(dpi)} effective dpi`, detail: rule.resolution.label, action: !rule.resolution.applicable ? "Review the real vector production file and any embedded raster panels; this raster preview cannot establish vector quality." : dpiStatus === "pass" ? "The computed raster resolution meets the encoded range." : dpi === null ? "Enter the intended placement width." : "Re-export from source at the published resolution; do not upsample a low-resolution image.", scope: "file", evidence: "computed" },
    ...(journal.maxHeightMm ? [{ id: "height", label: journal.heightIsRecommendation ? "Recommended overall height" : "Figure height", status: heightStatus, value: heightMm === null ? "Needs intended width" : `${Math.round(heightMm)} mm estimated`, detail: `${journal.heightIsRecommendation ? "Publisher recommendation" : "Published maximum"}: ${journal.maxHeightMm} mm`, action: heightAbove ? `Reduce the estimated height to ${journal.maxHeightMm} mm or review the layout with the journal.` : "The estimated height is within the encoded guidance.", scope: "file" as const, evidence: "computed" as const }] : []),
    { id: "format", label: "Filename extension", status: formatStatus, value: ext ? `.${ext} (${fileRole === "candidate" ? "candidate file" : "preview"}; filename only)` : "Unknown", detail: natureConflict ? `${rule.formatLabel}. Official Nature pages differ on raster production formats, so manual confirmation is required.` : rule.formatLabel, action: formatStatus === "pass" ? "The candidate file's extension is listed, but structure and content still require source-file inspection." : fileRole === "preview" ? `This is marked as a preview. Compare the separate candidate production file with: ${rule.formatLabel}.` : generic || natureConflict ? "Confirm the controlling instructions and production-file structure manually." : "The candidate file extension is not listed for this stage and artwork class.", scope: "file", evidence: "filename" },
    ...(vectorInspection ? [{ id: "vector-structure", label: "SVG vector structure", status: svgStructurePasses ? "pass" as const : "fail" as const, value: `${vectorInspection.hasVectorElements ? "Vector elements found" : "No vector elements found"}; ${vectorInspection.hasEditableText ? "editable text found" : "no editable text found"}; ${vectorInspection.hasEmbeddedRaster ? "embedded raster present" : "no embedded raster"}`, detail: "Parsed from the local SVG document. Scripts and unresolved external references are not acceptable for this self-contained candidate.", action: svgStructurePasses ? "The SVG is self-contained at the inspected structural level. Confirm fonts, appearance, and scientific content in the source artwork." : "Remove scripts/external references and retain editable vector elements in a plain, self-contained SVG.", scope: "file" as const, evidence: "observed" as const }] : []),
    { id: "color", label: "Colour-accessibility screening", status: "screening", value: screeningValue, detail: "Automated, unvalidated visualization of sampled dominant colours only; no threshold or publisher verdict is applied.", action: "Inspect the complete figure for semantic colour pairs, contrast, grayscale legibility, and redundant labels or symbols.", scope: "file", evidence: "screening" },
    ...(colorProfile ? [{ id: "embedded-color-profile", label: "Uploaded file color profile", status: profileObserved ? "observed" as const : "warn" as const, value: profileValue, detail: "Metadata in the uploaded file", action: "Check the journal guidance against the production export. This reading does not validate the ICC profile or a different file.", scope: "file" as const, evidence: "observed" as const }] : []),
    { id: "production", label: "Production-file requirements", status: validConfirmed.includes("production") ? "pass" : "warn", value: validConfirmed.includes("production") ? "Author confirmed" : "Not established from upload", detail: artworkType === null ? "Select the artwork class before applying production-file requirements." : rule.manualChecks.join("; "), action: artworkType === null ? "Select the artwork class first." : rule.manualChecks.join(". ") + ".", scope: "source", evidence: "manual" },
    { id: "color-mode", label: "Colour mode and profile", status: validConfirmed.includes("colorprofile") ? "pass" : "warn", value: validConfirmed.includes("colorprofile") ? "Author confirmed" : "Production file requires review", detail: journal.colorMode, action: `Confirm in the production file: ${journal.colorMode}.`, scope: "source", evidence: "manual" },
    { id: "typography", label: "Typography and strokes", status: validConfirmed.includes("fonts") ? "pass" : "warn", value: validConfirmed.includes("fonts") ? "Author confirmed" : "Not readable from this preview", detail: journal.typography, action: `Inspect the source at final size: ${journal.typography}.`, scope: "source", evidence: "manual" },
    { id: "integrity", label: "Scientific image integrity", status: validConfirmed.includes("integrity") ? "pass" : "warn", value: validConfirmed.includes("integrity") ? "Author confirmed" : "Author / editorial review", detail: "Automated preflight cannot prove faithful representation or detect every undisclosed manipulation.", action: "Confirm source data are faithfully represented, processing is consistent and disclosed, and any splices are clearly marked.", scope: "source", evidence: "manual" },
  ];
}

export type ReadinessSummary = { blockers: number; reviews: number; aligned: number; sourceReviews: number; inputs: number; screenings: number };
export function summarizeChecks(checks: CheckResult[]): ReadinessSummary {
  const fileChecks = checks.filter((check) => check.scope === "file");
  return { blockers: fileChecks.filter((check) => check.status === "fail").length, reviews: fileChecks.filter((check) => check.status === "warn").length, aligned: fileChecks.filter((check) => check.status === "pass").length, sourceReviews: checks.filter((check) => check.scope === "source" && check.status !== "pass").length, inputs: fileChecks.filter((check) => check.status === "input").length, screenings: fileChecks.filter((check) => check.status === "screening").length };
}
export function prioritizeChecks(checks: CheckResult[]) {
  const rank = (check: CheckResult) => check.scope === "file" && check.status === "fail" ? 0 : check.status === "input" ? 1 : check.scope === "file" && (check.status === "warn" || check.status === "screening") ? 2 : check.scope === "source" && check.status !== "pass" ? 3 : 4;
  return [...checks].sort((a, b) => rank(a) - rank(b));
}

const CVD = { deuteranopia: [0.625, 0.375, 0, 0.7, 0.3, 0, 0, 0.3, 0.7], protanopia: [0.567, 0.433, 0, 0.558, 0.442, 0, 0, 0.242, 0.758] } as const;
export type Simulation = keyof typeof CVD;
export function simulateColor([r, g, b]: PaletteColor, type: Simulation): PaletteColor { const m = CVD[type]; const clamp = (value: number) => Math.max(0, Math.min(255, Math.round(value))); return [clamp(m[0] * r + m[1] * g + m[2] * b), clamp(m[3] * r + m[4] * g + m[5] * b), clamp(m[6] * r + m[7] * g + m[8] * b)]; }
function distance(a: PaletteColor, b: PaletteColor) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
export function findColorRisk(colors: PaletteColor[]) { let worst: number | null = null; for (let i = 0; i < colors.length; i += 1) for (let j = i + 1; j < colors.length; j += 1) { const original = distance(colors[i], colors[j]); if (original < 100) continue; for (const type of ["deuteranopia", "protanopia"] as const) { const loss = 1 - distance(simulateColor(colors[i], type), simulateColor(colors[j], type)) / original; if (worst === null || loss > worst) worst = loss; } } return worst; }
export function extractPalette(data: Uint8ClampedArray, limit = 6): PaletteColor[] { const buckets = new Map<string, number>(); for (let index = 0; index < data.length; index += 4) { const r = Math.min(255, Math.round(data[index] / 24) * 24); const g = Math.min(255, Math.round(data[index + 1] / 24) * 24); const b = Math.min(255, Math.round(data[index + 2] / 24) * 24); if ((r > 232 && g > 232 && b > 232) || (r < 18 && g < 18 && b < 18)) continue; const key = `${r},${g},${b}`; buckets.set(key, (buckets.get(key) ?? 0) + 1); } return [...buckets.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([key]) => key.split(",").map(Number) as PaletteColor); }
