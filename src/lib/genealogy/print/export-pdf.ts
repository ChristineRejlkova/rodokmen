import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";

import { createExportCaptureHost } from "./export-capture-host";
import {
  prepareExportRootForHtml2Canvas,
  sanitizeCloneForHtml2Canvas,
} from "./inline-export-styles";
import type { PrintPaperFormat } from "./print-paper";
import { getPaperSpecWithPixels } from "./print-paper";

async function waitForImages(root: HTMLElement): Promise<void> {
  const images = Array.from(root.querySelectorAll("img"));

  await Promise.all(
    images.map(
      (image) =>
        new Promise<void>((resolve) => {
          if (image.complete) {
            resolve();
            return;
          }

          image.addEventListener("load", () => resolve(), { once: true });
          image.addEventListener("error", () => resolve(), { once: true });
        }),
    ),
  );
}

async function settleLayout(): Promise<void> {
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve());
    });
  });
}

export async function downloadRodokmenPdf(
  element: HTMLElement,
  format: PrintPaperFormat,
): Promise<void> {
  const paper = getPaperSpecWithPixels(format);

  await waitForImages(element);
  await settleLayout();

  const restoreSourceStyles = prepareExportRootForHtml2Canvas(element);

  let captureHost: Awaited<ReturnType<typeof createExportCaptureHost>> | null =
    null;
  let restoreCaptureStyles: (() => void) | null = null;

  try {
    captureHost = await createExportCaptureHost(
      element,
      paper.exportWidthPx,
      paper.exportHeightPx,
    );

    restoreCaptureStyles = prepareExportRootForHtml2Canvas(captureHost.root);

    const canvas = await html2canvas(captureHost.root, {
      scale: 1,
      useCORS: true,
      allowTaint: false,
      backgroundColor: "#FBF9F5",
      logging: false,
      width: paper.exportWidthPx,
      height: paper.exportHeightPx,
      windowWidth: paper.exportWidthPx,
      windowHeight: paper.exportHeightPx,
      scrollX: 0,
      scrollY: 0,
      x: 0,
      y: 0,
      onclone: (clonedDocument, clonedElement) => {
        sanitizeCloneForHtml2Canvas(clonedDocument, clonedElement);
      },
    });

    const pdf = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format,
      compress: true,
    });

    const imageData = canvas.toDataURL("image/png");

    if (!imageData || imageData.length < 100) {
      throw new Error("Export se nepodařil — prázdný náhled rodokmenu.");
    }

    pdf.addImage(
      imageData,
      "PNG",
      0,
      0,
      paper.widthMm,
      paper.heightMm,
      undefined,
      "SLOW",
    );
    pdf.save(`rodokmen-${format}.pdf`);
  } finally {
    restoreCaptureStyles?.();
    captureHost?.dispose();
    restoreSourceStyles();
  }
}
