"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";

import {
  computePosterDiagramLayout,
  fitHorizontalLabelFonts,
  fitVerticalStickerFontSize,
  getPosterLayoutScale,
  PARCHMENT_ASSETS,
  POSTER_CANVAS,
  toPercent,
  type PosterNode,
} from "@/lib/genealogy/adaptive-art-tree";
import { buildTreeGenerations } from "@/lib/genealogy/build-tree-generations";
import {
  getPersonPrintLifeDatesOnly,
  hasKnownLifeDates,
  splitNameLines,
} from "@/lib/genealogy/print/person-label";
import type { DateFormatMode } from "@/lib/genealogy/format-date";
import type { TreeTemplateId } from "@/lib/genealogy/tree-templates";
import type { GedcomPersonRecord } from "@/types/gedcom-frontend";

type AdaptiveArtTreeProps = {
  persons: GedcomPersonRecord[];
  rootId: string;
  template: TreeTemplateId;
  className?: string;
  fillParent?: boolean;
  dateFormat?: DateFormatMode;
};

const CARD_PADDING = 4;

function LabelTextContent({
  line1,
  line2,
  displayDates,
  hasDates,
  nameFontSize,
  datesFontSize,
}: {
  line1: string;
  line2: string;
  displayDates: string;
  hasDates: boolean;
  nameFontSize: number;
  datesFontSize: number;
}) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-px leading-tight"
      style={{ fontSize: nameFontSize }}
    >
      <span className="text-center font-semibold">{line1}</span>
      {line2 ? <span className="text-center font-semibold">{line2}</span> : null}
      {hasDates ? (
        <span
          className="whitespace-nowrap text-center font-normal opacity-90"
          style={{ fontSize: datesFontSize }}
        >
          {displayDates}
        </span>
      ) : null}
    </div>
  );
}

function ParchmentCard({
  node,
  layoutScale,
  dateFormat,
}: {
  node: PosterNode;
  layoutScale: number;
  dateFormat: DateFormatMode;
}) {
  const { card, isMainPerson } = node;
  const { vertical, fontSize, width, height } = card;

  const cardWidth = width * layoutScale;
  const cardHeight = height * layoutScale;
  const cardPadding = CARD_PADDING * layoutScale;
  const designFontSize = fontSize * layoutScale;

  const maxNameLength = isMainPerson
    ? 16
    : node.generationIndex <= 2
      ? 14
      : 12;

  const { line1, line2 } = splitNameLines(node.person, maxNameLength);
  const dates = getPersonPrintLifeDatesOnly(node.person, dateFormat);
  const hasDates = hasKnownLifeDates(node.person);
  const displayDates = hasDates ? dates : "";

  const paddingStyle = {
    paddingTop: cardPadding,
    paddingBottom: cardPadding,
    boxSizing: "border-box" as const,
  };

  const innerWidth = cardWidth;
  const innerHeight = cardHeight - cardPadding * 2;
  const textInnerWidth = vertical ? innerHeight : innerWidth;
  const textInnerHeight = vertical ? innerWidth : innerHeight;

  const labelFonts = vertical
    ? fitVerticalStickerFontSize(
        line1,
        line2,
        displayDates,
        textInnerWidth,
        textInnerHeight,
        designFontSize,
        hasDates,
      )
    : fitHorizontalLabelFonts(
        line1,
        line2,
        displayDates,
        textInnerWidth,
        textInnerHeight,
        designFontSize,
        hasDates,
        isMainPerson,
      );

  const position = {
    left: toPercent(node.x, POSTER_CANVAS.width),
    top: toPercent(node.y, POSTER_CANVAS.height),
  };

  const parchmentSrc = isMainPerson ? PARCHMENT_ASSETS.main : PARCHMENT_ASSETS.sub;
  const minLabelFontSize = 7 * layoutScale;

  if (!node.person) {
    return (
      <div
        className="absolute z-20 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center font-serif text-[#8C7A6B]"
        style={{ ...position, width: cardWidth, height: cardHeight }}
      >
        <span
          className="rounded border border-dashed border-[#C5A880]/50 px-1 py-0.5"
          style={{ fontSize: Math.max(labelFonts.nameFontSize - layoutScale, minLabelFontSize) }}
        >
          {vertical ? "—" : "Prázdné"}
        </span>
      </div>
    );
  }

  return (
    <div
      className="absolute z-20 -translate-x-1/2 -translate-y-1/2"
      style={{ ...position, width: cardWidth, height: cardHeight }}
    >
      {vertical ? (
        <img
          src={parchmentSrc}
          alt=""
          aria-hidden
          crossOrigin="anonymous"
          className="pointer-events-none absolute left-1/2 top-1/2 max-h-none max-w-none select-none object-contain"
          style={{
            width: cardHeight,
            height: cardWidth,
            transform: "translate(-50%, -50%) rotate(90deg)",
          }}
        />
      ) : (
        <img
          src={parchmentSrc}
          alt=""
          aria-hidden
          crossOrigin="anonymous"
          className="pointer-events-none absolute inset-0 h-full w-full select-none object-contain"
        />
      )}

      <div
        className="relative z-10 flex h-full w-full items-center justify-center overflow-hidden text-center font-serif text-[#2C1A0F]"
        style={paddingStyle}
      >
        {vertical ? (
          <div
            className="flex items-center justify-center overflow-hidden"
            style={{
              transform: "rotate(-90deg)",
              width: innerHeight,
              height: innerWidth,
            }}
          >
            <LabelTextContent
              line1={line1}
              line2={line2}
              displayDates={displayDates}
              hasDates={hasDates}
              nameFontSize={labelFonts.nameFontSize}
              datesFontSize={labelFonts.datesFontSize}
            />
          </div>
        ) : (
          <LabelTextContent
            line1={line1}
            line2={line2}
            displayDates={displayDates}
            hasDates={hasDates}
            nameFontSize={labelFonts.nameFontSize}
            datesFontSize={labelFonts.datesFontSize}
          />
        )}
      </div>
    </div>
  );
}

