export type FigureType = "diagram" | "photo";
export type CheckStatus = "pass" | "warn" | "fail";
export type JournalSource = { label: string; url: string };
export type WidthRule = { kind: "options"; optionsMm: number[]; label: string } | { kind: "minimum"; minimumMm: number; label: string } | { kind: "manual"; label: string };
export type Journal = {
  id: string;
  name: string;
  columnWidthMm: number;
  fullWidthMm: number;
  maxHeightMm: number | null;
  widthRule: WidthRule;
  dpi: Record<FigureType, number>;
  formats: string[];
  formatNote: string;
  dpiNote: string;
  colorMode: string;
  font: string;
  note: string;
  verified: boolean;
  sources: JournalSource[];
  sourceChecked?: string;
};
export type PaletteColor = [number, number, number];
export type CheckResult = { id: string; label: string; status: CheckStatus; value: string; detail: string; action: string; scope: "file" | "source" };

export const JOURNALS: Journal[] = [
  {
    id: "nature",
    name: "Nature · production figure (verified)",
    columnWidthMm: 89,
    fullWidthMm: 183,
    maxHeightMm: 170,
    widthRule: {
      kind: "options",
      optionsMm: [89, 183],
      label: "89 mm single column or 183 mm full width",
    },
    dpi: { diagram: 450, photo: 300 },
    formats: ["ai", "eps", "pdf"],
    formatNote: "Editable AI, EPS, or PDF production artwork.",
    dpiNote: "Current Nature guidance targets 450 dpi for highest-quality exports; photographic content must be at least 300 dpi at intended size.",
    colorMode: "RGB recommended; CMYK is allowed for print control",
    font: "Editable Arial or Helvetica, 5–7 pt at final size",
    note: "Verified official production profile. Initial submission is more flexible; this profile does not guarantee acceptance.",
    verified: true,
    sources: [
      {
        label: "Nature Research Figure Guide",
        url: "https://research-figure-guide.nature.com/figures/preparing-figures-our-specifications/",
      },
    ],
    sourceChecked: "2026-08-07",
  },
  {
    id: "cell",
    name: "Cell Press / Cell · final figures (verified)",
    columnWidthMm: 85,
    fullWidthMm: 174,
    maxHeightMm: 200,
    widthRule: {
      kind: "options",
      optionsMm: [85, 114, 174],
      label: "85 mm one column, 114 mm 1.5 columns, or 174 mm full width",
    },
    dpi: { diagram: 1000, photo: 300 },
    formats: ["tif", "tiff", "pdf", "eps", "jpg", "jpeg"],
    formatNote: "TIFF or PDF preferred; EPS and JPEG are accepted. PNG is not listed for production.",
    dpiNote: "At final size: 1,000 dpi for line art, 500 dpi for combination art, and 300 dpi for colour or grayscale images.",
    colorMode: "RGB",
    font: "Arial only, 6–8 pt; 0.5–1.5 pt strokes at final size",
    note: "Verified final-production profile. Cell's final-submission instructions incorporate the publisher-wide Cell Press figure guide; initial peer-review files are more flexible.",
    verified: true,
    sources: [
      {
        label: "Cell Press figure guidelines",
        url: "https://www.cell.com/information-for-authors/figure-guidelines",
      },
      {
        label: "Cell final submission",
        url: "https://www.cell.com/cell/information-for-authors/final-submission#main-figures",
      },
    ],
    sourceChecked: "2026-08-07",
  },
  {
    id: "plos",
    name: "PLOS · figure file (verified)",
    columnWidthMm: 132,
    fullWidthMm: 190.5,
    maxHeightMm: 222.3,
    widthRule: {
      kind: "options",
      optionsMm: [132, 190.5],
      label: "132 mm intermediate width or 190.5 mm full width",
    },
    dpi: { diagram: 600, photo: 300 },
    formats: ["tif", "tiff", "eps"],
    formatNote: "TIFF or EPS figure files.",
    dpiNote: "PLOS specifies 300–600 dpi at intended dimensions; use 600 dpi for dense figures or diagrams and at least 300 dpi for photographic content.",
    colorMode: "RGB (8 bit/channel) or grayscale",
    font: "Arial, Times, or Symbol, 8–12 pt",
    note: "Verified against current PLOS Biology figure requirements. Individual PLOS journals can add instructions; confirm at submission.",
    verified: true,
    sources: [
      {
        label: "PLOS figure requirements",
        url: "https://journals.plos.org/plosbiology/s/figures",
      },
    ],
    sourceChecked: "2026-08-07",
  },
  {
    id: "science",
    name: "Science (flagship) · revised figures (verified)",
    columnWidthMm: 57,
    fullWidthMm: 184,
    maxHeightMm: null,
    widthRule: {
      kind: "options",
      optionsMm: [57, 121, 184],
      label: "57 mm, 121 mm, or 184 mm for one-, two-, or three-column width",
    },
    dpi: { diagram: 300, photo: 300 },
    formats: ["pdf", "eps", "ai", "tif", "tiff"],
    formatNote: "Vector diagrams: PDF, EPS, or AI; raster diagrams and photographs: TIFF; mixed vector/raster photographs: PDF or EPS.",
    dpiNote: "300 dpi minimum at final size for raster artwork; higher is preferred for line art, and upsampling is not allowed.",
    colorMode: "RGB for full-colour artwork",
    font: "Helvetica preferred (Arial accepted), about 7 pt and never below 5 pt; 0.5 pt minimum lines",
    note: "Verified for the flagship Science journal. Initial submissions may embed 300 dpi figures; these format rules are for revised production files. Other Science-family titles publish separate instructions.",
    verified: true,
    sources: [
      {
        label: "Science initial manuscript instructions",
        url: "https://www.science.org/content/page/instructions-preparing-initial-manuscript",
      },
      {
        label: "Science revised manuscript instructions",
        url: "https://www.science.org/content/page/instructions-preparing-revised-manuscript",
      },
      {
        label: "Science Guide to Preparing Figures",
        url: "https://www.science.org/cms/asset/62583409-a188-466e-8cc0-6fb5f083bbff/author_prep_guide_2025.pdf",
      },
    ],
    sourceChecked: "2026-08-07",
  },
  {
    id: "elife",
    name: "eLife · submission figures (verified)",
    columnWidthMm: 100,
    fullWidthMm: 200,
    maxHeightMm: null,
    widthRule: {
      kind: "minimum",
      minimumMm: 100,
      label: "At least 100 mm wide; 200 mm for a full-page figure",
    },
    dpi: { diagram: 300, photo: 300 },
    formats: ["tif", "tiff", "jpg", "jpeg", "eps", "ai", "pdf"],
    formatNote: "TIFF (8-bit), JPG, EPS, AI, or vector PDF. The separate Version of Record checklist allows additional formats.",
    dpiNote: "Minimum 300 dpi at 100 mm or wider; full-page figures must remain 300 dpi at 200 mm.",
    colorMode: "RGB",
    font: "No family or point size specified; confirm legibility in the source artwork",
    note: "Verified against eLife's current submission guide. The Version of Record checklist allows a wider, stage-specific format set, so this profile does not merge those conflicting format rules.",
    verified: true,
    sources: [
      {
        label: "eLife Author Guide",
        url: "https://elife-rp.msubmit.net/html/elife-rp_author_instructions.html",
      },
      {
        label: "eLife Version of Record checklist",
        url: "https://elife-cdn.s3.amazonaws.com/xpub/guides/VOR_checklist.docx",
      },
    ],
    sourceChecked: "2026-08-07",
  },
  {
    id: "generic",
    name: "Generic / Other · planning baseline",
    columnWidthMm: 90,
    fullWidthMm: 185,
    maxHeightMm: null,
    widthRule: {
      kind: "manual",
      label: "90 mm planning width or 185 mm full width; confirm with the target publisher",
    },
    dpi: { diagram: 600, photo: 300 },
    formats: ["tif", "tiff", "png", "pdf", "jpg", "jpeg"],
    formatNote: "Planning formats: TIFF, PNG, PDF, or JPEG.",
    dpiNote: "Planning baseline supplied for this demo: 600 dpi for line art/diagrams and 300 dpi for colour or halftone images.",
    colorMode: "Confirm RGB/CMYK with the target publisher",
    font: "Confirm family, editability, and final-size range",
    note: "Not a publisher profile. These are supplied generic planning values and must not be treated as a journal's requirements.",
    verified: false,
    sources: [],
  },
];

