"use client";

import { useEffect, useMemo, useState } from "react";

import type { DateFormatMode } from "@/lib/genealogy/format-date";
import { personCardDomId } from "@/lib/genealogy/person-card-dom";
import type { RelativeKind } from "@/lib/genealogy/person-mutations";
import {
  computeCommonAncestorHighlight,
  computeSvgTreeLayout,
  getLayoutMetrics,
  getLineageEdgeIds,
  getLineageNodeKeys,
} from "@/lib/genealogy/svg-tree";
import { TREE_TEMPLATES, type TreeTemplateId } from "@/lib/genealogy/tree-templates";
import type { EditorGeneration } from "@/types/rodokmen";
import type { GedcomPersonRecord } from "@/types/gedcom-frontend";

import { PersonCard } from "./PersonCard";

const COMPARE_GOLD = "#b45309";
const COMPARE_GOLD_SOFT = "#d97706";

type SvgGenealogyTreeProps = {
  individuals: GedcomPersonRecord[];
  generations: EditorGeneration[];
  template: TreeTemplateId;
  rootPersonId: string;
  highlightedPersonId?: string | null;
  dateFormat?: DateFormatMode;
  compareMode?: boolean;
  comparePersonAId?: string | null;
  comparePersonBId?: string | null;
  onEditPerson?: (person: GedcomPersonRecord) => void;
  onSelectForCompare?: (person: GedcomPersonRecord) => void;
  onAddRelative?: (
    anchorPerson: GedcomPersonRecord,
    kind: RelativeKind,
  ) => void;
  onFillEmptySlot?: (generationLevel: number, slotIndex: number) => void;
};

