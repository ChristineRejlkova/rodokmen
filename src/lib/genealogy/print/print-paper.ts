export type PrintPaperFormat = "a2" | "a1" | "a3";

export type PrintPaperSpec = {
  id: PrintPaperFormat;
  label: string;
  subtitle: string;
  widthMm: number;
  heightMm: number;
  previewMaxWidth: number;
};

/** Tiskárenská kvalita (velkoformát A1/A2). */
export const EXPORT_DPI = 300;

export function paperSizeToPixels(
  widthMm: number,
  heightMm: number,
  dpi = EXPORT_DPI,
): { width: number; height: number } {
  return {
    width: Math.round((widthMm / 25.4) * dpi),
    height: Math.round((heightMm / 25.4) * dpi),
  };
}

export const PRINT_PAPER_FORMATS: Record<PrintPaperFormat, PrintPaperSpec> = {
  a2: {
    id: "a2",
    label: "A2",
    subtitle: "594 × 420 mm · na šířku · tiskárna",
    widthMm: 594,
    heightMm: 420,
    previewMaxWidth: 960,
  },
  a1: {
    id: "a1",
    label: "A1",
    subtitle: "841 × 594 mm · na šířku · tiskárna",
    widthMm: 841,
    heightMm: 594,
    previewMaxWidth: 1100,
  },
  a3: {
    id: "a3",
    label: "A3",
    subtitle: "420 × 297 mm · na šířku",
    widthMm: 420,
    heightMm: 297,
    previewMaxWidth: 720,
  },
};

export type PrintPaperSpecWithPixels = PrintPaperSpec & {
  exportWidthPx: number;
  exportHeightPx: number;
  exportDpi: number;
};

export function getPaperSpecWithPixels(
  format: PrintPaperFormat,
  dpi = EXPORT_DPI,
): PrintPaperSpecWithPixels {
  const spec = PRINT_PAPER_FORMATS[format];
  const pixels = paperSizeToPixels(spec.widthMm, spec.heightMm, dpi);

  return {
    ...spec,
    exportWidthPx: pixels.width,
    exportHeightPx: pixels.height,
    exportDpi: dpi,
  };
}
