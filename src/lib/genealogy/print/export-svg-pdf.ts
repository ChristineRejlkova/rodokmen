import { jsPDF } from "jspdf";

import type { PrintPaperFormat } from "./print-paper";
import { getPaperSpecWithPixels } from "./print-paper";

/** JPEG kvalita — vhodné pro tiskárnu při velkém rozlišení (menší PDF než PNG). */
const PRINT_JPEG_QUALITY = 0.95;

/** ViewBox šablony — export drží stejný poměr, ať nevzniknou pruhy. */
const SVG_ASPECT = 594 / 420;

/** Barva okraje pergamenu (ne krémová díra / bílá). */
const PARCHMENT_EDGE = "#DFD0BB";

const BACKGROUND_HREF_FALLBACK = "/assets/rodokmen-raster.png";

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () =>
      reject(new Error("Nepodařilo se načíst podklad šablony."));
    reader.readAsDataURL(blob);
  });
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () =>
      reject(new Error("Nepodařilo se načíst obrázek pro export."));
    image.src = url;
  });
}

async function fetchAsDataUrl(url: string): Promise<string> {
  const absolute = url.startsWith("http")
    ? url
    : new URL(url, window.location.origin).href;
  const response = await fetch(absolute);
  if (!response.ok) {
    throw new Error(`Nepodařilo se načíst podklad: ${url}`);
  }
  return blobToDataUrl(await response.blob());
}

/** Najde href podkladového <image> ve vyplněném SVG. */
function extractBackgroundHref(svgMarkup: string): string {
  const imageTag = svgMarkup.match(/<image\b[^>]*>/i)?.[0] ?? "";
  const href =
    imageTag.match(/\b(?:href|xlink:href)="([^"]+)"/i)?.[1] ??
    BACKGROUND_HREF_FALLBACK;
  return href;
}

/** Odstraní podkladové <image>, zůstanou jen popisky (kreslí se přes bitmapu). */
function stripBackgroundImages(svgMarkup: string): string {
  return svgMarkup.replace(/<image\b[^>]*\/?>/gi, "");
}

/**
 * Nastaví pixelovou velikost a zakáže letterbox (meet → bílé/krémové pruhy).
 */
function prepareSvgForExport(
  svgMarkup: string,
  widthPx: number,
  heightPx: number,
): string {
  return svgMarkup.replace(/<svg\b([^>]*)>/i, (_full, attrs: string) => {
    let cleaned = String(attrs)
      .replace(/\swidth="[^"]*"/gi, "")
      .replace(/\sheight="[^"]*"/gi, "")
      .replace(/\spreserveAspectRatio="[^"]*"/gi, "")
      .replace(/\sstyle="[^"]*"/gi, "");
    return (
      `<svg${cleaned} width="${widthPx}" height="${heightPx}" ` +
      `preserveAspectRatio="none" style="background:transparent">`
    );
  });
}

/** Vykreslí obrázek tak, aby pokryl celý canvas (cover + střed), bez pruhů. */
function drawImageCover(
  context: CanvasRenderingContext2D,
  image: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  destWidth: number,
  destHeight: number,
): void {
  const scale = Math.max(destWidth / sourceWidth, destHeight / sourceHeight);
  const drawW = sourceWidth * scale;
  const drawH = sourceHeight * scale;
  const x = (destWidth - drawW) / 2;
  const y = (destHeight - drawH) / 2;
  // Lehký overscan proti subpixelovým mezerám na okrajích
  context.drawImage(image, x - 1, y - 1, drawW + 2, drawH + 2);
}

async function drawSvgMarkup(
  context: CanvasRenderingContext2D,
  svgMarkup: string,
  widthPx: number,
  heightPx: number,
): Promise<void> {
  const sized = prepareSvgForExport(svgMarkup, widthPx, heightPx);
  const blob = new Blob([sized], { type: "image/svg+xml;charset=utf-8" });
  const objectUrl = URL.createObjectURL(blob);

  try {
    const image = await loadImage(objectUrl);
    await image.decode().catch(() => undefined);
    context.drawImage(image, 0, 0, widthPx, heightPx);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Canvas v poměru šablony 594:420 (vejde se do stránky papíru).
 * Tím pádem SVG ani podklad nedělají letterbox.
 */
function canvasSizeForPaper(
  exportWidthPx: number,
  exportHeightPx: number,
): { widthPx: number; heightPx: number } {
  const paperAspect = exportWidthPx / exportHeightPx;

  if (paperAspect >= SVG_ASPECT) {
    const heightPx = exportHeightPx;
    const widthPx = Math.round(heightPx * SVG_ASPECT);
    return { widthPx, heightPx };
  }

  const widthPx = exportWidthPx;
  const heightPx = Math.round(widthPx / SVG_ASPECT);
  return { widthPx, heightPx };
}

/**
 * Podklad (PNG) + textové SVG zvlášť — blob SVG jinak často nestihne
 * dokreslit vnořený <image> a PDF zůstane bez pozadí.
 */
export async function rasterizeRodokmenSvg(
  svgMarkup: string,
  widthPx: number,
  heightPx: number,
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement("canvas");
  canvas.width = widthPx;
  canvas.height = heightPx;
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Prohlížeč nepodporuje canvas export.");
  }

  context.fillStyle = PARCHMENT_EDGE;
  context.fillRect(0, 0, widthPx, heightPx);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";

  const backgroundHref = extractBackgroundHref(svgMarkup);
  const backgroundDataUrl = backgroundHref.startsWith("data:")
    ? backgroundHref
    : await fetchAsDataUrl(backgroundHref);
  const background = await loadImage(backgroundDataUrl);
  await background.decode().catch(() => undefined);
  drawImageCover(
    context,
    background,
    background.naturalWidth || background.width,
    background.naturalHeight || background.height,
    widthPx,
    heightPx,
  );

  const labelsSvg = stripBackgroundImages(svgMarkup);
  await drawSvgMarkup(context, labelsSvg, widthPx, heightPx);

  return canvas;
}

/**
 * Vysoké rozlišení PDF z vyplněného SVG — vhodné poslat tiskárně (A1/A2 @ 300 DPI).
 */
export async function downloadRodokmenSvgPdf(
  svgMarkup: string,
  format: PrintPaperFormat,
): Promise<void> {
  const paper = getPaperSpecWithPixels(format);
  const { widthPx, heightPx } = canvasSizeForPaper(
    paper.exportWidthPx,
    paper.exportHeightPx,
  );
  const canvas = await rasterizeRodokmenSvg(svgMarkup, widthPx, heightPx);

  const imageData = canvas.toDataURL("image/jpeg", PRINT_JPEG_QUALITY);

  if (!imageData || imageData.length < 100) {
    throw new Error("Export se nepodařil — prázdný náhled rodokmenu.");
  }

  const pdf = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format,
    compress: true,
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();

  // Celá stránka (bez okrajů); poměr A-série vs šablona se liší max. o zlomky %
  pdf.addImage(
    imageData,
    "JPEG",
    0,
    0,
    pageWidth,
    pageHeight,
    undefined,
    "SLOW",
  );

  pdf.save(`rodokmen-${format}-${paper.exportDpi}dpi.pdf`);
}
