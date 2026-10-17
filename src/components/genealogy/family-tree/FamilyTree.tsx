"use client";

import { Download, Loader2, Maximize2, Minus, Plus } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  TransformComponent,
  TransformWrapper,
  useControls,
  type ReactZoomPanPinchRef,
} from "react-zoom-pan-pinch";

import { AncestorFrame } from "@/components/genealogy/family-tree/AncestorFrame";
import {
  BranchLeaves,
  OrganicRootFilter,
  RootFork,
  RootPath,
} from "@/components/genealogy/family-tree/RootPath";
import { TreeBackground } from "@/components/genealogy/family-tree/TreeBackground";
import { downloadPanoramicTreePdf } from "@/lib/genealogy/family-tree/export-panoramic-pdf";
import { useTreeLayout } from "@/lib/genealogy/family-tree/useTreeLayout";
import type {
  FamilyTreePerson,
  TreeLayoutResult,
} from "@/lib/genealogy/family-tree/types";

type FamilyTreeProps = {
  persons: FamilyTreePerson[];
  rootId: string;
  maxGenerations?: number;
  className?: string;
  disableInteraction?: boolean;
  showToolbar?: boolean;
};

function computeFitScale(
  canvas: { width: number; height: number },
  wrapperWidth: number,
  wrapperHeight: number,
): number {
  if (wrapperWidth <= 0 || wrapperHeight <= 0) {
    return 0.2;
  }

  const scaleX = (wrapperWidth * 0.94) / canvas.width;
  const scaleY = (wrapperHeight * 0.92) / canvas.height;
  return Math.min(scaleX, scaleY);
}

function TreeSvg({ layout }: { layout: TreeLayoutResult }) {
  const { canvas, maxGeneration } = layout;

  return (
    <svg
      viewBox={`0 0 ${canvas.width} ${canvas.height}`}
      width={canvas.width}
      height={canvas.height}
      className="block max-w-none select-none overflow-visible"
      role="img"
      aria-label="Rodokmen — Geneagram root cluster (A-series print)"
      preserveAspectRatio="xMidYMid meet"
      data-canvas-width={canvas.width}
      data-canvas-height={canvas.height}
      style={{ backgroundColor: "#f4eee1", overflow: "visible" }}
    >
      <defs>
        <OrganicRootFilter />
      </defs>

      <TreeBackground canvas={canvas} maxGeneration={maxGeneration} />

      <g className="family-tree-roots overflow-visible" aria-hidden>
        {layout.forks.map((fork) => (
          <RootFork key={fork.id} fork={fork} />
        ))}
        {/* Vertikální kořenové kotvy pod clustery (nejsou ve forcích) */}
        {layout.edges
          .filter((edge) => edge.id.startsWith("root-anchor-"))
          .map((edge) => (
            <RootPath key={edge.id} edge={edge} />
          ))}
      </g>

      <BranchLeaves nodes={layout.nodes} />

      <g className="family-tree-nodes overflow-visible">
        {layout.nodes.map((node) => (
          <AncestorFrame key={node.key} node={node} />
        ))}
      </g>
    </svg>
  );
}

function ViewportToolbar({
  onFit,
  onExportPdf,
  isExporting,
}: {
  onFit: () => void;
  onExportPdf: () => void;
  isExporting: boolean;
}) {
  const { zoomIn, zoomOut } = useControls();

  return (
    <div className="no-print pointer-events-auto absolute right-3 top-3 z-20 flex flex-wrap items-center gap-1 rounded-lg border border-[#d4c4a8] bg-[#fbf6ec]/95 p-1 shadow-sm backdrop-blur-sm sm:right-4 sm:top-4">
      <button
        type="button"
        aria-label="Oddálit"
        onClick={() => zoomOut(0.08, 220)}
        className="rounded-md p-2 text-[#5c4630] transition hover:bg-[#efe4d0]"
      >
        <Minus className="h-4 w-4" />
      </button>
      <button
        type="button"
        aria-label="Přiblížit"
        onClick={() => zoomIn(0.08, 220)}
        className="rounded-md p-2 text-[#5c4630] transition hover:bg-[#efe4d0]"
      >
        <Plus className="h-4 w-4" />
      </button>
      <button
        type="button"
        aria-label="Přizpůsobit obrazovce"
        onClick={onFit}
        className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-2 text-xs font-medium text-[#5c4630] transition hover:bg-[#efe4d0]"
      >
        <Maximize2 className="h-3.5 w-3.5" />
        Fit
      </button>
      <button
        type="button"
        aria-label="Stáhnout PDF ve vysokém rozlišení"
        onClick={onExportPdf}
        disabled={isExporting}
        className="inline-flex items-center gap-1.5 rounded-md bg-[#3a2512] px-2.5 py-2 text-xs font-semibold text-[#fbf6ec] transition hover:bg-[#2c1a0f] disabled:opacity-60"
      >
        {isExporting ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Download className="h-3.5 w-3.5" />
        )}
        PDF
      </button>
    </div>
  );
}

