"use client";

import Image from "next/image";
import { useCallback, useMemo, useState } from "react";
import { useDropzone, type FileRejection } from "react-dropzone";
import { AlertTriangle, ArrowRight, BadgeCheck, BookOpen, Check, Download, ExternalLink, FlaskConical, Layers3, Link2, LoaderCircle, Microscope, ScanLine, Share2, ShieldCheck, Sparkles, Trash2, Upload, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { analyzeImage, createSampleFile, type ImageAnalysis } from "@/lib/image-analysis";
import { ARTWORK_LABELS, buildChecks, effectiveDpi, getExtension, JOURNALS, prioritizeChecks, summarizeChecks, type ArtworkType, type CheckResult, type Journal } from "@/lib/preflight";
import { cn } from "@/lib/utils";
import { useDepthHover } from "@/lib/use-depth-hover";

type SourceContext = { diagramType: string; exportMethod: string; sourceReference: string; editableLabels: string };
type FigureRecord = { id: string; fileName: string; analysis: ImageAnalysis; artworkType: ArtworkType | null; widthMm: number | null; fileRole: "preview" | "candidate"; confirmed: string[]; sourceContext?: SourceContext; demoConfirmed?: boolean };
type Phase = "idle" | "analyzing" | "ready" | "error";

const SOURCE_CONFIRMATIONS: Record<string, string> = {
  production: "Production-file structure checked against the selected profile",
  fonts: "Fonts, point sizes, and strokes checked at final size",
  colorprofile: "Colour mode/profile confirmed in the production file",
  integrity: "Scientific image-integrity review completed",
};

function fileChecks(figure: FigureRecord, journalId: string) {
  const journal = JOURNALS.find((item) => item.id === journalId) ?? JOURNALS[0];
  return buildChecks({ pixelWidth: figure.analysis.width, pixelHeight: figure.analysis.height, fileName: figure.fileName, widthMm: figure.widthMm, journal, artworkType: figure.artworkType, colorRisk: figure.analysis.colorRisk, fileRole: figure.fileRole, confirmed: figure.confirmed, vectorInspection: figure.analysis.vectorInspection, colorProfile: figure.analysis.colorProfile }).map((check) => figure.demoConfirmed && check.scope === "source" && check.status === "pass" ? { ...check, value: "Demo confirmation (simulated)", action: `Synthetic demo scenario; this confirmation is simulated. ${check.action}` } : check);
}

function createReport(figures: FigureRecord[], journalId: string) {
  const journal = JOURNALS.find((item) => item.id === journalId) ?? JOURNALS[0];
  const rows = figures.map((figure, index) => {
    const checks = fileChecks(figure, journalId);
    const summary = summarizeChecks(checks);
    const confirmations = figure.confirmed.length ? figure.confirmed.map((item) => escapeHtml(SOURCE_CONFIRMATIONS[item] ?? item)).join("; ") : "None recorded";
    const statusLabel = (check: CheckResult) => check.status === "pass" ? check.evidence === "manual" ? "AUTHOR CONFIRMED" : "MEETS ENCODED CHECK" : check.status === "fail" ? "BELOW / OUTSIDE RULE" : check.status === "input" ? "INPUT REQUIRED" : check.status === "na" ? "NOT APPLICABLE" : check.status === "screening" ? "SCREENING ONLY" : check.status === "observed" ? "OBSERVED ONLY" : "REVIEW";
    return `<section><h2>Figure ${index + 1}: ${escapeHtml(figure.fileName)}</h2><p><b>${summary.blockers} below-rule findings</b> · ${summary.aligned} aligned/confirmed · ${summary.inputs} inputs required · ${summary.reviews + summary.sourceReviews} reviews unresolved</p><p><b>Artwork class:</b> ${figure.artworkType ? escapeHtml(ARTWORK_LABELS[figure.artworkType]) : "Not selected"} · <b>File role:</b> ${figure.fileRole === "candidate" ? "candidate production file" : "raster preview"} · <b>Author-recorded confirmations:</b> ${confirmations}</p><table><thead><tr><th>Finding</th><th>Your evidence</th><th>Compared rule</th><th>Status</th><th>Action</th></tr></thead><tbody>${prioritizeChecks(checks).map((check) => `<tr><td>${escapeHtml(check.label)}<small>${escapeHtml(check.evidence)} evidence · ${check.scope === "file" ? "preflight comparison" : "source/manual review"}</small></td><td>${escapeHtml(check.value)}</td><td>${escapeHtml(check.detail)}</td><td>${statusLabel(check)}</td><td>${escapeHtml(check.action)}</td></tr>`).join("")}</tbody></table></section>`;
  }).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Preflight comparison report</title><style>body{font:14px system-ui;color:#172033;max-width:1000px;margin:40px auto;padding:0 24px}header{border-bottom:3px solid #172033;padding-bottom:20px}h1{margin-bottom:8px}section{margin:32px 0}table{width:100%;border-collapse:collapse}th,td{padding:10px;border:1px solid #d8dee9;text-align:left;vertical-align:top}th{background:#f1f5f9}small{display:block;color:#64748b;margin-top:4px}.notice{background:#fff7ed;padding:14px;border-left:4px solid #f59e0b}@media print{body{margin:0}.notice{break-inside:avoid}section{break-before:page}section:first-of-type{break-before:auto}}</style></head><body><header><p>PREFLIGHT · EVIDENCE-LABELLED COMPARISON</p><h1>${escapeHtml(journal.name)}</h1><p>${escapeHtml(journal.stage)} · rules checked ${escapeHtml(journal.sourceChecked ?? "not source-backed")} · ${figures.length} figures</p></header><p class="notice"><b>Evidence boundary:</b> Pixel dimensions are observed; effective DPI is computed using an author-entered width; extension is filename-inferred; colour is an unvalidated screening signal. Production-file structure and scientific integrity require manual review. This is not certification. ${escapeHtml(journal.note)}</p>${rows}<footer><p>Re-check linked publisher guidance immediately before submission.</p></footer></body></html>`;
}

function escapeHtml(value: string) { return value.replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character] ?? character); }

