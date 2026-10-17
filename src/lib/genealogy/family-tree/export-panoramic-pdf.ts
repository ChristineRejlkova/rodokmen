import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";

import {
  prepareExportRootForHtml2Canvas,
  sanitizeCloneForHtml2Canvas,
} from "@/lib/genealogy/print/inline-export-styles";

/**
 * High-resolution PDF export of a panoramic FamilyTree viewport.
 * Page size matches the SVG canvas aspect ratio (Geneagram-style).
 */
export async function downloadPanoramicTreePdf(
  element: HTMLElement,
  canvasWidth: number,
  canvasHeight: number,
): Promise<void> {
  const scale = Math.min(2.5, Math.max(1.25, 2400 / canvasWidth));

  const restore = prepareExportRootForHtml2Canvas(element);

  try {
    const raster = await html2canvas(element, {
      scale,
      useCORS: true,
      allowTaint: false,
      backgroundColor: "#f3ead8",
      logging: false,
      onclone: (clonedDocument, clonedElement) => {
        sanitizeCloneForHtml2Canvas(clonedDocument, clonedElement);
      },
    });

    const imageData = raster.toDataURL("image/png");

    if (!imageData || imageData.length < 100) {
      throw new Error("Export se nepodařil — prázdný náhled rodokmenu.");
    }

    // PDF v mm — zachovat poměr stran canvasu (1 CSS px ≈ 0.2646 mm @ 96dpi base)
    const widthMm = canvasWidth * 0.264583;
    const heightMm = canvasHeight * 0.264583;

    const pdf = new jsPDF({
      orientation: widthMm >= heightMm ? "landscape" : "portrait",
      unit: "mm",
      format: [widthMm, heightMm],
      compress: true,
    });

    pdf.addImage(
      imageData,
      "PNG",
      0,
      0,
      widthMm,
      heightMm,
      undefined,
      "SLOW",
    );
    pdf.save("rodokmen-panorama.pdf");
  } finally {
    restore();
  }
}