/**
 * Geneagram-style FamilyTree: dynamická šířka canvasu podle listů,
 * organické kořeny, pan/zoom + Fit + hi-res PDF.
 */
export function FamilyTree({
  persons,
  rootId,
  maxGenerations = 9,
  className,
  disableInteraction = false,
  showToolbar = true,
}: FamilyTreeProps) {
  const layout = useTreeLayout(persons, rootId, maxGenerations);
  const { canvas } = layout;
  const transformRef = useRef<ReactZoomPanPinchRef | null>(null);
  const exportHostRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const fitToScreen = useCallback(
    (animationTime = 280) => {
      const api = transformRef.current;
      const wrapper = api?.instance.wrapperComponent;

      if (!api) {
        return;
      }

      if (!wrapper) {
        api.centerView(0.2, animationTime, "easeOut");
        return;
      }

      const scale = computeFitScale(
        canvas,
        wrapper.offsetWidth,
        wrapper.offsetHeight,
      );
      api.centerView(Math.max(scale, 0.04), animationTime, "easeOut");
    },
    [canvas],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fitToScreen(0);
    }, 60);

    return () => window.clearTimeout(timer);
  }, [canvas.width, canvas.height, fitToScreen, rootId]);

  const handleExportPdf = useCallback(async () => {
    const host = exportHostRef.current;

    if (!host) {
      setExportError("Nepodařilo se připravit export.");
      return;
    }

    setIsExporting(true);
    setExportError(null);

    try {
      await downloadPanoramicTreePdf(host, canvas.width, canvas.height);
    } catch (error) {
      setExportError(
        error instanceof Error
          ? error.message
          : "Export do PDF se nezdařil.",
      );
    } finally {
      setIsExporting(false);
    }
  }, [canvas.height, canvas.width]);

  const tree = <TreeSvg layout={layout} />;

  if (disableInteraction) {
    return (
      <div
        className={[
          "relative h-full w-full overflow-auto bg-[#f3ead8]",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <div className="inline-block min-h-full min-w-full">{tree}</div>
      </div>
    );
  }

  return (
    <div
      className={[
        "relative h-full w-full overflow-hidden bg-[#f4eee1]",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <TransformWrapper
        ref={transformRef}
        initialScale={0.85}
        minScale={0.35}
        maxScale={4}
        wheel={{ step: 0.004 }}
        pinch={{ step: 2 }}
        doubleClick={{ disabled: true }}
        limitToBounds={false}
        centerOnInit
        onInit={() => {
          fitToScreen(0);
        }}
      >
        {showToolbar ? (
          <ViewportToolbar
            onFit={() => fitToScreen(280)}
            onExportPdf={handleExportPdf}
            isExporting={isExporting}
          />
        ) : null}

        <TransformComponent
          wrapperClass="!h-full !w-full"
          contentClass="!w-max !h-max"
          wrapperStyle={{ width: "100%", height: "100%" }}
        >
          <div
            style={{
              width: canvas.width,
              height: canvas.height,
            }}
          >
            <TreeSvg layout={layout} />
          </div>
        </TransformComponent>
      </TransformWrapper>

      {exportError ? (
        <p className="absolute bottom-3 left-3 right-3 z-20 rounded-md bg-red-50 px-3 py-2 text-xs text-red-700 ring-1 ring-red-200">
          {exportError}
        </p>
      ) : null}

      <div
        ref={exportHostRef}
        aria-hidden
        className="pointer-events-none fixed overflow-hidden bg-[#f3ead8]"
        style={{
          left: -canvas.width - 80,
          top: 0,
          width: canvas.width,
          height: canvas.height,
        }}
      >
        {tree}
      </div>
    </div>
  );
}