function UploadZone({ phase, onFiles, onSample, onNatureMatch, onNatureGap }: { phase: Phase; onFiles: (files: File[]) => void; onSample: () => void; onNatureMatch: () => void; onNatureGap: () => void }) {
  const depth = useDepthHover(2);
  const onDrop = useCallback((accepted: File[], rejected: FileRejection[]) => { if (accepted.length) onFiles(accepted); else if (rejected.length) alert("Use SVG, PNG, JPEG, WebP, or browser-supported TIFF files up to 25 MB each."); }, [onFiles]);
  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({ onDrop, noClick: true, noKeyboard: true, maxSize: 25 * 1024 * 1024, accept: { "image/svg+xml": [".svg"], "image/png": [".png"], "image/jpeg": [".jpg", ".jpeg"], "image/webp": [".webp"], "image/tiff": [".tif", ".tiff"] } });
  return <div {...depth} className="depth-surface upload-surface"><div {...getRootProps({ className: cn("artifact upload-artifact relative grid min-h-64 place-items-center p-8 text-center", isDragActive && "is-dragging") })}>
    <input {...getInputProps()} aria-label="Choose scientific figure images" />
    <div><span className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-cyan-300/10 text-cyan-200">{phase === "analyzing" ? <LoaderCircle className="size-5 animate-spin" /> : <ScanLine className="size-5" />}</span><h2 className="text-xl font-semibold">{phase === "analyzing" ? "Inspecting locally…" : "Drop the manuscript figure set"}</h2><p className="mt-2 text-sm text-slate-400">Add one figure or a batch. Plain SVG is supported for editable vector inspection; PDF, AI, EPS, and PS require source-file review.</p><div className="mt-5 flex flex-wrap justify-center gap-2"><Button onClick={open} disabled={phase === "analyzing"} className="bg-cyan-300 text-slate-950 hover:bg-cyan-200"><Upload className="size-4" /> Choose files</Button><Button onClick={onNatureMatch} disabled={phase === "analyzing"} variant="outline" className="border-emerald-500/50 bg-emerald-950/40 text-emerald-100 hover:bg-emerald-900/60 hover:text-white"><Check className="size-4" /> Load Nature match</Button><Button onClick={onNatureGap} disabled={phase === "analyzing"} variant="outline" className="border-amber-500/50 bg-amber-950/30 text-amber-100 hover:bg-amber-900/50 hover:text-white"><AlertTriangle className="size-4" /> Load Nature gap</Button><Button onClick={onSample} disabled={phase === "analyzing"} variant="ghost" className="text-slate-400 hover:bg-slate-800 hover:text-white"><FlaskConical className="size-4" /> Load blank sample</Button></div></div>
  </div></div>;
}

function FigureSculpture() {
  const depth = useDepthHover(9);
  return <div {...depth} className="figure-sculpture depth-surface" aria-label="Illustrative editable figure">
    <div className="figure-sheet sheet-back" aria-hidden="true" />
    <div className="figure-sheet sheet-middle" aria-hidden="true" />
    <div className="figure-sheet sheet-front">
      <div className="sheet-heading"><span>Figure 01</span><span>Vector artwork</span></div>
      <Image src="/sample-assets/nature-editable-vector-sample.svg" alt="Illustrative signalling pathway and response chart" width={336} height={265} priority />
      <div className="sheet-caption"><span className="sheet-dot" />Editable source. Clearer decisions.</div>
    </div>
    <div className="figure-coordinate coordinate-top" aria-hidden="true">89 mm</div>
    <div className="figure-coordinate coordinate-bottom" aria-hidden="true">Source → export → review</div>
  </div>;
}

