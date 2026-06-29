"use client";

import { useMemo } from "react";

import {
  computePosterDiagramLayout,
  fitHorizontalLabelFonts,
  fitVerticalStickerFontSize,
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
import type { TreeTemplateId } from "@/lib/genealogy/tree-templates";
import type { GedcomPersonRecord } from "@/types/gedcom-frontend";

type AdaptiveArtTreeProps = {
  persons: GedcomPersonRecord[];
  rootId: string;
  template: TreeTemplateId;
  className?: string;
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

function ParchmentCard({ node }: { node: PosterNode }) {
  const { card, isMainPerson } = node;
  const { vertical, fontSize, width, height } = card;

  const maxNameLength = isMainPerson
    ? 16
    : node.generationIndex <= 2
      ? 14
      : 12;

  const { line1, line2 } = splitNameLines(node.person, maxNameLength);
  const dates = getPersonPrintLifeDatesOnly(node.person);
  const hasDates = hasKnownLifeDates(node.person);
  const displayDates = hasDates ? dates : "";

  const paddingStyle = {
    paddingTop: CARD_PADDING,
    paddingBottom: CARD_PADDING,
    boxSizing: "border-box" as const,
  };

  const innerWidth = width;
  const innerHeight = height - CARD_PADDING * 2;
  const textInnerWidth = vertical ? innerHeight : innerWidth;
  const textInnerHeight = vertical ? innerWidth : innerHeight;

  const labelFonts = vertical
    ? fitVerticalStickerFontSize(
        line1,
        line2,
        displayDates,
        textInnerWidth,
        textInnerHeight,
        fontSize,
        hasDates,
      )
    : fitHorizontalLabelFonts(
        line1,
        line2,
        displayDates,
        textInnerWidth,
        textInnerHeight,
        fontSize,
        hasDates,
        isMainPerson,
      );

  const position = {
    left: toPercent(node.x, POSTER_CANVAS.width),
    top: toPercent(node.y, POSTER_CANVAS.height),
  };

  const parchmentSrc = isMainPerson ? PARCHMENT_ASSETS.main : PARCHMENT_ASSETS.sub;

  if (!node.person) {
    return (
      <div
        className="absolute z-20 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center font-serif text-[#8C7A6B]"
        style={{ ...position, width, height }}
      >
        <span
          className="rounded border border-dashed border-[#C5A880]/50 px-1 py-0.5"
          style={{ fontSize: Math.max(labelFonts.nameFontSize - 1, 7) }}
        >
          {vertical ? "—" : "Prázdné"}
        </span>
      </div>
    );
  }

  return (
    <div
      className="absolute z-20 -translate-x-1/2 -translate-y-1/2"
      style={{ ...position, width, height }}
    >
      {vertical ? (
        <img
          src={parchmentSrc}
          alt=""
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-1/2 max-h-none max-w-none select-none object-contain"
          style={{
            width: height,
            height: width,
            transform: "translate(-50%, -50%) rotate(90deg)",
          }}
        />
      ) : (
        <img
          src={parchmentSrc}
          alt=""
          aria-hidden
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
}: AdaptiveArtTreeProps) {
  const generations = useMemo(
    () => buildTreeGenerations(persons, rootId, template),
    [persons, rootId, template],
  );

  const layout = useMemo(
    () => computePosterDiagramLayout(generations, template, rootId),
    [generations, template, rootId],
  );

  if (layout.width === 0) {
    return (
      <div className="flex items-center justify-center p-12 font-serif text-sm text-[#6B6B6B]">
        Žádná data pro zobrazení rodokmenu.
      </div>
    );
  }

  return (
    <div
      className={["relative w-full bg-[#FBF9F5]", className].join(" ")}
      style={{ aspectRatio: `${POSTER_CANVAS.width} / ${POSTER_CANVAS.height}` }}
      role="img"
      aria-label="Tiskový rodokmen"
    >
      <img
        src={POSTER_CANVAS.background}
        alt=""
        aria-hidden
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
            strokeOpacity={0.3}
            strokeWidth={1.2}
          />
        ))}
      </svg>

      {layout.posterNodes.map((node) => (
        <ParchmentCard key={node.key} node={node} />
      ))}
    </div>
  );
}
