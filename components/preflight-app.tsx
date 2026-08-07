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
import { buildChecks, effectiveDpi, getExtension, JOURNALS, prioritizeChecks, summarizeChecks, type CheckResult, type FigureType, type Journal } from "@/lib/preflight";
import { cn } from "@/lib/utils";

type FigureRecord = { id: string; fileName: string; analysis: ImageAnalysis; figureType: FigureType; widthMm: number; confirmed: string[] };
type Phase = "idle" | "analyzing" | "ready" | "error";

function fileChecks(figure: FigureRecord, journalId: string) {
  const journal = JOURNALS.find((item) => item.id === journalId) ?? JOURNALS[0];
  return buildChecks({ pixelWidth: figure.analysis.width, pixelHeight: figure.analysis.height, fileName: figure.fileName, widthMm: figure.widthMm, journal, figureType: figure.figureType, colorRisk: figure.analysis.colorRisk });
}

function createReport(figures: FigureRecord[], journalId: string) {
  const journal = JOURNALS.find((item) => item.id === journalId) ?? JOURNALS[0];
  const rows = figures.map((figure, index) => {
    const checks = fileChecks(figure, journalId);
    const summary = summarizeChecks(checks);
    return `<section><h2>Figure ${index + 1}: ${escapeHtml(figure.fileName)}</h2><p><b>${summary.score}% measured readiness</b> · ${summary.blockers} blockers · ${summary.sourceReviews} source reviews</p><table><thead><tr><th>Finding</th><th>Evidence</th><th>Status</th><th>Action</th></tr></thead><tbody>${prioritizeChecks(checks).map((check) => `<tr><td>${escapeHtml(check.label)}<small>${check.scope === "file" ? "Verified from uploaded export" : "Requires source artwork / author attestation"}</small></td><td>${escapeHtml(check.value)}</td><td>${check.status.toUpperCase()}</td><td>${escapeHtml(check.action)}</td></tr>`).join("")}</tbody></table></section>`;
  }).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Preflight manuscript report</title><style>body{font:14px system-ui;color:#172033;max-width:1000px;margin:40px auto;padding:0 24px}header{border-bottom:3px solid #172033;padding-bottom:20px}h1{margin-bottom:8px}section{margin:32px 0}table{width:100%;border-collapse:collapse}th,td{padding:10px;border:1px solid #d8dee9;text-align:left;vertical-align:top}th{background:#f1f5f9}small{display:block;color:#64748b;margin-top:4px}.notice{background:#fff7ed;padding:14px;border-left:4px solid #f59e0b}@media print{body{margin:0}.notice{break-inside:avoid}section{break-before:page}section:first-of-type{break-before:auto}}</style></head><body><header><p>PREFLIGHT · MANUSCRIPT READINESS</p><h1>${escapeHtml(journal.name)}</h1><p>Generated ${new Date().toLocaleString()} · ${figures.length} figures · analysis performed locally in the browser</p></header><p class="notice"><b>Evidence boundary:</b> Measured checks are derived from decoded raster exports. Source-artwork checks are declarations or manual reviews. Preflight does not control BioRender, inspect private BioRender documents, convert artwork, or certify acceptance. ${escapeHtml(journal.note)}</p>${rows}<footer><p>Submission-support report · Re-check publisher guidance immediately before submission.</p></footer></body></html>`;
}

function escapeHtml(value: string) { return value.replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character] ?? character); }

