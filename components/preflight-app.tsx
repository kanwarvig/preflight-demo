"use client";

import Image from "next/image";
import { useCallback, useMemo, useState } from "react";
import { useDropzone, type FileRejection } from "react-dropzone";
import { AlertCircle, ArrowRight, Check, ChevronDown, FileImage, FlaskConical, Info, Lightbulb, LoaderCircle, LockKeyhole, RotateCcw, ShieldCheck, Sparkles, Upload, X } from "lucide-react";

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

function StepRail({ phase }: { phase: Phase }) {
  const active = phase === "idle" ? 0 : phase === "analyzing" ? 1 : 2;
  return (
    <ol aria-label="Preflight workflow" className="grid grid-cols-3 gap-2 rounded-xl border bg-card p-2 shadow-sm">
      {["Add figure", "Analyze", "Review"].map((label, index) => (
        <li key={label} className={cn("flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground sm:text-sm", index === active && "bg-primary text-primary-foreground", index < active && "text-emerald-700")} aria-current={index === active ? "step" : undefined}>
          <span className={cn("grid size-5 shrink-0 place-items-center rounded-full border text-[10px]", index < active && "border-emerald-600 bg-emerald-600 text-white", index === active && "border-primary-foreground/40")}>{index < active ? <Check className="size-3" /> : index + 1}</span>
          <span className="truncate">{label}</span>
        </li>
      ))}
    </ol>
  );
}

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
    <Card className="overflow-hidden border-border/80 shadow-xl shadow-slate-950/5">
      <CardHeader className="border-b bg-muted/30">
        <div className="flex items-start justify-between gap-4">
          <div><CardTitle className="text-lg">Your figure</CardTitle><CardDescription>Upload an exported raster image. Nothing leaves this browser.</CardDescription></div>
          {fileName && <Button variant="ghost" size="sm" onClick={onReset}><RotateCcw className="size-4" /> Start over</Button>}
        </div>
      </CardHeader>
      <CardContent className="p-4 sm:p-6">
        <div {...getRootProps({ className: cn("relative grid min-h-64 place-items-center overflow-hidden rounded-xl border border-dashed bg-[radial-gradient(circle_at_top,rgba(59,130,246,.10),transparent_55%)] p-6 text-center transition", isDragActive ? "border-primary bg-primary/5 ring-4 ring-primary/10" : "border-border hover:border-primary/60", phase === "analyzing" && "pointer-events-none") })}>
          <input {...getInputProps()} aria-label="Choose a scientific figure image" />
          <div className="mx-auto max-w-md">
            <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl border bg-background shadow-sm"><Upload className="size-6 text-primary" /></div>
            <h2 className="text-balance text-xl font-semibold">{isDragActive ? "Drop the figure here" : "Drop a figure to begin"}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">PNG, JPEG, WebP, or browser-supported TIFF · up to 25 MB</p>
            <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
              <Button onClick={open} disabled={phase === "analyzing"}><FileImage className="size-4" /> Choose image</Button>
              <Button variant="outline" onClick={onSample} disabled={phase === "analyzing"}><FlaskConical className="size-4" /> Try sample</Button>
            </div>
            <p className="mt-5 inline-flex items-center gap-1.5 text-xs text-muted-foreground"><LockKeyhole className="size-3.5" /> Local analysis only—no upload to a server</p>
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
    <main id="top" className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(37,99,235,.10),transparent_30rem),linear-gradient(to_bottom,#fafafa,#f4f4f5)]">
      <header className="border-b bg-background/85 backdrop-blur"><div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6"><div className="flex items-center gap-3"><div className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm"><Sparkles className="size-5" /></div><div><p className="font-mono text-xs font-semibold tracking-[0.18em] text-primary">PREFLIGHT</p><p className="text-sm text-muted-foreground">Scientific figure readiness</p></div></div><Badge variant="outline" className="hidden gap-1.5 sm:inline-flex"><ShieldCheck className="size-3.5 text-emerald-600" /> Browser-only analysis</Badge></div></header>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
        {phase === "complete" ? <section className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><Badge className="mb-3 bg-emerald-600">Report ready</Badge><h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Submission readiness</h1><p className="mt-2 text-muted-foreground">Review file-derived findings first, then confirm requirements in the editable source.</p></div><Button variant="outline" onClick={reset}><RotateCcw className="size-4" /> New figure</Button></section> : <><section className="mx-auto mb-8 max-w-3xl text-center"><Badge variant="secondary" className="mb-4">Publisher-aware figure preflight</Badge><h1 className="text-balance text-3xl font-semibold tracking-tight sm:text-5xl">Know what is ready—and what still needs source review.</h1><p className="mx-auto mt-4 max-w-2xl text-pretty text-base leading-7 text-muted-foreground sm:text-lg">Apply a target profile, check what a raster can prove, and get clear next steps without uploading unpublished work.</p></section><div className="mx-auto mb-6 max-w-2xl"><StepRail phase={phase} /></div></>}

        {phase !== "complete" || !analysis || !fileName ? <div className="mx-auto max-w-3xl"><UploadCard phase={phase} error={error} onFile={handleFile} onReject={rejectFile} onSample={() => handleFile(createSampleFile())} onReset={reset} fileName={fileName} /></div> : (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(360px,.95fr)]">
            <div className="order-2 min-w-0 space-y-4 lg:order-1 lg:sticky lg:top-6"><FigurePreview analysis={analysis} fileName={fileName} /><ColorProof analysis={analysis} /></div>
            <div className="order-1 min-w-0 space-y-4 lg:order-2">
              <Card><CardHeader className="pb-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><CardTitle className="text-lg">Target profile</CardTitle><CardDescription>Set the final placement; every result recalculates instantly.</CardDescription></div><Badge variant={journal.verified ? "default" : "secondary"}>{journal.verified ? "Publisher-verified" : "Planning only"}</Badge></div></CardHeader><CardContent className="grid gap-4 sm:grid-cols-2"><div className="space-y-2 sm:col-span-2"><Label htmlFor="journal">Journal / profile</Label><Select value={journalId} onValueChange={changeJournal}><SelectTrigger id="journal" className="w-full"><SelectValue /></SelectTrigger><SelectContent>{JOURNALS.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent></Select></div><fieldset className="space-y-2"><legend className="text-sm font-medium">Figure content</legend><div className="grid grid-cols-2 gap-2">{(["diagram", "photo"] as FigureType[]).map((type) => <Button key={type} type="button" variant={figureType === type ? "default" : "outline"} aria-pressed={figureType === type} onClick={() => setFigureType(type)} className="capitalize">{type}</Button>)}</div></fieldset><div className="space-y-2"><Label htmlFor="width">Final print width (mm)</Label><input id="width" type="number" inputMode="decimal" min="20" max="300" value={widthDraft} onChange={(event) => setWidthDraft(event.target.value)} onBlur={(event) => commitWidth(event.currentTarget.value)} onKeyDown={(event) => { if (event.key === "Enter") { commitWidth(event.currentTarget.value); event.currentTarget.blur(); } }} className="h-9 w-full rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" /><div className="flex gap-2"><Button type="button" size="sm" variant="outline" className="h-7 flex-1 text-xs" onClick={() => chooseWidth(journal.columnWidthMm)}>Single · {journal.columnWidthMm}</Button><Button type="button" size="sm" variant="outline" className="h-7 flex-1 text-xs" onClick={() => chooseWidth(journal.fullWidthMm)}>Double · {journal.fullWidthMm}</Button></div></div></CardContent></Card>
              <Card className="overflow-hidden"><CardHeader className={cn("border-b", failures ? "bg-red-500/5" : "bg-emerald-500/5")}><div className="flex items-start justify-between gap-4"><div><CardTitle className="text-xl">{failures ? "Not ready to submit" : "Ready for final review"}</CardTitle><CardDescription className="mt-1">{failures ? `${failures} blocking issue${failures === 1 ? "" : "s"} and ${warnings} manual check${warnings === 1 ? "" : "s"}.` : `No blocking issues detected; ${warnings} manual check${warnings === 1 ? "" : "s"} remain.`}</CardDescription></div><Badge className={failures ? "bg-red-600" : "bg-emerald-600"}>{failures ? `${failures} to fix` : "Pass"}</Badge></div></CardHeader><CardContent className="p-5"><ul className="divide-y">{checks.map((check) => <ResultItem key={check.id} result={check} />)}</ul></CardContent></Card>
              <NextActions checks={checks} />
              <Alert><Info className="size-4" /><AlertTitle>Transparent scope</AlertTitle><AlertDescription>{journal.note} File checks use this preview’s pixels and dimensions. Source-artwork checks are reminders, not automated validation. {journal.id === "nature" && <a className="ml-1 font-medium underline underline-offset-2" href="https://research-figure-guide.nature.com/figures/building-and-exporting-figure-panels/" target="_blank" rel="noreferrer">Open Nature guidance</a>}</AlertDescription></Alert>
            </div>
          </div>
        )}
      </div>
      <footer className="border-t bg-background"><div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-xs leading-5 text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6"><p>Concept prototype · Not an official BioRender product · Color simulation is illustrative, not clinical.</p><a className="inline-flex items-center gap-1 font-medium text-foreground hover:underline" href="#top">Back to top <ArrowRight className="size-3 -rotate-90" /></a></div></footer>
    </main>
  );
}
