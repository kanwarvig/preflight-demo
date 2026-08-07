"use client";

import Image from "next/image";
import { useCallback, useMemo, useState } from "react";
import { useDropzone, type FileRejection } from "react-dropzone";
import { AlertCircle, ArrowRight, BookOpenCheck, Check, ChevronDown, CircleGauge, FileCheck2, FileImage, FlaskConical, Info, Lightbulb, LoaderCircle, LockKeyhole, Microscope, RotateCcw, ScanLine, ShieldCheck, SlidersHorizontal, X } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { analyzeImage, createSampleFile, type ImageAnalysis } from "@/lib/image-analysis";
import { buildChecks, JOURNALS, type CheckResult, type CheckStatus, type FigureType } from "@/lib/preflight";
import { cn } from "@/lib/utils";

type Phase = "idle" | "analyzing" | "complete" | "error";

const statusStyle: Record<CheckStatus, { icon: typeof Check; className: string; label: string }> = {
  pass: { icon: Check, className: "bg-emerald-500/10 text-emerald-700 ring-emerald-600/20", label: "Pass" },
  warn: { icon: Info, className: "bg-amber-500/10 text-amber-800 ring-amber-600/20", label: "Review" },
  fail: { icon: X, className: "bg-red-500/10 text-red-700 ring-red-600/20", label: "Fix" },
};

function UploadCard({ phase, error, onFile, onReject, onSample, onReset, fileName }: { phase: Phase; error: string | null; onFile: (file: File) => void; onReject: (message: string) => void; onSample: () => void; onReset: () => void; fileName?: string }) {
  const rejectionMessage = (rejections: FileRejection[]) => {
    const code = rejections[0]?.errors[0]?.code;
    return code === "file-too-large" ? "That file is larger than 25 MB. Export a smaller figure and try again." : "Choose a PNG, JPEG, WebP, TIF, or TIFF image.";
  };
  const onDrop = useCallback((accepted: File[], rejected: FileRejection[]) => {
    if (accepted[0]) onFile(accepted[0]);
    else if (rejected.length) onReject(rejectionMessage(rejected));
  }, [onFile, onReject]);
  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop,
    noClick: true,
    noKeyboard: true,
    maxFiles: 1,
    maxSize: 25 * 1024 * 1024,
    accept: { "image/png": [".png"], "image/jpeg": [".jpg", ".jpeg"], "image/webp": [".webp"], "image/tiff": [".tif", ".tiff"] },
  });
  return (
    <Card className="overflow-hidden border-0 bg-white shadow-[0_24px_70px_-36px_rgba(15,23,42,.45)] ring-1 ring-slate-200">
      <CardHeader className="border-b border-slate-200 bg-slate-50/80">
        <div className="flex items-start justify-between gap-4">
          <div><p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-[.2em] text-primary">01 · Figure intake</p><CardTitle className="text-xl text-slate-950">Add the exported figure</CardTitle><CardDescription className="mt-1">Use a raster export for the visual and dimensional preflight.</CardDescription></div>
          {fileName && <Button variant="ghost" size="sm" onClick={onReset}><RotateCcw className="size-4" /> Start over</Button>}
        </div>
      </CardHeader>
      <CardContent className="p-4 sm:p-6">
        <div {...getRootProps({ className: cn("relative grid min-h-[22rem] place-items-center overflow-hidden rounded-lg border border-slate-700 bg-slate-950 p-6 text-center text-white transition", isDragActive ? "border-cyan-300 bg-slate-900 ring-4 ring-cyan-300/15" : "hover:border-slate-500", phase === "analyzing" && "pointer-events-none") })}>
          <input {...getInputProps()} aria-label="Choose a scientific figure image" />
          <span className="absolute left-4 top-4 size-7 border-l border-t border-cyan-300/50" aria-hidden="true" /><span className="absolute right-4 top-4 size-7 border-r border-t border-cyan-300/50" aria-hidden="true" /><span className="absolute bottom-4 left-4 size-7 border-b border-l border-cyan-300/50" aria-hidden="true" /><span className="absolute bottom-4 right-4 size-7 border-b border-r border-cyan-300/50" aria-hidden="true" />
          <div className="mx-auto max-w-md">
            <div className="mx-auto mb-5 grid size-14 place-items-center rounded-full border border-cyan-200/25 bg-cyan-200/10"><ScanLine className="size-6 text-cyan-200" /></div>
            <h2 className="text-balance text-xl font-semibold tracking-tight">{isDragActive ? "Release to inspect" : "Drop a figure into the inspection area"}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">PNG, JPEG, WebP, or browser-supported TIFF · up to 25 MB</p>
            <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
              <Button className="bg-cyan-300 text-slate-950 hover:bg-cyan-200" onClick={open} disabled={phase === "analyzing"}><FileImage className="size-4" /> Choose image</Button>
              <Button variant="outline" className="border-slate-700 bg-slate-900 text-white hover:bg-slate-800 hover:text-white" onClick={onSample} disabled={phase === "analyzing"}><FlaskConical className="size-4" /> Run sample</Button>
            </div>
            <p className="mt-6 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wide text-slate-500"><LockKeyhole className="size-3.5" /> Stays in this browser</p>
          </div>
        </div>
        {phase === "analyzing" && <div className="mt-4" role="status" aria-live="polite"><div className="mb-2 flex items-center gap-2 text-sm font-medium"><LoaderCircle className="size-4 animate-spin" /> Analyzing pixels and submission fit…</div><Progress value={62} aria-label="Analysis in progress" /></div>}
        {error && <Alert variant="destructive" className="mt-4" role="alert"><AlertCircle className="size-4" /><AlertTitle>Couldn’t analyze this file</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>}
      </CardContent>
    </Card>
  );
}