function UploadZone({ phase, onFiles, onSample }: { phase: Phase; onFiles: (files: File[]) => void; onSample: () => void }) {
  const onDrop = useCallback((accepted: File[], rejected: FileRejection[]) => { if (accepted.length) onFiles(accepted); else if (rejected.length) alert("Use PNG, JPEG, WebP, or browser-supported TIFF files up to 25 MB each."); }, [onFiles]);
  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({ onDrop, noClick: true, noKeyboard: true, maxSize: 25 * 1024 * 1024, accept: { "image/png": [".png"], "image/jpeg": [".jpg", ".jpeg"], "image/webp": [".webp"], "image/tiff": [".tif", ".tiff"] } });
  return <div {...getRootProps({ className: cn("artifact upload-artifact relative grid min-h-64 place-items-center p-8 text-center transition-transform", isDragActive && "-translate-y-1 ring-4 ring-[#fbe1d1]") })}>
    <input {...getInputProps()} aria-label="Choose scientific figure images" />
    <div><span className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-cyan-300/10 text-cyan-200">{phase === "analyzing" ? <LoaderCircle className="size-5 animate-spin" /> : <ScanLine className="size-5" />}</span><h2 className="text-xl font-semibold">{phase === "analyzing" ? "Inspecting locally…" : "Drop the manuscript figure set"}</h2><p className="mt-2 text-sm text-slate-400">Add one figure or a batch. Files never leave this browser.</p><div className="mt-5 flex flex-wrap justify-center gap-2"><Button onClick={open} disabled={phase === "analyzing"} className="bg-cyan-300 text-slate-950 hover:bg-cyan-200"><Upload className="size-4" /> Choose files</Button><Button onClick={onSample} disabled={phase === "analyzing"} variant="outline" className="border-slate-700 bg-slate-900 text-white hover:bg-slate-800 hover:text-white"><FlaskConical className="size-4" /> Load sample</Button></div></div>
  </div>;
}

function FigureRail({ figures, selectedId, journalId, onSelect, onRemove }: { figures: FigureRecord[]; selectedId?: string; journalId: string; onSelect: (id: string) => void; onRemove: (id: string) => void }) {
  return <Card className="overflow-hidden border-slate-200 shadow-none"><CardHeader className="border-b bg-slate-50/70"><div className="flex items-center justify-between"><div><CardTitle className="text-base">Manuscript set</CardTitle><CardDescription>{figures.length} figure{figures.length === 1 ? "" : "s"} tracked</CardDescription></div><Badge variant="outline">Local</Badge></div></CardHeader><CardContent className="p-2"><div className="space-y-1">{figures.map((figure, index) => { const summary = summarizeChecks(fileChecks(figure, journalId)); return <button key={figure.id} onClick={() => onSelect(figure.id)} className={cn("grid w-full grid-cols-[42px_1fr_auto] items-center gap-3 rounded-lg p-2 text-left transition", selectedId === figure.id ? "bg-slate-900 text-white" : "hover:bg-slate-100")}><span className="grid size-10 place-items-center rounded-md bg-white/10 font-mono text-xs">F{index + 1}</span><span className="min-w-0"><span className="block truncate text-sm font-medium">{figure.fileName}</span><span className={cn("text-xs", selectedId === figure.id ? "text-slate-400" : "text-slate-500")}>{summary.blockers ? `${summary.blockers} blockers` : "No measured blockers"}</span></span><span className={cn("font-mono text-xs font-semibold", summary.blockers ? "text-red-400" : "text-emerald-500")}>{summary.score}%</span></button>; })}</div>{figures.length > 0 && selectedId && <Button variant="ghost" size="sm" className="mt-2 w-full text-slate-500" onClick={() => onRemove(selectedId)}><Trash2 className="size-4" /> Remove selected</Button>}</CardContent></Card>;
}

function readableFigureName(fileName: string) {
  const name = fileName.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
  return name.charAt(0).toUpperCase() + name.slice(1);
}

