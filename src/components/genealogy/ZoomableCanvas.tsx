"use client";

import { Minus, Plus, RotateCcw } from "lucide-react";
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  type ReactNode,
} from "react";
import {
  TransformComponent,
  TransformWrapper,
  useControls,
  type ReactZoomPanPinchRef,
} from "react-zoom-pan-pinch";

import {
  CANVAS_PADDING_PX,
  personCardDomId,
} from "@/lib/genealogy/person-card-dom";
import type { GedcomPersonRecord } from "@/types/gedcom-frontend";

import { PersonNavigator } from "./PersonNavigator";

export type ZoomableCanvasHandle = {
  focusPerson: (personId: string) => void;
  resetView: () => void;
};

type ZoomableCanvasProps = {
  children: ReactNode;
  persons: GedcomPersonRecord[];
  rootPersonId: string;
  visiblePersonIds: Set<string>;
  onSetRootPerson: (personId: string) => void;
  contentSize?: { width: number; height: number };
  initialFocusPersonId?: string;
  recenterKey?: string;
  onHighlightPerson: (personId: string) => void;
};

const FOCUS_ANIMATION_MS = 500;

const INITIAL_VIEW_SCALE = 0.85;

function computeFitScale(
  contentSize: { width: number; height: number },
  wrapperWidth: number,
  wrapperHeight: number,
): number {
  const paddedWidth = contentSize.width + CANVAS_PADDING_PX * 2;
  const paddedHeight = contentSize.height + CANVAS_PADDING_PX * 2;
  const scaleX = (wrapperWidth * 0.92) / paddedWidth;
  const scaleY = (wrapperHeight * 0.88) / paddedHeight;

  return Math.min(INITIAL_VIEW_SCALE, scaleX, scaleY);
}

function getFocusScale(): number {
  if (typeof window === "undefined") {
    return 1;
  }

  return window.matchMedia("(max-width: 767px)").matches ? 1.15 : 1;
}

function ZoomToolbar({ onResetView }: { onResetView: () => void }) {
  const { zoomIn, zoomOut } = useControls();

  return (
    <div className="no-print pointer-events-auto absolute right-3 top-3 z-20 flex items-center gap-1 rounded-lg border border-slate-200 bg-white/95 p-1 shadow-sm backdrop-blur-sm sm:right-4 sm:top-4">
      <button
        type="button"
        aria-label="Oddálit"
        onClick={() => zoomOut(0.06, 220)}
        className="rounded-md p-2.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200"
      >
        <Minus className="h-4 w-4" />
      </button>
      <button
        type="button"
        aria-label="Přiblížit"
        onClick={() => zoomIn(0.06, 220)}
        className="rounded-md p-2.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200"
      >
        <Plus className="h-4 w-4" />
      </button>
      <button
        type="button"
        aria-label="Vycenterovat na výchozí osobu (JÁ)"
        onClick={onResetView}
        className="rounded-md p-2.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200"
      >
        <RotateCcw className="h-4 w-4" />
      </button>
    </div>
  );
}

export const ZoomableCanvas = forwardRef<ZoomableCanvasHandle, ZoomableCanvasProps>(
  function ZoomableCanvas(
    { children, persons, rootPersonId, visiblePersonIds, onSetRootPerson, contentSize, initialFocusPersonId, recenterKey, onHighlightPerson },
    ref,
  ) {
    const transformRef = useRef<ReactZoomPanPinchRef | null>(null);

    const centerFullTree = useCallback(
      (animationTime = FOCUS_ANIMATION_MS) => {
        const api = transformRef.current;
        const wrapper = api?.instance.wrapperComponent;

        if (!api || !wrapper || !contentSize) {
          api?.centerView(INITIAL_VIEW_SCALE, animationTime, "easeOut");
          return;
        }

        const scale = computeFitScale(
          contentSize,
          wrapper.offsetWidth,
          wrapper.offsetHeight,
        );

        api.centerView(
          Math.max(scale, 0.08),
          animationTime,
          "easeOut",
        );
      },
      [contentSize],
    );

    const focusPerson = useCallback(
      (personId: string, scale = getFocusScale()) => {
        onHighlightPerson(personId);

        const api = transformRef.current;
        if (!api) {
          return;
        }

        const domId = personCardDomId(personId);

        const attemptFocus = () => {
          const content = api.instance?.contentComponent;
          const element =
            content?.querySelector<HTMLElement>(`#${CSS.escape(domId)}`) ??
            document.getElementById(domId);

          if (!element) {
            return false;
          }

          api.zoomToElement(
            element,
            scale,
            FOCUS_ANIMATION_MS,
            "easeOut",
          );
          return true;
        };

        if (attemptFocus()) {
          return;
        }

        requestAnimationFrame(() => {
          if (!attemptFocus()) {
            requestAnimationFrame(attemptFocus);
          }
        });
      },
      [onHighlightPerson],
    );

    const handleSelectPerson = useCallback(
      (personId: string) => {
        if (visiblePersonIds.has(personId)) {
          focusPerson(personId);
          return;
        }

        onSetRootPerson(personId);
      },
      [focusPerson, onSetRootPerson, visiblePersonIds],
    );

    const resetView = useCallback(() => {
      onHighlightPerson(rootPersonId);

      const api = transformRef.current;
      if (!api) {
        return;
      }

      const rootElement = document.getElementById(
        personCardDomId(rootPersonId),
      );

      if (rootElement) {
        api.zoomToElement(
          rootElement,
          INITIAL_VIEW_SCALE,
          FOCUS_ANIMATION_MS,
          "easeOut",
        );
        return;
      }

      centerFullTree();
    }, [centerFullTree, onHighlightPerson, rootPersonId]);

    useImperativeHandle(
      ref,
      () => ({
        focusPerson,
        resetView,
      }),
      [focusPerson, resetView],
    );

    useEffect(() => {
      const timer = window.setTimeout(() => {
        if (initialFocusPersonId) {
          focusPerson(initialFocusPersonId);
        }
      }, 150);

      return () => window.clearTimeout(timer);
    }, [initialFocusPersonId, focusPerson, recenterKey]);

    return (
      <div className="genealogy-canvas-viewport relative h-[calc(100dvh-4.5rem)] w-full overflow-hidden bg-slate-50">
        <PersonNavigator
          persons={persons}
          rootPersonId={rootPersonId}
          visiblePersonIds={visiblePersonIds}
          onSelectPerson={handleSelectPerson}
        />

        <TransformWrapper
          ref={transformRef}
          initialScale={0.85}
          minScale={0.08}
          maxScale={3}
          limitToBounds={false}
          disablePadding
          centerOnInit={false}
          smooth
          wheel={{ step: 0.004 }}
          pinch={{ step: 2, allowPanning: true }}
          panning={{
            velocityDisabled: false,
            excluded: ["person-card", "person-navigator"],
          }}
          doubleClick={{ disabled: true }}
        >
          <ZoomToolbar onResetView={resetView} />
          <TransformComponent
            infinite
            wrapperClass="genealogy-transform-wrapper !h-full !w-full"
            contentClass="genealogy-transform-content !w-max !min-w-full"
            wrapperProps={{
              style: { touchAction: "none", overscrollBehavior: "none" },
            }}
          >
            <div
              className="flex justify-center"
              style={{
                padding: CANVAS_PADDING_PX,
              }}
            >
              <div className="px-2 py-4 sm:px-6 sm:py-10">{children}</div>
            </div>
          </TransformComponent>
        </TransformWrapper>
      </div>
    );
  },
);