function ResultItem({ result }: { result: CheckResult }) {
  const config = statusStyle[result.status];
  const Icon = config.icon;
  return (
    <li className="grid grid-cols-[auto_1fr] gap-3 py-4 first:pt-0 last:pb-0">
      <span className={cn("mt-0.5 grid size-8 place-items-center rounded-full ring-1", config.className)}><Icon className="size-4" aria-hidden="true" /></span>
      <div className="min-w-0"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-medium">{result.label}</h3><Badge variant="outline" className={config.className}>{config.label}</Badge></div><Badge variant="secondary" className="mt-2 text-[10px] uppercase tracking-wide">{result.scope === "file" ? "Checked from file" : "Check in source artwork"}</Badge><p className="mt-2 text-sm font-medium text-foreground/80">{result.value}</p><p className="mt-1 text-sm leading-6 text-muted-foreground">{result.detail}</p><p className="mt-2 flex gap-2 rounded-md bg-muted/70 px-3 py-2 text-sm leading-5"><ArrowRight className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" /><span><span className="font-medium">Next:</span> {result.action}</span></p></div>
    </li>
  );
}

function FigurePreview({ analysis, fileName }: { analysis: ImageAnalysis; fileName: string }) {
  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b bg-muted/30"><div className="flex items-center justify-between gap-3"><div className="min-w-0"><CardTitle className="truncate text-base">{fileName}</CardTitle><CardDescription>{analysis.width.toLocaleString()} × {analysis.height.toLocaleString()} pixels</CardDescription></div><Badge variant="secondary">Analyzed</Badge></div></CardHeader>
      <CardContent className="p-4">
        <div className="relative aspect-[16/10] overflow-hidden rounded-lg border bg-[linear-gradient(45deg,#f4f4f5_25%,transparent_25%),linear-gradient(-45deg,#f4f4f5_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#f4f4f5_75%),linear-gradient(-45deg,transparent_75%,#f4f4f5_75%)] bg-[length:16px_16px]">
          <Image src={analysis.previewUrl} alt="Uploaded scientific figure preview" fill unoptimized className="object-contain" sizes="(max-width: 768px) 100vw, 45vw" />
        </div>
        <div className="mt-4 flex flex-wrap gap-2" aria-label="Dominant colors">{analysis.palette.map((color) => <span key={color.join("-")} className="size-8 rounded-md border shadow-sm" style={{ backgroundColor: `rgb(${color.join(",")})` }}><span className="sr-only">RGB {color.join(", ")}</span></span>)}</div>
      </CardContent>
    </Card>
  );
}