function GuidedPreExport({ phase, onRun }: { phase: Phase; onRun: () => void }) {
  return <Card data-testid="guided-preexport" className="guided-preexport overflow-hidden border-0 shadow-none"><CardContent className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center"><div><div className="flex flex-wrap items-center gap-2"><Badge>Pre-export concept · Mock</Badge><span className="text-xs font-medium text-blue-700">Not a live BioRender connection</span></div><h2 className="mt-4 text-3xl leading-tight sm:text-4xl">Catch a resolution risk <em>before</em> export.</h2><p className="mt-3 max-w-2xl text-base leading-7 text-slate-600">A raster panel may fall below 300 dpi at one-column width. See the concept flag it, carry mock source context forward, and suggest fixing it in BioRender before export.</p><p className="mt-3 text-xs leading-5 text-slate-500">Projected example only · not journal approval · no artwork is accessed, changed, or converted</p></div><Button size="lg" className="guided-primary pill-action min-w-56" onClick={onRun} disabled={phase === "analyzing"}>{phase === "analyzing" ? <LoaderCircle className="size-4 animate-spin" /> : <Sparkles className="size-4" />} See the 10-second catch <ArrowRight className="size-4" /></Button></CardContent></Card>;
}

function FigureRail({ figures, selectedId, journalId, onSelect, onRemove }: { figures: FigureRecord[]; selectedId?: string; journalId: string; onSelect: (id: string) => void; onRemove: (id: string) => void }) {
  return <Card className="overflow-hidden border-slate-200 shadow-none"><CardHeader className="border-b bg-slate-50/70"><div className="flex items-center justify-between"><div><CardTitle className="text-base">Manuscript set</CardTitle><CardDescription>{figures.length} figure{figures.length === 1 ? "" : "s"} tracked</CardDescription></div><Badge variant="outline">Local</Badge></div></CardHeader><CardContent className="p-2"><div className="space-y-1">{figures.map((figure, index) => { const summary = summarizeChecks(fileChecks(figure, journalId)); return <button key={figure.id} onClick={() => onSelect(figure.id)} className={cn("grid w-full grid-cols-[42px_1fr_auto] items-center gap-3 rounded-lg p-2 text-left transition", selectedId === figure.id ? "bg-slate-900 text-white" : "hover:bg-slate-100")}><span className="grid size-10 place-items-center rounded-md bg-white/10 font-mono text-xs">F{index + 1}</span><span className="min-w-0"><span className="block truncate text-sm font-medium">{figure.fileName}</span><span className={cn("text-xs", selectedId === figure.id ? "text-slate-400" : "text-slate-500")}>{summary.inputs ? `${summary.inputs} inputs required` : summary.blockers ? `${summary.blockers} below rule` : `${summary.reviews + summary.sourceReviews} reviews remain`}</span></span><span className={cn("font-mono text-xs font-semibold", summary.blockers ? "text-red-400" : "text-amber-500")}>{summary.aligned} aligned</span></button>; })}</div>{figures.length > 0 && selectedId && <Button variant="ghost" size="sm" className="mt-2 w-full text-slate-500" onClick={() => onRemove(selectedId)}><Trash2 className="size-4" /> Remove selected</Button>}</CardContent></Card>;
}

function readableFigureName(fileName: string) {
  const name = fileName.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
  return name.charAt(0).toUpperCase() + name.slice(1);
}

function FigureDetails({ figure, onChange }: { figure: FigureRecord; onChange: (changes: Partial<FigureRecord>) => void }) {
  return <Card className="rounded-t-none border-t-0 border-slate-200 shadow-none" data-testid="figure-metadata"><CardContent className="grid gap-3 p-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_190px_150px_130px] xl:items-end"><div className="min-w-0"><p className="font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-primary">Selected figure</p><p className="mt-1 truncate text-sm font-semibold">{readableFigureName(figure.fileName)}</p><p className="mt-0.5 font-mono text-xs text-slate-500">{figure.analysis.width} × {figure.analysis.height} px · {getExtension(figure.fileName).toUpperCase()}</p></div><label className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">Artwork class<select aria-label="Artwork class" className="mt-1 h-8 w-full rounded-md border bg-white px-2 text-sm text-slate-900" value={figure.artworkType ?? ""} onChange={(event) => onChange({ artworkType: event.target.value ? event.target.value as ArtworkType : null, confirmed: [] })}><option value="">Select class…</option>{(Object.entries(ARTWORK_LABELS) as [ArtworkType, string][]).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">Uploaded file role<select aria-label="Uploaded file role" className="mt-1 h-8 w-full rounded-md border bg-white px-2 text-sm text-slate-900" value={figure.fileRole} onChange={(event) => onChange({ fileRole: event.target.value as FigureRecord["fileRole"], confirmed: [] })}><option value="preview">Raster preview</option><option value="candidate">Candidate production file</option></select></label><label className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">Intended width (mm)<input aria-label="Intended width in millimetres" className="mt-1 h-8 w-full rounded-md border bg-white px-2 font-mono text-sm text-slate-900" type="number" min="20" max="300" placeholder="Enter width" value={figure.widthMm ?? ""} onChange={(event) => onChange({ widthMm: event.target.value === "" ? null : Math.max(20, Math.min(300, Number(event.target.value))), confirmed: [] })} /></label></CardContent></Card>;
}