export function getExtension(name: string) { return name.split(".").pop()?.toLowerCase() ?? ""; }
export function effectiveDpi(pixelWidth: number, widthMm: number) { return pixelWidth / (widthMm / 25.4); }

export function buildChecks(args: { pixelWidth: number; pixelHeight: number; fileName: string; widthMm: number; journal: Journal; figureType: FigureType; colorRisk: number | null }): CheckResult[] {
  const { pixelWidth, pixelHeight, fileName, widthMm, journal, figureType, colorRisk } = args;
  const dpi = effectiveDpi(pixelWidth, widthMm);
  const required = journal.dpi[figureType];
  const usePublisherRules = journal.verified;
  const widthStatus: CheckStatus = journal.widthRule.kind === "manual" ? "warn" : journal.widthRule.kind === "minimum" ? (widthMm >= journal.widthRule.minimumMm ? "pass" : "fail") : journal.widthRule.optionsMm.some((option) => Math.abs(option - widthMm) <= 1) ? "pass" : journal.widthRule.optionsMm.some((option) => Math.abs(option - widthMm) / option <= 0.05) ? "warn" : "fail";
  const dpiStatus: CheckStatus = usePublisherRules ? (dpi >= required ? "pass" : dpi >= required * 0.85 ? "warn" : "fail") : "warn";
  const ext = getExtension(fileName);
  const rasterFallback = ["png", "jpg", "jpeg", "tif", "tiff"].includes(ext);
  const formatStatus: CheckStatus = usePublisherRules ? (journal.formats.includes(ext) ? "pass" : rasterFallback ? "warn" : "fail") : "warn";
  const colorStatus: CheckStatus = colorRisk === null ? "warn" : colorRisk > 0.4 ? "fail" : "pass";
  const heightMm = (widthMm * pixelHeight) / pixelWidth;
  const heightStatus: CheckStatus = journal.maxHeightMm && heightMm > journal.maxHeightMm ? "fail" : "pass";
  return [
    {
      id: "width",
      label: "Placement width",
      status: widthStatus,
      value: `${widthMm} mm`,
      detail: journal.widthRule.label,
      action: journal.widthRule.kind === "manual" ? "Confirm the final width with the target publisher." : widthStatus === "pass" ? "Keep this intended placement width." : journal.widthRule.kind === "minimum" ? `Increase the final width to at least ${journal.widthRule.minimumMm} mm.` : `Choose one of the publisher's target widths: ${journal.widthRule.optionsMm.join(", ")} mm.`,
      scope: "file",
    },
    {
      id: "resolution",
      label: "Resolution at intended size",
      status: dpiStatus,
      value: `${Math.round(dpi)} effective dpi`,
      detail: !usePublisherRules ? `Planning comparison only — ${journal.dpiNote}` : journal.id === "nature" && figureType === "diagram" ? `Raster preview compared with Nature's ${required} dpi export target. This does not prove vector editability.` : journal.dpiNote,
      action: !usePublisherRules ? "Verify the selected publisher's current artwork guidance before changing the source file." : dpiStatus === "pass" ? "Keep these pixel dimensions at the intended placement." : `Export at least ${Math.ceil((widthMm / 25.4) * required).toLocaleString()} px wide, or reduce placement width.`,
      scope: "file",
    },
    ...(journal.maxHeightMm
      ? [
          {
            id: "height",
            label: "Figure height",
            status: heightStatus,
            value: `${Math.round(heightMm)} mm estimated`,
            detail: `Estimated from the file aspect ratio at ${widthMm} mm placement width; profile target is ${journal.maxHeightMm} mm.`,
            action: heightStatus === "pass" ? "Keep the final layout within this height target." : `Reduce the layout height to ${journal.maxHeightMm} mm or less.`,
            scope: "file" as const,
          },
        ]
      : []),
    {
      id: "format",
      label: "Export format",
      status: formatStatus,
      value: ext ? ext.toUpperCase() : "Unknown",
      detail: !usePublisherRules ? `Planning comparison only — ${journal.formatNote}` : journal.id === "nature" ? "Nature prefers editable vector main figures. Raster formats may be accepted in scope-specific cases, but this preview cannot establish that context." : journal.formatNote,
      action: !usePublisherRules ? "Confirm the current publisher format before changing the source artwork." : formatStatus === "pass" ? "Retain editable layers and embedded components." : "Return to the source artwork and create the publisher-requested production file; do not convert the preview in Preflight.",
      scope: "file",
    },
    {
      id: "color",
      label: "Dominant-color separation",
      status: colorStatus,
      value: colorRisk === null ? "Insufficient color data" : colorRisk > 0.4 ? `${Math.round(colorRisk * 100)}% separation loss` : "Separation holds",
      detail: colorRisk !== null && colorRisk > 0.4 ? "A dominant color pair converges in red-green simulations." : "No high-risk dominant pair was detected in this illustrative approximation.",
      action: colorStatus === "fail" ? "Use distinctive hues plus labels, keys, or keylines; do not rely on red and green alone." : "Keep redundant labels or keylines in the final figure.",
      scope: "file",
    },
    {
      id: "editable",
      label: "Editable vector artwork",
      status: "warn",
      value: "Requires source file",
      detail: "A flattened browser preview cannot prove editable layers, text, scale bars, arrows, or embedded components.",
      action: "Open the BioRender or design source and confirm vector editability. Preflight does not control BioRender or convert files.",
      scope: "source",
    },
    {
      id: "color-mode",
      label: "Embedded color space",
      status: "warn",
      value: journal.colorMode,
      detail: "Browser decoding does not reliably expose the production file's embedded profile.",
      action: journal.id === "nature" ? "Confirm RGB or intentional CMYK in the production artwork; Nature recommends RGB and notes that production artwork may be converted to CMYK for print." : journal.verified ? `Confirm ${journal.colorMode} in the production artwork.` : "Confirm the current publisher requirement in the production artwork.",
      scope: "source",
    },
    {
      id: "typography",
      label: "Typography and strokes",
      status: "warn",
      value: journal.font,
      detail: "Font family, embedding, editability, point size, and stroke widths cannot be verified from this preview.",
      action: journal.id === "nature" ? "Confirm editable Arial/Helvetica at 5–7 pt, no outlined text, and 0.25–1 pt strokes at final size." : journal.verified ? `Inspect the source artwork at final size: ${journal.font}.` : "Inspect labels and strokes at final print size against current guidance.",
      scope: "source",
    },
    {
      id: "integrity",
      label: "Image integrity declaration",
      status: "warn",
      value: "Author attestation",
      detail: "Preflight cannot prove faithful representation, detect all splices/duplication, or establish whether generative tools altered scientific content.",
      action: "Confirm source data are faithfully represented, edits are disclosed, and splices are clearly demarcated.",
      scope: "source",
    },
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