function FigureDetails({ figure, fallbackWidth, onChange }: { figure: FigureRecord; fallbackWidth: number; onChange: (changes: Partial<FigureRecord>) => void }) {
  return <Card className="rounded-t-none border-t-0 border-slate-200 shadow-none" data-testid="figure-metadata"><CardContent className="grid gap-3 p-3 sm:grid-cols-[minmax(0,1fr)_minmax(170px,.7fr)_120px] sm:items-end"><div className="min-w-0"><p className="font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-primary">Selected figure</p><p className="mt-1 truncate text-sm font-semibold">{readableFigureName(figure.fileName)}</p><p className="mt-0.5 font-mono text-xs text-slate-500">{figure.analysis.width} × {figure.analysis.height} px · {getExtension(figure.fileName).toUpperCase()}</p></div><div className="grid grid-cols-2 gap-2"><Button size="sm" variant={figure.figureType === "diagram" ? "default" : "outline"} onClick={() => onChange({ figureType: "diagram" })}>Diagram</Button><Button size="sm" variant={figure.figureType === "photo" ? "default" : "outline"} onClick={() => onChange({ figureType: "photo" })}>Photo</Button></div><label className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">Final width (mm)<input className="mt-1 h-8 w-full rounded-md border bg-white px-2 font-mono text-sm text-slate-900" type="number" min="20" max="300" value={figure.widthMm} onChange={(event) => onChange({ widthMm: Math.max(20, Math.min(300, Number(event.target.value) || fallbackWidth)) })} /></label></CardContent></Card>;
}

function FigurePreview({ figure }: { figure: FigureRecord }) {
  return <Card className="flex min-h-[220px] min-w-0 flex-1 flex-col overflow-hidden rounded-b-none border-0 shadow-none ring-0" data-testid="figure-preview"><div className="relative min-h-[160px] flex-1 bg-slate-950"><Image src={figure.analysis.previewUrl} alt={`Preview of ${figure.fileName}`} fill unoptimized className="object-contain p-3" /></div><CardContent className="flex min-h-14 items-end p-4"><p className="truncate text-lg font-medium">{readableFigureName(figure.fileName)}</p></CardContent></Card>;
}