function FigurePreview({ figure }: { figure: FigureRecord }) {
  return <Card className="flex min-h-[220px] min-w-0 flex-1 flex-col overflow-hidden rounded-b-none border-0 shadow-none ring-0" data-testid="figure-preview"><div className="relative min-h-[160px] flex-1 bg-slate-950"><Image src={figure.analysis.previewUrl} alt={`Preview of ${figure.fileName}`} fill unoptimized className="object-contain p-3" /></div><CardContent className="flex min-h-14 items-end p-4"><p className="truncate text-lg font-medium">{readableFigureName(figure.fileName)}</p></CardContent></Card>;
}

function Comparison({ figure, checks, journal }: { figure: FigureRecord; checks: CheckResult[]; journal: Journal }) {
  const currentDpi = figure.widthMm ? Math.round(effectiveDpi(figure.analysis.width, figure.widthMm)) : null;
  const journalVerified = journal.verified;
  const byId = (id: string) => checks.find((check) => check.id === id);
  const resolution = byId("resolution");
  const width = byId("width");
  const format = byId("format");
  const vectorStructure = byId("vector-structure");
  const color = byId("color");
  const colorMode = byId("color-mode");
  const typography = byId("typography");
  const provenPasses = checks.filter((check) => check.scope === "file" && check.status === "pass").length;
  const provenGaps = checks.filter((check) => check.scope === "file" && check.status === "fail").length;
  const rows = [
    {
      label: "Pixel dimensions",
      current: `${figure.analysis.width} × ${figure.analysis.height} px`,
      target: "Observed from decoded raster upload",
      status: "observed" as const,
      why: "Observed evidence; no publisher verdict is implied by dimensions alone.",
    },
    {
      label: "Resolution",
      current: currentDpi === null ? "Needs intended width" : `${currentDpi} dpi`,
      target: figure.artworkType ? journal.artwork[figure.artworkType].resolution.label : "Select the artwork class",
      status: resolution?.status ?? "warn",
      why: resolution?.action ?? "Enter the intended placement width and choose the correct artwork class.",
    },
    {
      label: "Placement width",
      current: figure.widthMm === null ? "Not entered" : `${figure.widthMm} mm (author-entered)`,
      target: journal.widthRule.label,
      status: width?.status ?? "warn",
      why: width?.action ?? "Confirm the final placement width.",
    },
    {
      label: "Filename extension",
      current: getExtension(figure.fileName).toUpperCase() || "Unknown",
      target: format?.detail.replace(/^Accepted formats: /, "") ?? "Confirm format",
      status: format?.status ?? "warn",
      why: format?.action ?? "The extension is filename-inferred; production-file structure is not inspected.",
    },
    ...(vectorStructure ? [{
      label: "SVG vector structure",
      current: vectorStructure.value,
      target: vectorStructure.detail,
      status: vectorStructure.status,
      why: vectorStructure.action,
    }] : []),
    {
      label: "Colour screening",
      current: color?.value ?? "Unknown",
      target: "Manual accessibility review",
      status: color?.status ?? "warn",
      why: "Unvalidated dominant-colour screening only; never a publisher compliance result.",
    },
    ...checks.filter((check) => check.id === "embedded-color-profile").map((profile) => ({
      label: "Uploaded color profile",
      current: profile.value,
      target: colorMode?.detail ?? "Confirm the publisher target",
      status: profile.status,
      why: "Read from the uploaded file. This does not establish the profile of a separate production export.",
    })),
    {
      label: "Color mode",
      current: colorMode?.value ?? "Production file requires review",
      target: colorMode?.detail ?? "Confirm the publisher target",
      status: colorMode?.status ?? "warn",
      why: "Confirm the journal requirements on the production export.",
    },
    {
      label: "Text and editability",
      current: typography?.value ?? "Not readable from this preview",
      target: typography?.detail ?? "Confirm source artwork",
      status: typography?.status ?? "warn",
      why: "Open the original artwork to confirm fonts, strokes, and editable elements.",
    },
  ] as const;
  const statusPresentation = {
    pass: { label: "Meets encoded check", Icon: Check, className: "text-emerald-700" },
    warn: { label: "Manual review", Icon: AlertTriangle, className: "text-amber-700" },
    fail: { label: "Outside encoded rule", Icon: X, className: "text-red-700" },
    input: { label: "Input required", Icon: AlertTriangle, className: "text-amber-700" },
    na: { label: "Not applicable", Icon: Check, className: "text-slate-500" },
    screening: { label: "Screening only", Icon: AlertTriangle, className: "text-slate-600" },
    observed: { label: "Observed only", Icon: ScanLine, className: "text-slate-600" },
  } as const;
  return (
    <Card className="border-slate-200 shadow-none">
      <CardHeader>
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-primary">Preflight comparison</p>
        <CardTitle className="text-lg">Observed, computed, entered, and unresolved evidence</CardTitle>
        {figure.demoConfirmed && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">Green demo scenario: source reviews are pre-confirmed for this synthetic example. Color mode and text/editability confirmations are simulated, not verified from the upload. Colour accessibility remains a screening, and raster DPI is not applicable to vector artwork.</p>}
        <CardDescription>{journalVerified ? `${journal.stage}. A green row means only that the stated encoded check is met; it is not certification.` : "Exploratory planning only. No publisher verdict is produced."}</CardDescription>
      </CardHeader>
      <CardContent className="overflow-x-auto pt-0">
        <div data-testid="comparison-outcome" className={cn("mb-4 rounded-lg border p-3 text-sm", provenGaps ? "border-red-200 bg-red-50 text-red-900" : "border-emerald-200 bg-emerald-50 text-emerald-900")}><b>{provenGaps ? `${provenGaps} encoded check${provenGaps === 1 ? " does" : "s do"} not match` : `${provenPasses} file-based check${provenPasses === 1 ? "" : "s"} align`}.</b> {provenGaps ? "Read the failed row for the exact export change required." : "Only checks established from this file are counted; source-only confirmations remain separate."}</div>
        <table className="w-full min-w-[650px] text-sm">
          <thead>
            <tr className="border-b text-left text-xs uppercase tracking-wide text-slate-500">
              <th className="py-3 pr-3">Check</th>
              <th className="py-3 pr-3">Your export</th>
              <th className="py-3 pr-3">Target</th>
              <th className="py-3 pr-3">Why</th>
              <th className="py-3 text-right">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const presentation = statusPresentation[row.status];
              const Icon = presentation.Icon;
              return (
                <tr key={row.label} className="border-b align-top last:border-0">
                  <th scope="row" className="py-3 pr-3 text-left font-medium">
                    {row.label}
                  </th>
                  <td className="py-3 pr-3 font-mono text-xs">{row.current}</td>
                  <td className="py-3 pr-3 text-slate-600">{row.target}</td>
                  <td className="py-3 pr-3 text-xs leading-5 text-slate-600">{row.why}</td>
                  <td className={cn("py-3 text-right", presentation.className)}>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold" aria-label={presentation.label}>
                      <Icon className="size-4" aria-hidden="true" />
                      {presentation.label}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}

function SourceAware({ figure, onToggle }: { figure: FigureRecord; onToggle: (key: string) => void }) {
  const items = Object.entries(SOURCE_CONFIRMATIONS);
  return <Card className="overflow-hidden border-indigo-200 bg-indigo-50/40 shadow-none"><CardHeader className="border-b border-indigo-100"><div className="flex items-start gap-3"><span className="grid size-9 place-items-center rounded-md bg-indigo-600 text-white"><Layers3 className="size-4" /></span><div><p className="font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-indigo-600">BioRender-adjacent concept · Mock</p><CardTitle className="mt-1 text-lg">Source-aware handoff</CardTitle><CardDescription className="mt-1">A prototype contract for future source metadata—not a live BioRender connection.</CardDescription></div></div></CardHeader><CardContent className="space-y-3 pt-5">{figure.sourceContext && <div data-testid="mock-source-handoff" className="rounded-xl border border-blue-200 bg-white p-4"><div className="flex items-center justify-between gap-3"><p className="text-sm font-semibold">Imported from BioRender (concept)</p><Badge variant="outline">Source confirmation · mock</Badge></div><dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">{[["Diagram type", figure.sourceContext.diagramType], ["Export method", figure.sourceContext.exportMethod], ["Source version / stable reference", figure.sourceContext.sourceReference], ["Editable-label status", figure.sourceContext.editableLabels]].map(([label, value]) => <div key={label}><dt className="text-xs text-slate-500">{label}</dt><dd className="mt-1 font-medium">{value}</dd></div>)}</dl></div>}{items.map(([key, label]) => { const checked = figure.confirmed.includes(key); const disabled = key !== "integrity" && (figure.artworkType === null || (key === "fonts" && figure.widthMm === null)); return <button key={key} disabled={disabled} onClick={() => onToggle(key)} role="checkbox" aria-checked={checked} className={cn("flex w-full items-start gap-3 rounded-lg border bg-white p-3 text-left", disabled && "cursor-not-allowed opacity-50")}><span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded border", checked ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300")}>{checked && <Check className="size-3" />}</span><span className="text-sm leading-5">{label}{disabled && <small className="block text-slate-500">Select an artwork class{key === "fonts" ? " and intended width" : ""} first.</small>}</span></button>; })}<div className="rounded-lg border border-dashed border-indigo-200 bg-white/60 p-3 text-xs leading-5 text-slate-600"><b>Integration concept:</b> BioRender could pass source-document assertions, export settings, and stable asset references into this evidence model. This demo does not access BioRender, alter artwork, convert formats, certify a submission, or imply journal approval.</div></CardContent></Card>;
}

export function PreflightApp() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string>();
  const [figures, setFigures] = useState<FigureRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string>();
  const [journalId, setJournalId] = useState("nature");
  const [workspaceStep, setWorkspaceStep] = useState<"compare" | "resolve">("compare");
  const journal = JOURNALS.find((item) => item.id === journalId) ?? JOURNALS[0];
  const selected = figures.find((figure) => figure.id === selectedId) ?? figures[0];
  const checks = useMemo(() => selected ? fileChecks(selected, journalId) : [], [selected, journalId]);

  const addFiles = useCallback(async (files: File[]) => {
    setPhase("analyzing"); setError(undefined);
    try {
      const records: FigureRecord[] = [];
      for (const file of files) { const analysis = await analyzeImage(file); records.push({ id: crypto.randomUUID(), fileName: file.name, analysis, artworkType: null, widthMm: null, fileRole: "preview", confirmed: [] }); }
      setFigures((current) => [...current, ...records]); setSelectedId(records[0]?.id); setWorkspaceStep("compare"); setPhase("ready");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "The figure could not be analyzed."); setPhase("error"); }
  }, []);
  const addNatureShowcase = useCallback(async (kind: "match" | "gap") => {
    setPhase("analyzing"); setError(undefined); setJournalId("nature");
    try {
      const source = kind === "match" ? "/sample-assets/nature-editable-vector-sample.svg" : "/sample-assets/pathway-diagram-1600x1200.png";
      const response = await fetch(source);
      if (!response.ok) throw new Error(`Could not load the ${kind} showcase asset.`);
      const blob = await response.blob();
      const fileName = source.split("/").pop()!;
      const file = new File([blob], fileName, { type: blob.type || (kind === "match" ? "image/svg+xml" : "image/png") });
      const analysis = await analyzeImage(file);
      const record: FigureRecord = { id: crypto.randomUUID(), fileName, analysis, artworkType: "vector", widthMm: 89, fileRole: "candidate", confirmed: kind === "match" ? Object.keys(SOURCE_CONFIRMATIONS) : [], demoConfirmed: kind === "match" };
      setFigures((current) => [...current, record]); setSelectedId(record.id); setWorkspaceStep("compare"); setPhase("ready");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "The showcase asset could not be loaded."); setPhase("error"); }
  }, []);
  const runGuidedPreExport = useCallback(async () => {
    setPhase("analyzing"); setError(undefined); setJournalId("nature");
    try {
      const source = "/sample-assets/low-resolution-warning-480x320.png";
      const response = await fetch(source);
      if (!response.ok) throw new Error("Could not load the guided pre-export example.");
      const blob = await response.blob();
      const file = new File([blob], "low-resolution-warning-480x320.png", { type: blob.type || "image/png" });
      const analysis = await analyzeImage(file);
      const record: FigureRecord = { id: crypto.randomUUID(), fileName: file.name, analysis, artworkType: "photo", widthMm: 89, fileRole: "candidate", confirmed: [], sourceContext: { diagramType: "Raster microscopy panel", exportMethod: "PNG preview · one-column width", sourceReference: "Concept source v12 · BR-MOCK-042", editableLabels: "Source-confirmed (mock); not inspected" } };
      setFigures((current) => [...current, record]); setSelectedId(record.id); setWorkspaceStep("resolve"); setPhase("ready");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "The guided example could not be loaded."); setPhase("error"); }
  }, []);
  const changeJournal = (id: string) => { setJournalId(id); setFigures((current) => current.map((figure) => ({ ...figure, confirmed: [] }))); };
  const updateSelected = (changes: Partial<FigureRecord>) => selected && setFigures((current) => current.map((figure) => figure.id === selected.id ? { ...figure, ...changes } : figure));
  const toggleConfirmation = (key: string) => selected && updateSelected({ confirmed: selected.confirmed.includes(key) ? selected.confirmed.filter((item) => item !== key) : [...selected.confirmed, key] });
  const downloadReport = () => { const blob = new Blob([createReport(figures, journalId)], { type: "text/html" }); const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = "preflight-comparison-report.html"; link.click(); URL.revokeObjectURL(url); };
  const shareReport = async () => { const file = new File([createReport(figures, journalId)], "preflight-comparison-report.html", { type: "text/html" }); if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) await navigator.share({ title: "Preflight comparison report", text: `${figures.length}-figure evidence-labelled comparison`, files: [file] }); else downloadReport(); };

  return <main id="top" className="editorial-root scientific-grid min-h-screen text-[#17191c]">
    <header className="border-b border-slate-800 bg-slate-950 text-white"><div className="mx-auto flex max-w-[1500px] items-center justify-between px-4 py-3 sm:px-6"><div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-md border border-cyan-200/20 bg-cyan-300/10"><Microscope className="size-5 text-cyan-300" /></span><div><p className="font-mono text-xs font-semibold tracking-[.2em] text-cyan-200">PREFLIGHT</p><p className="text-[11px] text-slate-500">Manuscript figure readiness</p></div></div><div className="flex items-center gap-2 text-xs text-slate-400"><ShieldCheck className="size-4 text-emerald-400" /> Local-only analysis</div></div></header>
    <div className="editorial-shell mx-auto px-4 py-10 sm:px-6 lg:py-16">
      <div className={cn("workspace-hero", figures.length > 0 && "workspace-hero-compact")}>
        <div className="hero-copy"><p className="editorial-kicker"><span className="workspace-indicator" />Publication workspace</p><h1 className="editorial-display mt-4">An evidence-backed preflight for scientific figures.</h1><p className="hero-description">Compare observable export facts with publisher guidance. Bring the figure, the target, and the decisions into one workspace.</p>
          {figures.length === 0 && <GuidedPreExport phase={phase} onRun={runGuidedPreExport} />}
        </div>
        {figures.length === 0 ? <FigureSculpture /> : <div className="hero-actions flex gap-2"><Button variant="outline" className="pill-action bg-white" onClick={downloadReport}><Download className="size-4" /> Export report</Button><Button className="pill-action" onClick={shareReport}><Share2 className="size-4" /> Share</Button></div>}
      </div>
      <div className="workbench">
      <div className="workbench-heading"><div><span className="workspace-indicator" /><span>Your figure workbench</span></div><span>Files stay on this device</span></div>
      <Card className="mb-5 overflow-hidden border-0 bg-slate-900 text-white shadow-xl"><CardContent className="grid gap-0 p-0 md:grid-cols-[220px_1fr_auto]"><div className="flex items-center gap-3 border-b border-slate-700 bg-slate-950 px-5 py-4 md:border-b-0 md:border-r"><BookOpen className="size-5 text-cyan-300" /><div><p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">Comparison profile</p><p className="text-sm font-semibold">Journal and stage</p></div></div><div className="px-4 py-3"><Select value={journalId} onValueChange={changeJournal}><SelectTrigger className="border-slate-700 bg-slate-800 text-white"><SelectValue /></SelectTrigger><SelectContent>{JOURNALS.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent></Select></div><div className="border-t border-slate-700 px-5 py-3 md:border-l md:border-t-0"><div className="flex items-center gap-2"><Badge className={journal.verified ? "bg-cyan-300 text-slate-950" : "bg-amber-200 text-amber-950"}>{journal.verified ? "Primary-source profile" : "No publisher rules"}</Badge>{journal.sources[0] && <a href={journal.sources[0].url} target="_blank" rel="noreferrer" className="text-xs text-slate-400 hover:text-white" aria-label="Open primary profile source"><ExternalLink className="size-4" /></a>}</div><p className="mt-1 text-xs leading-4 text-slate-400">{journal.verified ? `${journal.stage}; linked guidance checked ${journal.sourceChecked}.` : "No target values are encoded — consult the journal’s current instructions."}</p></div></CardContent></Card>
      {figures.length > 0 && <section aria-label="Preflight workflow" className="workflow-guide mb-5 grid gap-px overflow-hidden rounded-[20px] border border-[#e8e8e9] bg-[#e8e8e9] sm:grid-cols-2 xl:grid-cols-4">
        {[["01", "Create and export", "Build the figure in BioRender, then export the artwork you intend to submit."], ["02", "Choose the journal", "Start with a target so every resolution and sizing check has context."], ["03", "Upload exported figures", "Preflight measures the files on this device and separates facts from source-only review."], ["04", "Compare with the target", "Check resolution, placement width, format, color signal, and the highest-priority gaps."]].map(([step, title, body]) => <div key={step} className="bg-white p-4 sm:p-5"><p className="font-mono text-[10px] font-bold tracking-[.18em] text-primary">STEP {step}</p><h2 className="mt-2 text-lg font-semibold text-[#17191c]">{title}</h2><p className="mt-1.5 text-sm leading-6 text-[#777b86]">{body}</p></div>)}
      </section>}
      {figures.length === 0 ? <div className="grid gap-5 lg:grid-cols-[1.35fr_.65fr]"><UploadZone phase={phase} onFiles={addFiles} onSample={() => addFiles([createSampleFile()])} onNatureMatch={() => addNatureShowcase("match")} onNatureGap={() => addNatureShowcase("gap")} /><Card className="border-slate-200 bg-white/80 shadow-none"><CardHeader><CardTitle className="text-lg">What the evidence means</CardTitle><CardDescription>The browser never turns an inference into an observed fact.</CardDescription></CardHeader><CardContent className="space-y-5">{[[BadgeCheck,"Observed + computed","Pixel dimensions are observed. Effective DPI is computed only after you enter the intended width."],[Layers3,"Filename + source review","An extension can match a listed format, but vector structure, layers, fonts, profiles, bit depth, and integrity require the real production file."],[Link2,"Screening + BioRender concept","Colour simulation is screening only. A future BioRender handoff could supply source metadata; this demo has no BioRender connection."]].map(([Icon,title,body]) => { const I = Icon as typeof BadgeCheck; return <div key={String(title)} className="flex gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-md bg-slate-100 text-primary"><I className="size-4" /></span><div><h3 className="text-sm font-semibold">{String(title)}</h3><p className="mt-1 text-sm leading-6 text-slate-600">{String(body)}</p></div></div>; })}</CardContent></Card></div> : <>
        <section aria-label="Current preflight stage" className="mb-5 flex flex-col gap-4 rounded-[20px] border border-[#e8e8e9] bg-white p-5 shadow-[0_12px_28px_rgb(23_25_28_/_0.05)] sm:flex-row sm:items-center sm:justify-between">
          <div><p className="font-mono text-[10px] font-bold tracking-[.18em] text-primary">{workspaceStep === "compare" ? "STEP 04 OF 05" : "STEP 05 OF 05"}</p><h2 className="mt-1 text-xl text-[#17191c]">{workspaceStep === "compare" ? "Compare each export with the journal target" : "Resolve findings and confirm the source handoff"}</h2><p className="mt-1 text-sm text-[#777b86]">{workspaceStep === "compare" ? "Start with observed export facts. Source-artwork questions appear only in the final handoff step." : "Work through the prioritized issues, then export the evidence-labelled report."}</p></div>
          <Button className="pill-action shrink-0" onClick={() => setWorkspaceStep((current) => current === "compare" ? "resolve" : "compare")}>{workspaceStep === "compare" ? "Review findings" : "Back to comparison"} <ArrowRight className={cn("size-4", workspaceStep === "resolve" && "-rotate-180")} /></Button>
        </section>
        <div className="grid min-w-0 gap-5 xl:grid-cols-[360px_minmax(0,1fr)]" data-testid="loaded-workspace">
          <div className="min-w-0 space-y-4" data-testid="manuscript-controls">
            <FigureRail figures={figures} selectedId={selected?.id} journalId={journalId} onSelect={setSelectedId} onRemove={(id) => { const next = figures.filter((item) => item.id !== id); setFigures(next); setSelectedId(next[0]?.id); }} />
            <UploadZone phase={phase} onFiles={addFiles} onSample={() => addFiles([createSampleFile()])} onNatureMatch={() => addNatureShowcase("match")} onNatureGap={() => addNatureShowcase("gap")} />
          </div>
          {selected && <>
            <div className="min-w-0 self-stretch">
              <div className="flex h-full min-h-full flex-col overflow-hidden rounded-xl shadow-sm ring-1 ring-slate-200">
                <FigurePreview figure={selected} />
                <FigureDetails figure={selected} onChange={updateSelected} />
              </div>
            </div>
            <div className="min-w-0 xl:col-span-2" data-testid="journal-target-match"><Comparison figure={selected} checks={checks} journal={journal} /></div>
            {workspaceStep === "resolve" && <>
              <SourceAware figure={selected} onToggle={toggleConfirmation} />
              <Card className="border-slate-200 shadow-none"><CardHeader><div className="flex items-center gap-2"><Sparkles className="size-4 text-primary" /><CardTitle className="text-base">Profile provenance</CardTitle></div></CardHeader><CardContent className="text-sm leading-6 text-slate-600"><p>{journal.note}</p>{journal.sources.map((source) => <a key={source.url} className="mt-3 flex items-center gap-1 font-medium text-primary hover:underline" href={source.url} target="_blank" rel="noreferrer">Open {source.label} <ExternalLink className="size-3" /></a>)}<p className="mt-3 rounded-md bg-slate-100 p-3 text-xs"><b>Report language:</b> “verified” means the check is mapped to primary guidance and measurable from the uploaded export—not that submission is certified.</p></CardContent></Card>
            </>}
          </>}
        </div>
      </>}
      {error && <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
      </div>
    </div>
    <footer className="border-t bg-white"><div className="mx-auto flex max-w-[1500px] flex-col gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between"><p>Functional concept · Not an official BioRender product · No format conversion</p><a href="#top" className="inline-flex items-center gap-1">Back to top <ArrowRight className="size-3 -rotate-90" /></a></div></footer>
  </main>;
}