export function AdaptiveArtTree({
  persons,
  rootId,
  template,
  className,
  fillParent = false,
  dateFormat = "numeric",
}: AdaptiveArtTreeProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [layoutScale, setLayoutScale] = useState(1);

  const generations = useMemo(
    () => buildTreeGenerations(persons, rootId, template),
    [persons, rootId, template],
  );

  const layout = useMemo(
    () => computePosterDiagramLayout(generations, template, rootId),
    [generations, template, rootId],
  );

  useLayoutEffect(() => {
    const node = rootRef.current;

    if (!node) {
      return;
    }

    const updateScale = () => {
      const width = node.clientWidth;

      if (width > 0) {
        setLayoutScale(getPosterLayoutScale(width));
      }
    };

    updateScale();

    const observer = new ResizeObserver(updateScale);
    observer.observe(node);

    return () => observer.disconnect();
  }, [layout.width]);

  if (layout.width === 0) {
    return (
      <div className="flex items-center justify-center p-12 font-serif text-sm text-[#6B6B6B]">
        Žádná data pro zobrazení rodokmenu.
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      className={["print-tree relative w-full bg-[#FBF9F5]", className].join(" ")}
      style={
        fillParent
          ? undefined
          : { aspectRatio: `${POSTER_CANVAS.width} / ${POSTER_CANVAS.height}` }
      }
      role="img"
      aria-label="Tiskový rodokmen"
    >
      <img
        src={POSTER_CANVAS.background}
        alt=""
        aria-hidden
        crossOrigin="anonymous"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full select-none object-cover"
      />

      <svg
        className="pointer-events-none absolute inset-0 z-10 h-full w-full"
        viewBox={`0 0 ${POSTER_CANVAS.width} ${POSTER_CANVAS.height}`}
        preserveAspectRatio="none"
        aria-hidden
      >
        {layout.edges.map((edge) => (
          <path
            key={edge.id}
            d={edge.path}
            fill="none"
            stroke="#8C7A6B"
            strokeOpacity={0.35}
            strokeWidth={1.2}
          />
        ))}
      </svg>

      {layout.posterNodes.map((node) => (
        <ParchmentCard
          key={node.key}
          node={node}
          layoutScale={layoutScale}
          dateFormat={dateFormat}
        />
      ))}
    </div>
  );
}
