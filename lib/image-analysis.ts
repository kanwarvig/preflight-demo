import { extractPalette, findColorRisk, simulateColor, type PaletteColor, type Simulation, type VectorInspection } from "@/lib/preflight";
import { readColorProfile, type ColorProfile } from "@/lib/color-profile";

export type ImageAnalysis = {
  width: number;
  height: number;
  previewUrl: string;
  simulationUrls: Record<Simulation, string>;
  palette: PaletteColor[];
  colorRisk: number | null;
  colorProfile?: ColorProfile;
  vectorInspection?: VectorInspection;
};

const MAX_ANALYSIS_EDGE = 640;
const PREVIEW_WIDTH = 420;

type DecodedImage = ImageBitmap | HTMLImageElement;

function decodedSize(image: DecodedImage) {
  return image instanceof ImageBitmap ? { width: image.width, height: image.height } : { width: image.naturalWidth, height: image.naturalHeight };
}

function canvasFor(image: DecodedImage, maxWidth: number) {
  const size = decodedSize(image);
  const scale = Math.min(1, maxWidth / size.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(size.width * scale));
  canvas.height = Math.max(1, Math.round(size.height * scale));
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas analysis is unavailable in this browser.");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return { canvas, context };
}

async function decodeImage(file: File): Promise<{ image: DecodedImage; close: () => void }> {
  if (file.type === "image/svg+xml" || file.name.toLowerCase().endsWith(".svg")) {
    const url = URL.createObjectURL(file);
    const image = new window.Image();
    image.src = url;
    try {
      await image.decode();
      return { image, close: () => URL.revokeObjectURL(url) };
    } catch (error) {
      URL.revokeObjectURL(url);
      throw error;
    }
  }
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  return { image: bitmap, close: () => bitmap.close() };
}

function simulationDataUrl(source: HTMLCanvasElement, type: Simulation) {
  const canvas = document.createElement("canvas");
  canvas.width = source.width;
  canvas.height = source.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas simulation is unavailable in this browser.");
  context.drawImage(source, 0, 0);
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  for (let index = 0; index < pixels.data.length; index += 4) {
    const [r, g, b] = simulateColor([pixels.data[index], pixels.data[index + 1], pixels.data[index + 2]], type);
    pixels.data[index] = r;
    pixels.data[index + 1] = g;
    pixels.data[index + 2] = b;
  }
  context.putImageData(pixels, 0, 0);
  return canvas.toDataURL("image/jpeg", 0.86);
}

export async function analyzeImage(file: File): Promise<ImageAnalysis> {
  const colorProfile = readColorProfile(file);
  let decoded: Awaited<ReturnType<typeof decodeImage>>;
  try {
    decoded = await decodeImage(file);
  } catch {
    throw new Error("This browser could not decode the image. Try a plain SVG, PNG, or JPEG export; TIFF support varies by browser.");
  }
  try {
    let vectorInspection: VectorInspection | undefined;
    if (file.type === "image/svg+xml" || file.name.toLowerCase().endsWith(".svg")) {
      const document = new DOMParser().parseFromString(await file.text(), "image/svg+xml");
      if (document.querySelector("parsererror") || document.documentElement.localName !== "svg") throw new Error("The SVG document is not valid XML.");
      const linkedElements = [...document.querySelectorAll("image, use")];
      vectorInspection = {
        kind: "svg",
        hasVectorElements: Boolean(document.querySelector("path, rect, circle, ellipse, line, polyline, polygon, text")),
        hasEditableText: Boolean(document.querySelector("text")),
        hasEmbeddedRaster: Boolean(document.querySelector("image")),
        hasScripts: Boolean(document.querySelector("script")),
        hasExternalReferences: linkedElements.some((element) => { const href = element.getAttribute("href") ?? element.getAttribute("xlink:href") ?? ""; return Boolean(href && !href.startsWith("#") && !href.startsWith("data:")); }),
      };
    }
    const size = decodedSize(decoded.image);
    const analysis = canvasFor(decoded.image, MAX_ANALYSIS_EDGE);
    const pixels = analysis.context.getImageData(0, 0, analysis.canvas.width, analysis.canvas.height);
    const palette = extractPalette(pixels.data);
    const preview = canvasFor(decoded.image, PREVIEW_WIDTH).canvas;
    return {
      width: size.width,
      height: size.height,
      previewUrl: preview.toDataURL("image/jpeg", 0.9),
      simulationUrls: {
        deuteranopia: simulationDataUrl(preview, "deuteranopia"),
        protanopia: simulationDataUrl(preview, "protanopia"),
      },
      palette,
      colorRisk: findColorRisk(palette),
      colorProfile: await colorProfile,
      vectorInspection,
    };
  } finally {
    decoded.close();
  }
}

export function createSampleFile() {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 700;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is unavailable in this browser.");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#dc4541";
  context.beginPath(); context.arc(310, 250, 110, 0, Math.PI * 2); context.fill();
  context.fillStyle = "#4ea349";
  context.beginPath(); context.arc(890, 250, 110, 0, Math.PI * 2); context.fill();
  context.strokeStyle = "#20242d"; context.lineWidth = 8;
  context.beginPath(); context.moveTo(435, 250); context.lineTo(750, 250); context.stroke();
  context.fillStyle = "#20242d";
  context.beginPath(); context.moveTo(770, 250); context.lineTo(730, 228); context.lineTo(730, 272); context.fill();
  context.fillStyle = "#3156ca"; context.fillRect(205, 480, 790, 120);
  context.fillStyle = "#fff"; context.textAlign = "center"; context.font = "600 34px Arial";
  context.fillText("Active", 310, 262); context.fillText("Inhibited", 890, 262); context.fillText("Downstream effect", 600, 552);
  const data = atob(canvas.toDataURL("image/png").split(",")[1]);
  const bytes = Uint8Array.from(data, (character) => character.charCodeAt(0));
  return new File([bytes], "sample-pathway-figure.png", { type: "image/png" });
}