function ColorProof({ analysis }: { analysis: ImageAnalysis }) {
  return (
    <Collapsible>
      <Card>
        <CollapsibleTrigger asChild><Button variant="ghost" className="h-auto w-full justify-between rounded-xl p-5 text-left"><span><span className="block font-semibold">Color-vision previews</span><span className="mt-1 block text-xs font-normal text-muted-foreground">Compare the original with approximate red-green simulations</span></span><ChevronDown className="size-4" /></Button></CollapsibleTrigger>
        <CollapsibleContent><Separator /><div className="grid gap-3 p-4 sm:grid-cols-3">{[[analysis.previewUrl, "Original"], [analysis.simulationUrls.deuteranopia, "Deuteranopia"], [analysis.simulationUrls.protanopia, "Protanopia"]].map(([src, label]) => <figure key={label} className="overflow-hidden rounded-lg border bg-muted/30"><div className="relative aspect-[16/10]"><Image src={src} alt={`${label} figure preview`} fill unoptimized className="object-contain" sizes="(max-width: 640px) 100vw, 30vw" /></div><figcaption className="border-t px-3 py-2 text-center text-xs font-medium">{label}</figcaption></figure>)}</div></CollapsibleContent>
      </Card>
    </Collapsible>
  );
}

function NextActions({ checks }: { checks: CheckResult[] }) {
  const priorities = checks.filter((check) => check.status === "fail");
  if (!priorities.length) return null;
  return (
    <Card className="border-primary/20 bg-primary/[.035]">
      <CardHeader className="pb-3"><div className="flex items-center gap-2"><span className="grid size-8 place-items-center rounded-full bg-primary/10 text-primary"><Lightbulb className="size-4" /></span><div><CardTitle className="text-base">Fix these first</CardTitle><CardDescription>Resolve the blocking items before manual review.</CardDescription></div></div></CardHeader>
      <CardContent><ol className="space-y-3">{priorities.map((check, index) => <li key={check.id} className="flex gap-3 text-sm leading-6"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">{index + 1}</span><span><strong>{check.label}:</strong> {check.action}</span></li>)}</ol></CardContent>
    </Card>
  );
}

function ProfileBar({ journalId, onChange }: { journalId: string; onChange: (value: string) => void }) {
  const journal = JOURNALS.find((item) => item.id === journalId) ?? JOURNALS[0];
  return (
    <section aria-label="Publisher profile" className="mb-6 overflow-hidden rounded-lg border border-slate-700 bg-slate-900 text-white shadow-xl shadow-slate-950/10">
      <div className="grid gap-0 md:grid-cols-[180px_minmax(0,1fr)_auto]">
        <div className="flex items-center gap-3 border-b border-slate-700 bg-slate-950 px-5 py-4 md:border-b-0 md:border-r">
          <BookOpenCheck className="size-5 text-cyan-300" /><div><p className="font-mono text-[10px] uppercase tracking-[.18em] text-slate-500">Target</p><p className="text-sm font-semibold">Publisher profile</p></div>
        </div>
        <div className="min-w-0 px-4 py-3">
          <Label htmlFor="profile-bar" className="sr-only">Journal / profile</Label>
          <Select value={journalId} onValueChange={onChange}><SelectTrigger id="profile-bar" className="w-full border-slate-700 bg-slate-800 text-white shadow-none"><SelectValue /></SelectTrigger><SelectContent>{JOURNALS.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent></Select>
        </div>
        <div className="flex items-center gap-3 border-t border-slate-700 px-5 py-3 md:border-l md:border-t-0"><Badge className={journal.verified ? "bg-cyan-300 text-slate-950 hover:bg-cyan-300" : "bg-slate-700 text-slate-200"}>{journal.verified ? "Rules verified" : "Planning baseline"}</Badge><span className="hidden text-xs text-slate-400 lg:inline">{journal.verified ? "Linked to publisher guidance" : "Confirm with publisher"}</span></div>
      </div>
    </section>
  );
}

function IntakeGuide() {
  const items = [
    { icon: CircleGauge, title: "Measured from the file", body: "Dimensions, placed-resolution estimate, aspect ratio, and dominant-color separation." },
    { icon: FileCheck2, title: "Mapped to the target", body: "Width, height, format, and accessibility guidance from the selected profile." },
    { icon: SlidersHorizontal, title: "Flagged for source review", body: "Editable layers, fonts, embedded profiles, and vector structure stay honestly manual." },
  ];
  return (
    <Card className="h-full border-slate-200 bg-slate-50/80 shadow-none">
      <CardHeader><p className="font-mono text-[10px] font-semibold uppercase tracking-[.2em] text-primary">Inspection scope</p><CardTitle className="text-xl text-slate-950">A credible preflight, not a black box</CardTitle><CardDescription>Every finding says where its evidence comes from.</CardDescription></CardHeader>
      <CardContent className="space-y-5">{items.map(({ icon: Icon, title, body }, index) => <div key={title} className="grid grid-cols-[auto_1fr] gap-3"><span className="grid size-9 place-items-center rounded-md border border-slate-200 bg-white text-primary shadow-sm"><Icon className="size-4" /></span><div><div className="flex items-center gap-2"><span className="font-mono text-[10px] text-slate-400">0{index + 1}</span><h3 className="text-sm font-semibold text-slate-900">{title}</h3></div><p className="mt-1 text-sm leading-6 text-slate-600">{body}</p></div></div>)}<Separator /><div className="flex gap-2 text-xs leading-5 text-slate-500"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" /><span>All analysis runs locally. The uploaded figure is never transmitted.</span></div></CardContent>
    </Card>
  );
}

export function PreflightApp() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>();
  const [analysis, setAnalysis] = useState<ImageAnalysis>();
  const [journalId, setJournalId] = useState("nature");
  const [figureType, setFigureType] = useState<FigureType>("diagram");
  const [widthMm, setWidthMm] = useState(89);
  const [widthDraft, setWidthDraft] = useState("89");
  const journal = JOURNALS.find((item) => item.id === journalId) ?? JOURNALS[0];
  const checks = useMemo(() => analysis && fileName ? buildChecks({ pixelWidth: analysis.width, pixelHeight: analysis.height, fileName, widthMm, journal, figureType, colorRisk: analysis.colorRisk }) : [], [analysis, fileName, widthMm, journal, figureType]);
  const failures = checks.filter((check) => check.status === "fail").length;
  const warnings = checks.filter((check) => check.status === "warn").length;
  const sourceChecks = checks.filter((check) => check.scope === "source").length;
  const resolutionValue = checks.find((check) => check.id === "resolution")?.value ?? "Pending";

  const handleFile = useCallback(async (file: File) => {
    setPhase("analyzing"); setError(null); setAnalysis(undefined); setFileName(file.name);
    try { setAnalysis(await analyzeImage(file)); setPhase("complete"); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "The image could not be analyzed."); setPhase("error"); }
  }, []);
  const rejectFile = useCallback((message: string) => { setError(message); setPhase("error"); }, []);
  const reset = () => { setPhase("idle"); setError(null); setAnalysis(undefined); setFileName(undefined); };
  const changeJournal = (value: string) => { const next = JOURNALS.find((item) => item.id === value) ?? JOURNALS[0]; setJournalId(value); setWidthMm(next.columnWidthMm); setWidthDraft(String(next.columnWidthMm)); };
  const commitWidth = (value = widthDraft) => { const next = Math.max(20, Math.min(300, Number(value) || journal.columnWidthMm)); setWidthMm(next); setWidthDraft(String(next)); };
  const chooseWidth = (value: number) => { setWidthMm(value); setWidthDraft(String(value)); };

  return (
    <main id="top" className="scientific-grid min-h-screen bg-slate-100 text-slate-950">
      <header className="border-b border-slate-800 bg-slate-950 text-white"><div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8"><div className="flex items-center gap-3"><div className="grid size-9 place-items-center rounded-md border border-cyan-200/20 bg-cyan-300/10"><Microscope className="size-5 text-cyan-300" /></div><div className="flex items-baseline gap-3"><p className="font-mono text-xs font-semibold tracking-[.2em] text-cyan-200">PREFLIGHT</p><span className="hidden text-xs text-slate-500 sm:inline">Publication figure workspace</span></div></div><div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-slate-400"><span className="size-1.5 rounded-full bg-emerald-400" /> Local analysis</div></div></header>
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between"><div><p className="font-mono text-[10px] font-semibold uppercase tracking-[.2em] text-primary">Scientific figure QA</p><h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">{phase === "complete" ? "Readiness report" : "Preflight a figure for publication"}</h1><p className="mt-1 max-w-2xl text-sm text-slate-600">{phase === "complete" ? "File evidence, publisher rules, and source-artwork confirmations in one decision view." : "Choose the target specification, inspect the export, and leave with an exact remediation plan."}</p></div>{phase === "complete" && <Button variant="outline" className="bg-white" onClick={reset}><RotateCcw className="size-4" /> New figure</Button>}</div>
        <ProfileBar journalId={journalId} onChange={changeJournal} />

        {phase !== "complete" || !analysis || !fileName ? <div className="grid items-stretch gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(320px,.55fr)]"><UploadCard phase={phase} error={error} onFile={handleFile} onReject={rejectFile} onSample={() => handleFile(createSampleFile())} onReset={reset} fileName={fileName} /><IntakeGuide /></div> : <>
          <section className={cn("mb-6 overflow-hidden rounded-lg text-white shadow-xl", failures ? "bg-slate-950" : "bg-emerald-950")} aria-labelledby="report-verdict">
            <div className="grid lg:grid-cols-[minmax(0,1.25fr)_repeat(3,minmax(140px,.45fr))]"><div className="flex items-start gap-4 border-b border-white/10 p-6 lg:border-b-0 lg:border-r"><span className={cn("grid size-11 shrink-0 place-items-center rounded-full", failures ? "bg-red-400/15 text-red-300" : "bg-emerald-400/15 text-emerald-300")}>{failures ? <X className="size-5" /> : <Check className="size-5" />}</span><div><p className="font-mono text-[10px] uppercase tracking-[.18em] text-slate-400">Decision</p><h2 id="report-verdict" className="mt-1 text-2xl font-semibold">{failures ? "Not ready to submit" : "Ready for final review"}</h2><p className="mt-2 text-sm leading-6 text-slate-300">{failures ? "Resolve the blocking file findings, then confirm the source-artwork checklist." : "Automated checks pass. Complete the source-artwork confirmations before submission."}</p></div></div>{[[`${failures}`, "Blocking findings"], [resolutionValue, "Placed resolution"], [`${sourceChecks}`, "Source checks"]].map(([value,label]) => <div key={label} className="border-b border-white/10 px-6 py-5 last:border-b-0 lg:border-b-0 lg:border-r lg:last:border-r-0"><p className="font-mono text-xl font-semibold text-cyan-200">{value}</p><p className="mt-1 text-xs text-slate-400">{label}</p></div>)}</div>
          </section>
          <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,.92fr)_minmax(480px,1.08fr)]">
            <div className="order-2 min-w-0 space-y-4 xl:order-1 xl:sticky xl:top-6"><FigurePreview analysis={analysis} fileName={fileName} /><ColorProof analysis={analysis} /></div>
            <div className="order-1 min-w-0 space-y-4 xl:order-2">
              <Card className="border-0 bg-white shadow-sm ring-1 ring-slate-200"><CardHeader className="border-b border-slate-200 pb-4"><div className="flex items-center gap-2"><SlidersHorizontal className="size-4 text-primary" /><CardTitle className="text-base">Placement assumptions</CardTitle></div><CardDescription>Adjust the final use; measurements update instantly.</CardDescription></CardHeader><CardContent className="grid gap-4 pt-5 sm:grid-cols-2"><fieldset className="space-y-2"><legend className="text-xs font-semibold uppercase tracking-wide text-slate-500">Figure content</legend><div className="grid grid-cols-2 gap-2">{(["diagram", "photo"] as FigureType[]).map((type) => <Button key={type} type="button" variant={figureType === type ? "default" : "outline"} aria-pressed={figureType === type} onClick={() => setFigureType(type)} className="capitalize">{type}</Button>)}</div></fieldset><div className="space-y-2"><Label htmlFor="width" className="text-xs font-semibold uppercase tracking-wide text-slate-500">Final print width</Label><div className="flex gap-2"><input id="width" type="number" inputMode="decimal" min="20" max="300" value={widthDraft} onChange={(event) => setWidthDraft(event.target.value)} onBlur={(event) => commitWidth(event.currentTarget.value)} onKeyDown={(event) => { if (event.key === "Enter") { commitWidth(event.currentTarget.value); event.currentTarget.blur(); } }} className="h-9 min-w-0 flex-1 rounded-md border bg-white px-3 font-mono text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" /><span className="grid h-9 place-items-center rounded-md bg-slate-100 px-3 font-mono text-xs text-slate-500">mm</span></div><div className="flex gap-2"><Button type="button" size="sm" variant="outline" className="h-7 flex-1 text-xs" onClick={() => chooseWidth(journal.columnWidthMm)}>Single · {journal.columnWidthMm}</Button><Button type="button" size="sm" variant="outline" className="h-7 flex-1 text-xs" onClick={() => chooseWidth(journal.fullWidthMm)}>Double · {journal.fullWidthMm}</Button></div></div></CardContent></Card>
              <NextActions checks={checks} />
              <Card className="overflow-hidden border-0 bg-white shadow-sm ring-1 ring-slate-200"><CardHeader className="border-b border-slate-200 bg-slate-50/70"><div className="flex items-start justify-between gap-4"><div><p className="font-mono text-[10px] uppercase tracking-[.18em] text-slate-400">Detailed findings</p><CardTitle className="mt-1 text-xl">Evidence and remediation</CardTitle><CardDescription className="mt-1">{failures} blockers · {warnings} review items</CardDescription></div><Badge className={failures ? "bg-red-600" : "bg-emerald-600"}>{failures ? `${failures} to fix` : "Pass"}</Badge></div></CardHeader><CardContent className="p-5"><ul className="divide-y divide-slate-200">{checks.map((check) => <ResultItem key={check.id} result={check} />)}</ul></CardContent></Card>
              <Alert className="bg-white"><Info className="size-4" /><AlertTitle>Evidence boundary</AlertTitle><AlertDescription>{journal.note} Source-artwork checks are reminders, not automated validation. {journal.id === "nature" && <a className="ml-1 font-medium underline underline-offset-2" href="https://research-figure-guide.nature.com/figures/building-and-exporting-figure-panels/" target="_blank" rel="noreferrer">Open Nature guidance</a>}</AlertDescription></Alert>
            </div>
          </div>
        </>}
      </div>
      <footer className="border-t border-slate-200 bg-white"><div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 py-5 font-mono text-[10px] uppercase tracking-wide text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8"><p>Concept prototype · Not an official BioRender product · Illustrative color simulation</p><a className="inline-flex items-center gap-1 font-medium text-slate-700 hover:underline" href="#top">Back to top <ArrowRight className="size-3 -rotate-90" /></a></div></footer>
    </main>
  );
}
