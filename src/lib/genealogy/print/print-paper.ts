export type PrintPaperFormat = "a3" | "a2";

export type PrintPaperSpec = {
  id: PrintPaperFormat;
  label: string;
  subtitle: string;
  widthMm: number;
  heightMm: number;
  previewMaxWidth: number;
};

export const EXPORT_DPI = 200;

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
  a3: {
    id: "a3",
    label: "A3",
    subtitle: "420 × 297 mm · na šířku",
    widthMm: 420,
    heightMm: 297,
    previewMaxWidth: 720,
  },
  a2: {
    id: "a2",
    label: "A2",
    subtitle: "594 × 420 mm · na šířku",
    widthMm: 594,
    heightMm: 420,
    previewMaxWidth: 960,
  },
};

export type PrintPaperSpecWithPixels = PrintPaperSpec & {
  exportWidthPx: number;
  exportHeightPx: number;
};

export function getPaperSpecWithPixels(format: PrintPaperFormat): PrintPaperSpecWithPixels {
  const spec = PRINT_PAPER_FORMATS[format];
  const pixels = paperSizeToPixels(spec.widthMm, spec.heightMm);

  return {
    ...spec,
    exportWidthPx: pixels.width,
    exportHeightPx: pixels.height,
  };
}
