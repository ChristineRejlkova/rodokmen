"use client";

import { Download, Loader2, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { AdaptiveArtTree } from "@/components/genealogy/AdaptiveArtTree";
import { RodokmenSvgPreviewView } from "@/components/genealogy/RodokmenSvgPreview";
import { useRodokmenFilledImage } from "@/lib/genealogy/family-tree/use-rodokmen-filled-image";
import { downloadRodokmenPdf } from "@/lib/genealogy/print/export-pdf";
import { downloadRodokmenSvgPdf } from "@/lib/genealogy/print/export-svg-pdf";
import type { DateFormatMode } from "@/lib/genealogy/format-date";
import {
  EXPORT_DPI,
  getPaperSpecWithPixels,
  PRINT_PAPER_FORMATS,
  type PrintPaperFormat,
} from "@/lib/genealogy/print/print-paper";
import type { TreeTemplateId } from "@/lib/genealogy/tree-templates";
import type { GedcomPersonRecord } from "@/types/gedcom-frontend";

type PrintDialogProps = {
  isOpen: boolean;
  persons: GedcomPersonRecord[];
  rootId: string;
  template: TreeTemplateId;
  dateFormat?: DateFormatMode;
  onClose: () => void;
};

const FORMAT_ORDER: PrintPaperFormat[] = ["a2", "a1", "a3"];

export function PrintDialog({
  isOpen,
  persons,
  rootId,
  template,
  dateFormat = "numeric",
  onClose,
}: PrintDialogProps) {
  const [format, setFormat] = useState<PrintPaperFormat>("a2");
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const exportRef = useRef<HTMLDivElement>(null);

  const paper = useMemo(() => getPaperSpecWithPixels(format), [format]);
  const useRodokmenSvg = template === "roots";
  const filled = useRodokmenFilledImage(
    persons,
    rootId,
    dateFormat,
    isOpen && useRodokmenSvg,
  );

  const treePreview = useRodokmenSvg ? (
    <RodokmenSvgPreviewView
      svgMarkup={filled.svgMarkup}
      isLoading={filled.isLoading}
      error={filled.error}
      className="h-full w-full"
    />
  ) : (
    <AdaptiveArtTree
      persons={persons}
      rootId={rootId}
      template={template}
      dateFormat={dateFormat}
      fillParent
      className="h-full w-full"
    />
  );

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isExporting) {
        onClose();
      }
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isExporting, isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      setExportError(null);
    }
  }, [format, isOpen]);

  const canDownload =
    !isExporting &&
    (!useRodokmenSvg || (Boolean(filled.svgMarkup) && !filled.isLoading));

  const handleDownload = useCallback(async () => {
    setIsExporting(true);
    setExportError(null);

    try {
      if (useRodokmenSvg) {
        if (!filled.svgMarkup) {
          throw new Error("Nejdřív počkejte na vyplnění šablony rodokmenu.");
        }
        await downloadRodokmenSvgPdf(filled.svgMarkup, format);
        return;
      }

      const element = exportRef.current;
      if (!element) {
        throw new Error("Nepodařilo se připravit export rodokmenu.");
      }
      await downloadRodokmenPdf(element, format);
    } catch (error) {
      setExportError(
        error instanceof Error
          ? error.message
          : "Export do PDF se nezdařil. Zkuste to prosím znovu.",
      );
    } finally {
      setIsExporting(false);
    }
  }, [filled.svgMarkup, format, useRodokmenSvg]);

  if (!isOpen) {
    return null;
  }

  return (
    <div className="print-dialog-root fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
      <button
        type="button"
        aria-label="Zavřít dialog"
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]"
        onClick={isExporting ? undefined : onClose}
        disabled={isExporting}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="print-dialog-title"
        className="relative flex max-h-[calc(100dvh-1.5rem)] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:px-6">
          <div>
            <h2
              id="print-dialog-title"
              className="text-lg font-semibold text-slate-900"
            >
              Stáhnout PDF pro tiskárnu
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              A2 / A1 na šířku v {EXPORT_DPI} DPI — vhodné poslat přímo do
              tiskárny.
            </p>
          </div>

          <button
            type="button"
            aria-label="Zavřít"
            onClick={onClose}
            disabled={isExporting}
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex shrink-0 flex-wrap gap-2 border-b border-slate-100 bg-slate-50 px-4 py-3 sm:px-6">
          {FORMAT_ORDER.map((item) => {
            const spec = PRINT_PAPER_FORMATS[item];
            const isActive = format === item;

            return (
              <button
                key={item}
                type="button"
                disabled={isExporting}
                onClick={() => setFormat(item)}
                className={[
                  "rounded-lg px-4 py-2.5 text-left transition disabled:opacity-60",
                  isActive
                    ? "bg-slate-900 text-white shadow-sm"
                    : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100",
                ].join(" ")}
              >
                <span className="block text-sm font-semibold">{spec.label}</span>
                <span
                  className={[
                    "block text-xs",
                    isActive ? "text-slate-300" : "text-slate-500",
                  ].join(" ")}
                >
                  {spec.subtitle}
                </span>
              </button>
            );
          })}
        </div>

        <div className="min-h-0 flex-1 overflow-auto bg-[#E8E4DE] p-4 sm:p-8">
          <div
            className="mx-auto transition-[max-width] duration-300 ease-out"
            style={{ maxWidth: paper.previewMaxWidth }}
          >
            <div
              className={[
                "relative w-full overflow-hidden rounded-sm bg-[#FBF9F5] shadow-[0_20px_60px_rgba(0,0,0,0.18)] ring-1 ring-black/10",
                useRodokmenSvg
                  ? "min-h-[420px] aspect-[3/2]"
                  : "aspect-[420/297]",
              ].join(" ")}
            >
              <div className="pointer-events-none absolute left-3 top-3 z-30 rounded-md bg-black/55 px-2.5 py-1 text-[11px] font-medium tracking-wide text-white">
                {paper.label} · {EXPORT_DPI} DPI · náhled
              </div>

              {treePreview}
            </div>

            <p className="mt-3 text-center text-xs text-slate-600">
              Export: {paper.exportWidthPx} × {paper.exportHeightPx} px ·{" "}
              {paper.widthMm} × {paper.heightMm} mm · {EXPORT_DPI} DPI
            </p>
          </div>
        </div>

        {exportError ? (
          <p className="shrink-0 border-t border-red-100 bg-red-50 px-4 py-2 text-sm text-red-700 sm:px-6">
            {exportError}
          </p>
        ) : null}

        <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-slate-200 px-4 py-4 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            disabled={isExporting}
            className="rounded-lg px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
          >
            Zrušit
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={!canDownload}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isExporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {isExporting
              ? "Připravuji tiskové PDF…"
              : `Stáhnout ${paper.label} PDF (${EXPORT_DPI} DPI)`}
          </button>
        </footer>
      </div>

      {!useRodokmenSvg ? (
        <div
          ref={exportRef}
          data-pdf-export-root
          aria-hidden
          className="pointer-events-none fixed overflow-hidden bg-[#FBF9F5]"
          style={{
            left: -paper.exportWidthPx - 64,
            top: 0,
            width: paper.exportWidthPx,
            height: paper.exportHeightPx,
          }}
        >
          {treePreview}
        </div>
      ) : null}
    </div>
  );
}