function useCompactViewport() {
  const [isCompact, setIsCompact] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const update = () => setIsCompact(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  return isCompact;
}

export function SvgGenealogyTree({
  individuals,
  generations,
  template,
  rootPersonId,
  highlightedPersonId = null,
  dateFormat = "numeric",
  compareMode = false,
  comparePersonAId = null,
  comparePersonBId = null,
  onEditPerson,
  onSelectForCompare,
  onAddRelative,
  onFillEmptySlot,
}: SvgGenealogyTreeProps) {
  const isCompact = useCompactViewport();
  const [hoveredPersonId, setHoveredPersonId] = useState<string | null>(null);
  const [pinnedPersonId, setPinnedPersonId] = useState<string | null>(null);

  const templateConfig = TREE_TEMPLATES[template];
  const { palette } = templateConfig;

  const layout = useMemo(
    () => computeSvgTreeLayout(generations, template, isCompact),
    [generations, template, isCompact],
  );

  const metrics = useMemo(() => getLayoutMetrics(isCompact), [isCompact]);

  const compareHighlight = useMemo(() => {
    if (!comparePersonAId || !comparePersonBId) {
      return null;
    }

    return computeCommonAncestorHighlight(
      comparePersonAId,
      comparePersonBId,
      individuals,
      layout,
    );
  }, [comparePersonAId, comparePersonBId, individuals, layout]);

  const isComparing = Boolean(compareHighlight);

  const activePersonId = isComparing
    ? null
    : pinnedPersonId ?? hoveredPersonId ?? highlightedPersonId;

  const highlightedEdges = useMemo(() => {
    if (compareHighlight) {
      return compareHighlight.highlightedEdgeIds;
    }

    if (!activePersonId) {
      return new Set<string>();
    }

    return getLineageEdgeIds(
      activePersonId,
      rootPersonId,
      template,
      layout,
    );
  }, [activePersonId, compareHighlight, rootPersonId, template, layout]);

  const highlightedNodes = useMemo(() => {
    if (compareHighlight) {
      return compareHighlight.highlightedNodeKeys;
    }

    if (!activePersonId) {
      return new Set<string>();
    }

    return getLineageNodeKeys(
      activePersonId,
      rootPersonId,
      template,
      layout,
    );
  }, [activePersonId, compareHighlight, rootPersonId, template, layout]);

  const generationLabels = useMemo(() => {
    return generations.map((generation, generationIndex) => {
      const anchorNode = layout.nodes.find(
        (node) => node.generationIndex === generationIndex,
      );

      if (!anchorNode) {
        return null;
      }

      const cardTop = anchorNode.y - metrics.cardHeight / 2;

      return {
        generation,
        top: cardTop - metrics.labelHeight,
      };
    });
  }, [generations, layout.nodes, metrics.cardHeight, metrics.labelHeight]);

  const rootNode = layout.nodeByPersonId.get(rootPersonId);

  if (generations.length === 0) {
    return (
      <p className="px-6 py-10 text-sm text-slate-500">
        Rodokmen zatím neobsahuje žádné osoby.
      </p>
    );
  }

  return (
    <div
      className="relative overflow-visible"
      style={{ width: layout.width, height: layout.height }}
      onPointerLeave={() => setHoveredPersonId(null)}
    >
      <svg
        width={layout.width}
        height={layout.height}
        viewBox={`0 0 ${layout.width} ${layout.height}`}
        className="absolute inset-0"
        aria-hidden
      >
        <rect
          width={layout.width}
          height={layout.height}
          fill={palette.canvas}
          rx={24}
        />

        {layout.edges.map((edge) => {
          const isHighlighted = highlightedEdges.has(edge.id);
          const isTrunk = edge.kind === "trunk";
          const dimOthers = isComparing && !isHighlighted;

          return (
            <path
              key={edge.id}
              d={edge.path}
              fill="none"
              stroke={
                isComparing && isHighlighted
                  ? COMPARE_GOLD
                  : isHighlighted
                    ? isTrunk
                      ? palette.trunkHighlight
                      : palette.branchHighlight
                    : isTrunk
                      ? palette.trunk
                      : palette.branch
              }
              strokeWidth={
                isComparing && isHighlighted
                  ? metrics.branchStroke + 3
                  : isHighlighted
                    ? isTrunk
                      ? metrics.trunkStroke + 2
                      : metrics.branchStroke + 1.5
                    : isTrunk
                      ? metrics.trunkStroke
                      : metrics.branchStroke
              }
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={
                dimOthers
                  ? 0.15
                  : isHighlighted
                    ? 1
                    : isTrunk
                      ? 0.9
                      : 0.75
              }
              style={{
                filter:
                  isComparing && isHighlighted
                    ? "drop-shadow(0 0 8px rgba(180, 83, 9, 0.55))"
                    : isHighlighted
                      ? "drop-shadow(0 0 6px rgba(245, 158, 11, 0.35))"
                      : undefined,
                transition:
                  "stroke 180ms ease, stroke-width 180ms ease, opacity 180ms ease",
              }}
            />
          );
        })}

        {layout.nodes.map((node) => {
          const isHighlighted = highlightedNodes.has(node.key);
          const radius = isCompact ? 5 : 6.5;
          const dimOthers = isComparing && !isHighlighted;
          const connectorY =
            node.branch === "descendants"
              ? node.anchorBottom.y
              : node.anchorBottom.y;

          return (
            <circle
              key={`node-${node.key}`}
              cx={node.x}
              cy={connectorY}
              r={radius}
              fill={
                isComparing && isHighlighted
                  ? COMPARE_GOLD_SOFT
                  : isHighlighted
                    ? palette.nodeHighlight
                    : palette.node
              }
              stroke={
                isComparing && isHighlighted
                  ? COMPARE_GOLD
                  : isHighlighted
                    ? palette.branchHighlight
                    : palette.trunk
              }
              strokeWidth={isHighlighted ? 2 : 1.5}
              opacity={dimOthers ? 0.15 : node.person ? 1 : 0.35}
            />
          );
        })}

        {rootNode ? (
          <ellipse
            cx={rootNode.x}
            cy={rootNode.y + metrics.cardHeight / 2 + 14}
            rx={isCompact ? 18 : 24}
            ry={isCompact ? 8 : 10}
            fill={palette.trunk}
            opacity={isComparing ? 0.12 : 0.35}
          />
        ) : null}
      </svg>

      {generationLabels.map((item) =>
        item ? (
          <div
            key={`label-${item.generation.level}`}
            className="pointer-events-none absolute text-center"
            style={{
              left: metrics.paddingX,
              width: layout.width - metrics.paddingX * 2,
              top: item.top,
              opacity: isComparing ? 0.35 : 1,
            }}
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
              {item.generation.level}. generace
            </p>
            <p className="mt-1 text-sm font-medium text-slate-700">
              {item.generation.label}
            </p>
          </div>
        ) : null,
      )}

      {layout.nodes.map((node) => {
        const generation = generations[node.generationIndex];
        const isSelected =
          Boolean(node.personId) &&
          (node.personId === comparePersonAId ||
            node.personId === comparePersonBId ||
            Boolean(
              compareHighlight?.ancestorIds.includes(node.personId ?? ""),
            ));
        const isOnComparePath =
          Boolean(node.personId) &&
          Boolean(compareHighlight?.highlightedPersonIds.has(node.personId!));
        const isDimmed = isComparing && !isOnComparePath;

        return (
          <div
            key={node.key}
            id={node.person ? personCardDomId(node.person.id) : undefined}
            className="person-card absolute"
            style={{
              left: node.x - metrics.cardWidth / 2,
              top: node.y - metrics.cardHeight / 2,
              width: metrics.cardWidth,
            }}
            onPointerEnter={() => {
              if (!compareMode && node.personId) {
                setHoveredPersonId(node.personId);
              }
            }}
            onPointerLeave={() => {
              if (
                !compareMode &&
                node.personId &&
                pinnedPersonId !== node.personId
              ) {
                setHoveredPersonId(null);
              }
            }}
            onPointerDown={() => {
              if (compareMode || !node.personId) {
                return;
              }

              setPinnedPersonId((current) =>
                current === node.personId ? null : node.personId,
              );
            }}
          >
            <PersonCard
              person={node.person}
              dateFormat={dateFormat}
              selectionMode={compareMode}
              isCompareSelected={isSelected}
              isCompareDimmed={isDimmed}
              isLineageHighlighted={
                !isComparing && node.personId
                  ? highlightedNodes.has(node.key)
                  : isOnComparePath && !isSelected
              }
              onEdit={onEditPerson}
              onSelectForCompare={onSelectForCompare}
              onAddRelative={(kind) => {
                if (node.person) {
                  onAddRelative?.(node.person, kind);
                  return;
                }

                onFillEmptySlot?.(generation.level, node.slotIndex);
              }}
            />
          </div>
        );
      })}
    </div>
  );
}