function Comparison({ figure, checks, journal }: { figure: FigureRecord; checks: CheckResult[]; journal: Journal }) {
  const currentDpi = Math.round(effectiveDpi(figure.analysis.width, figure.widthMm));
  const journalVerified = journal.verified;
  const byId = (id: string) => checks.find((check) => check.id === id);
  const resolution = byId("resolution");
  const width = byId("width");
  const format = byId("format");
  const color = byId("color");
  const colorMode = byId("color-mode");
  const typography = byId("typography");
  const rows = [
    {
      label: "Resolution",
      current: `${currentDpi} dpi`,
      target: `${journal.dpi[figure.figureType]} dpi at final size`,
      status: resolution?.status ?? "warn",
      why: resolution?.status === "fail" ? "Too few pixels for the selected placement width." : journalVerified ? "Measured from the uploaded export at the chosen width." : "A planning comparison only; the publisher rule still needs confirmation.",
    },
    {
      label: "Placement width",
      current: `${figure.widthMm} mm`,
      target: journal.widthRule.label,
      status: width?.status ?? "warn",
      why: width?.action ?? "Confirm the final placement width.",
    },
    {
      label: "Export format",
      current: getExtension(figure.fileName).toUpperCase() || "Unknown",
      target: format?.detail.replace(/^Accepted formats: /, "") ?? "Confirm format",
      status: format?.status ?? "warn",
      why: format?.status === "fail" ? "The file type is outside the selected profile's listed production formats." : journalVerified ? "The file extension was read from the uploaded export." : "The listed formats are advisory until the journal guidance is confirmed.",
    },
    {
      label: "Color separation",
      current: color?.value ?? "Unknown",
      target: "Distinct visual cues",
      status: color?.status ?? "warn",
      why: color?.status === "fail" ? "A dominant color pair becomes hard to distinguish in the simulation." : "This is a screen-based color accessibility check, not a publisher color-profile check.",
    },
    {
      label: "Color mode",
      current: "Not readable from this preview",
      target: colorMode?.value ?? "Confirm RGB/CMYK",
      status: "warn",
      why: "The browser cannot reliably read the production file's embedded color profile.",
    },
    {
      label: "Text and editability",
      current: "Not readable from this preview",
      target: typography?.value ?? "Confirm source artwork",
      status: "warn",
      why: "Open the original artwork to confirm fonts, strokes, and editable elements.",
    },
  ] as const;
  const statusPresentation = {
    pass: { label: "Pass", Icon: Check, className: "text-emerald-700" },
    warn: { label: "Review", Icon: AlertTriangle, className: "text-amber-700" },
    fail: { label: "Fix", Icon: X, className: "text-red-700" },
  } as const;
  return (
    <Card className="border-slate-200 shadow-none">
      <CardHeader>
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-primary">Journal target match</p>
        <CardTitle className="text-lg">What this export has versus the target</CardTitle>
        <CardDescription>{journalVerified ? "Green is measured against linked publisher guidance. Yellow needs a source-file check." : "This is a planning comparison, not a publisher verdict. Yellow rows need confirmation from the journal."}</CardDescription>
      </CardHeader>
      <CardContent className="overflow-x-auto pt-0">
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
  const items = [
    ["editable", "Editable layers, labels, arrows, and scale bars remain in the source"],
    ["fonts", "Fonts are embedded/editable and typography was checked at final size"],
    ["colorprofile", "Color mode and profile were confirmed from the export or source file (for example, RGB or CMYK)"],
    ["integrity", "Scientific content is faithful; splices and material edits are disclosed"],
  ];
  return <Card className="overflow-hidden border-indigo-200 bg-indigo-50/40 shadow-none"><CardHeader className="border-b border-indigo-100"><div className="flex items-start gap-3"><span className="grid size-9 place-items-center rounded-md bg-indigo-600 text-white"><Layers3 className="size-4" /></span><div><p className="font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-indigo-600">BioRender-native concept</p><CardTitle className="mt-1 text-lg">Source-aware handoff</CardTitle><CardDescription className="mt-1">A prototype contract for future source metadata—not a live BioRender connection.</CardDescription></div></div></CardHeader><CardContent className="space-y-3 pt-5">{items.map(([key, label]) => { const checked = figure.confirmed.includes(key); return <button key={key} onClick={() => onToggle(key)} role="checkbox" aria-checked={checked} className="flex w-full items-start gap-3 rounded-lg border bg-white p-3 text-left"><span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded border", checked ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300")}>{checked && <Check className="size-3" />}</span><span className="text-sm leading-5">{label}</span></button>; })}<div className="rounded-lg border border-dashed border-indigo-200 bg-white/60 p-3 text-xs leading-5 text-slate-600"><b>Integration concept:</b> BioRender could pass source-document assertions, export settings, and stable asset references into this evidence model. This demo does not access BioRender, alter artwork, or convert formats.</div></CardContent></Card>;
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
      for (const file of files) { const analysis = await analyzeImage(file); records.push({ id: crypto.randomUUID(), fileName: file.name, analysis, figureType: "diagram", widthMm: journal.columnWidthMm, confirmed: [] }); }
      setFigures((current) => [...current, ...records]); setSelectedId(records[0]?.id); setWorkspaceStep("compare"); setPhase("ready");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "The figure could not be analyzed."); setPhase("error"); }
  }, [journal.columnWidthMm]);
  const changeJournal = (id: string) => { const next = JOURNALS.find((item) => item.id === id) ?? JOURNALS[0]; setJournalId(id); setFigures((current) => current.map((figure) => ({ ...figure, widthMm: next.columnWidthMm }))); };
  const updateSelected = (changes: Partial<FigureRecord>) => selected && setFigures((current) => current.map((figure) => figure.id === selected.id ? { ...figure, ...changes } : figure));
  const toggleConfirmation = (key: string) => selected && updateSelected({ confirmed: selected.confirmed.includes(key) ? selected.confirmed.filter((item) => item !== key) : [...selected.confirmed, key] });
  const downloadReport = () => { const blob = new Blob([createReport(figures, journalId)], { type: "text/html" }); const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = "preflight-manuscript-report.html"; link.click(); URL.revokeObjectURL(url); };
  const shareReport = async () => { const file = new File([createReport(figures, journalId)], "preflight-manuscript-report.html", { type: "text/html" }); if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) await navigator.share({ title: "Preflight manuscript report", text: `${figures.length}-figure readiness report`, files: [file] }); else downloadReport(); };

  return <main id="top" className="editorial-root scientific-grid min-h-screen text-[#17191c]">
    <header className="border-b border-slate-800 bg-slate-950 text-white"><div className="mx-auto flex max-w-[1500px] items-center justify-between px-4 py-3 sm:px-6"><div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-md border border-cyan-200/20 bg-cyan-300/10"><Microscope className="size-5 text-cyan-300" /></span><div><p className="font-mono text-xs font-semibold tracking-[.2em] text-cyan-200">PREFLIGHT</p><p className="text-[11px] text-slate-500">Manuscript figure readiness</p></div></div><div className="flex items-center gap-2 text-xs text-slate-400"><ShieldCheck className="size-4 text-emerald-400" /> Local-only analysis</div></div></header>
    <div className="editorial-shell mx-auto px-4 py-10 sm:px-6 lg:py-16">
      <div className="mb-12 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between"><div><p className="editorial-kicker">Publication workspace</p><h1 className="editorial-display mt-4 max-w-4xl">From exported figures to a <em>submission-ready</em> plan.</h1><p className="mt-6 max-w-2xl text-[17px] leading-[1.5] text-[#777b86]">Compare every figure with a transparent profile, resolve the highest-impact gaps, and export an evidence-labelled report.</p></div>{figures.length > 0 && <div className="flex gap-2"><Button variant="outline" className="pill-action bg-white" onClick={downloadReport}><Download className="size-4" /> Export report</Button><Button className="pill-action" onClick={shareReport}><Share2 className="size-4" /> Share</Button></div>}</div>
      <Card className="mb-5 overflow-hidden border-0 bg-slate-900 text-white shadow-xl"><CardContent className="grid gap-0 p-0 md:grid-cols-[220px_1fr_auto]"><div className="flex items-center gap-3 border-b border-slate-700 bg-slate-950 px-5 py-4 md:border-b-0 md:border-r"><BookOpen className="size-5 text-cyan-300" /><div><p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">Export profile</p><p className="text-sm font-semibold">Journal target</p></div></div><div className="px-4 py-3"><Select value={journalId} onValueChange={changeJournal}><SelectTrigger className="border-slate-700 bg-slate-800 text-white"><SelectValue /></SelectTrigger><SelectContent>{JOURNALS.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent></Select></div><div className="border-t border-slate-700 px-5 py-3 md:border-l md:border-t-0"><div className="flex items-center gap-2"><Badge className={journal.verified ? "bg-cyan-300 text-slate-950" : "bg-amber-200 text-amber-950"}>{journal.verified ? "Source-backed rules" : "Planning baseline"}</Badge>{journal.sources[0] && <a href={journal.sources[0].url} target="_blank" rel="noreferrer" className="text-xs text-slate-400 hover:text-white" aria-label="Open primary profile source"><ExternalLink className="size-4" /></a>}</div><p className="mt-1 text-xs leading-4 text-slate-400">{journal.verified ? `Mapped to linked publisher guidance${journal.sourceChecked ? `, checked ${journal.sourceChecked}` : ""}.` : "Generic values only — confirm the journal’s current author instructions."}</p></div></CardContent></Card>
      <section aria-label="Preflight workflow" className="workflow-guide mb-5 grid gap-px overflow-hidden rounded-[20px] border border-[#e8e8e9] bg-[#e8e8e9] sm:grid-cols-2 xl:grid-cols-4">
        {[["01", "Create and export", "Build the figure in BioRender, then export the artwork you intend to submit."], ["02", "Choose the journal", "Start with a target so every resolution and sizing check has context."], ["03", "Upload exported figures", "Preflight measures the files on this device and separates facts from source-only review."], ["04", "Compare with the target", "Check resolution, placement width, format, color signal, and the highest-priority gaps."]].map(([step, title, body]) => <div key={step} className="bg-white p-4 sm:p-5"><p className="font-mono text-[10px] font-bold tracking-[.18em] text-primary">STEP {step}</p><h2 className="mt-2 text-lg font-semibold text-[#17191c]">{title}</h2><p className="mt-1.5 text-sm leading-6 text-[#777b86]">{body}</p></div>)}
      </section>
      {figures.length === 0 ? <div className="grid gap-5 lg:grid-cols-[1.35fr_.65fr]"><UploadZone phase={phase} onFiles={addFiles} onSample={() => addFiles([createSampleFile()])} /><Card className="border-slate-200 bg-white/80 shadow-none"><CardHeader><CardTitle className="text-lg">What this prototype verifies</CardTitle><CardDescription>Evidence is deliberately split by what the browser can know.</CardDescription></CardHeader><CardContent className="space-y-5">{[[BadgeCheck,"Export-derived","Pixel dimensions, intended-size resolution, aspect ratio, format, and color-separation approximation."],[Layers3,"Source-artwork only","Editability, font embedding, vector structure, profiles, integrity, and source provenance."],[Link2,"BioRender concept","A future metadata handoff—not a connection, conversion tool, or claim of BioRender control."]].map(([Icon,title,body]) => { const I = Icon as typeof BadgeCheck; return <div key={String(title)} className="flex gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-md bg-slate-100 text-primary"><I className="size-4" /></span><div><h3 className="text-sm font-semibold">{String(title)}</h3><p className="mt-1 text-sm leading-6 text-slate-600">{String(body)}</p></div></div>; })}</CardContent></Card></div> : <>
        <section aria-label="Current preflight stage" className="mb-5 flex flex-col gap-4 rounded-[20px] border border-[#e8e8e9] bg-white p-5 shadow-[0_12px_28px_rgb(23_25_28_/_0.05)] sm:flex-row sm:items-center sm:justify-between">
          <div><p className="font-mono text-[10px] font-bold tracking-[.18em] text-primary">{workspaceStep === "compare" ? "STEP 04 OF 05" : "STEP 05 OF 05"}</p><h2 className="mt-1 text-xl text-[#17191c]">{workspaceStep === "compare" ? "Compare each export with the journal target" : "Resolve findings and confirm the source handoff"}</h2><p className="mt-1 text-sm text-[#777b86]">{workspaceStep === "compare" ? "Start with observed export facts. Source-artwork questions appear only in the final handoff step." : "Work through the prioritized issues, then export the evidence-labelled report."}</p></div>
          <Button className="pill-action shrink-0" onClick={() => setWorkspaceStep((current) => current === "compare" ? "resolve" : "compare")}>{workspaceStep === "compare" ? "Review findings" : "Back to comparison"} <ArrowRight className={cn("size-4", workspaceStep === "resolve" && "-rotate-180")} /></Button>
        </section>
        <div className="grid min-w-0 gap-5 xl:grid-cols-[360px_minmax(0,1fr)]" data-testid="loaded-workspace">
          <div className="min-w-0 space-y-4" data-testid="manuscript-controls">
            <FigureRail figures={figures} selectedId={selected?.id} journalId={journalId} onSelect={setSelectedId} onRemove={(id) => { const next = figures.filter((item) => item.id !== id); setFigures(next); setSelectedId(next[0]?.id); }} />
            <UploadZone phase={phase} onFiles={addFiles} onSample={() => addFiles([createSampleFile()])} />
          </div>
          {selected && <>
            <div className="min-w-0 self-stretch">
              <div className="flex h-full min-h-full flex-col overflow-hidden rounded-xl shadow-sm ring-1 ring-slate-200">
                <FigurePreview figure={selected} />
                <FigureDetails figure={selected} fallbackWidth={journal.columnWidthMm} onChange={updateSelected} />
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
    <footer className="border-t bg-white"><div className="mx-auto flex max-w-[1500px] flex-col gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between"><p>Functional concept · Not an official BioRender product · No format conversion</p><a href="#top" className="inline-flex items-center gap-1">Back to top <ArrowRight className="size-3 -rotate-90" /></a></div></footer>
  </main>;
}
