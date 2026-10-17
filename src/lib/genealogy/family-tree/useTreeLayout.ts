import { useMemo } from "react";

import {
  FAMILY_TREE_LAYOUT,
  type CanvasMetrics,
  type FamilyTreePerson,
  type FamilyTreeSlot,
  type LayoutEdge,
  type LayoutFork,
  type LayoutNode,
  type NodeLabelMode,
  type TreeLayoutResult,
} from "./types";

const DEFAULT_MAX_GENERATION = 9;

const GENERATION_LABELS = [
  "JÁ",
  "1. GENERACE (RODIČE)",
  "2. GENERACE (PRARODIČE)",
  "3. GENERACE (PRAPRARODIČE)",
  "4. GENERACE",
  "5. GENERACE",
  "6. GENERACE",
  "7. GENERACE",
  "8. GENERACE",
  "9. GENERACE",
] as const;

const GENERATION_LABELS_SHORT = [
  "JÁ",
  "1. GENERACE",
  "2. GENERACE",
  "3. GENERACE",
  "4. GENERACE",
  "5. GENERACE",
  "6. GENERACE",
  "7. GENERACE",
  "8. GENERACE",
  "9. GENERACE",
] as const;

export function generationLabel(generation: number): string {
  return GENERATION_LABELS[generation] ?? `${generation}. GENERACE`;
}

export function generationLabelShort(generation: number): string {
  return GENERATION_LABELS_SHORT[generation] ?? `${generation}. GENERACE`;
}

type GenerationMetrics = {
  width: number;
  height: number;
  fontSize: number;
  showFullDates: boolean;
  labelMode: NodeLabelMode;
};

export function metricsForGeneration(generation: number): GenerationMetrics {
  if (generation === 0) {
    return {
      width: 140,
      height: 50,
      fontSize: 13,
      showFullDates: true,
      labelMode: "full",
    };
  }

  if (generation <= 2) {
    return {
      width: 110,
      height: 40,
      fontSize: 11,
      showFullDates: true,
      labelMode: "full",
    };
  }

  if (generation <= 4) {
    return {
      width: 90,
      height: 34,
      fontSize: 9,
      showFullDates: false,
      labelMode: "nameAndYear",
    };
  }

  if (generation === 5) {
    return {
      width: 44,
      height: 22,
      fontSize: 7,
      showFullDates: false,
      labelMode: "shortName",
    };
  }

  // Gen 6–8: compact banner 28×16
  return {
    width: 28,
    height: 16,
    fontSize: 6.5,
    showFullDates: false,
    labelMode: "initialsYear",
  };
}

export function frameSizeForGeneration(generation: number): {
  width: number;
  height: number;
  compact: boolean;
} {
  const m = metricsForGeneration(generation);
  return { width: m.width, height: m.height, compact: generation >= 5 };
}

export function computeCanvasMetrics(maxGeneration: number): CanvasMetrics {
  const leafCount = 2 ** Math.max(0, maxGeneration);
  const clusterRootGen = Math.min(
    FAMILY_TREE_LAYOUT.clusterRootGeneration,
    Math.max(0, maxGeneration),
  );

  return {
    width: FAMILY_TREE_LAYOUT.canvasWidth,
    height: FAMILY_TREE_LAYOUT.canvasHeight,
    centerX: FAMILY_TREE_LAYOUT.centerX,
    centerY: FAMILY_TREE_LAYOUT.canvasHeight / 2,
    leafCount,
    leafPitch: 0,
    marginX: FAMILY_TREE_LAYOUT.sideMargin,
    rootY: FAMILY_TREE_LAYOUT.generationY[0],
    firstGenY: FAMILY_TREE_LAYOUT.generationY[1],
    lastGenY:
      FAMILY_TREE_LAYOUT.generationY[
        Math.min(FAMILY_TREE_LAYOUT.generationY.length - 1, maxGeneration)
      ] ?? FAMILY_TREE_LAYOUT.generationY[FAMILY_TREE_LAYOUT.generationY.length - 1],
    headerHeight: FAMILY_TREE_LAYOUT.headerHeight,
    borderWidth: FAMILY_TREE_LAYOUT.borderWidth,
    generationY: FAMILY_TREE_LAYOUT.generationY,
    clusterCount: 2 ** clusterRootGen,
  };
}

export function clampWidthForGeneration(
  _generation: number,
  desiredWidth: number,
): number {
  return desiredWidth;
}

export function generationBaseY(generation: number): number {
  const table = FAMILY_TREE_LAYOUT.generationY;
  return table[generation] ?? table[table.length - 1]!;
}

export function parabolicYOffset(): number {
  return 0;
}

export function zigzagY(generation: number): number {
  return generationBaseY(generation);
}

export function staggerOffset(): number {
  return 0;
}

export function nodeY(generation: number): number {
  return generationBaseY(generation);
}

function nodeKey(generation: number, slotIndex: number): string {
  return `g${generation}-s${slotIndex}`;
}

function strokeWidthForGeneration(generation: number): number {
  if (generation <= 2) {
    return 3.5;
  }

  if (generation <= 4) {
    return 2.2;
  }

  if (generation === 5) {
    return 1.6;
  }

  return FAMILY_TREE_LAYOUT.deepStrokeWidth;
}

function cubicPath(
  from: { x: number; y: number },
  to: { x: number; y: number },
): string {
  const midY = (from.y + to.y) / 2;
  return `M ${from.x} ${from.y} C ${from.x} ${midY}, ${to.x} ${midY}, ${to.x} ${to.y}`;
}

/**
 * Vertical root cluster position under a Gen-4 column.
 * Father: branchX − 12, y = baseY + pairIndex × 35
 * Mother: branchX + 12, y = baseY + pairIndex × 35 + 18
 */
function clusterNodePosition(
  generation: number,
  slotIndex: number,
  branchX: number,
  baseY: number,
): { x: number; y: number } {
  const localCount = 2 ** (generation - FAMILY_TREE_LAYOUT.clusterRootGeneration);
  const localIndex = slotIndex % localCount;
  const pairIndex = Math.floor(localIndex / 2);
  const isMother = localIndex % 2 === 1;
  const dx = FAMILY_TREE_LAYOUT.clusterPairDx;
  const pitch = FAMILY_TREE_LAYOUT.clusterPairPitch;
  const motherExtra = FAMILY_TREE_LAYOUT.clusterMotherExtraY;

  return {
    x: branchX + (isMother ? dx : -dx),
    y: baseY + pairIndex * pitch + (isMother ? motherExtra : 0),
  };
}

/**
 * Geneagram Root Cluster layout:
 * - Gen 0–4: standard binary (X from 16 Gen-4 columns, Y fixed bands)
 * - Gen 5–8: vertical staggered pairs cascading under each Gen-4 root vector
 */
function placeAllCoordinates(
  maxGeneration: number,
  canvas: CanvasMetrics,
): Map<string, { x: number; y: number }> {
  const positions = new Map<string, { x: number; y: number }>();
  const clusterRootGen = Math.min(
    FAMILY_TREE_LAYOUT.clusterRootGeneration,
    maxGeneration,
  );
  const clusterCount = 2 ** clusterRootGen;
  const usable = canvas.width - canvas.marginX * 2;

  // ——— Gen 4 (or deepest ≤4): column branch X ———
  const branchXBySlot = new Map<number, number>();

  for (let slot = 0; slot < clusterCount; slot += 1) {
    const branchX = canvas.marginX + ((slot + 0.5) * usable) / clusterCount;
    branchXBySlot.set(slot, branchX);
  }

  // Place gen 0 … clusterRootGen (binary midpoints upward from columns)
  for (let slot = 0; slot < clusterCount; slot += 1) {
    const x = branchXBySlot.get(slot)!;
    const y = generationBaseY(clusterRootGen);
    positions.set(nodeKey(clusterRootGen, slot), { x, y });
  }

  for (let generation = clusterRootGen - 1; generation >= 0; generation -= 1) {
    const count = 2 ** generation;

    for (let slotIndex = 0; slotIndex < count; slotIndex += 1) {
      if (generation === 0) {
        positions.set(nodeKey(0, 0), {
          x: canvas.centerX,
          y: generationBaseY(0),
        });
        continue;
      }

      const left = positions.get(nodeKey(generation + 1, slotIndex * 2));
      const right = positions.get(nodeKey(generation + 1, slotIndex * 2 + 1));

      if (!left || !right) {
        continue;
      }

      positions.set(nodeKey(generation, slotIndex), {
        x: (left.x + right.x) / 2,
        y: generationBaseY(generation),
      });
    }
  }

  // ——— Gen 5–8: vertical root clusters under each Gen-4 column ———
  if (maxGeneration <= clusterRootGen) {
    return positions;
  }

  for (
    let generation = clusterRootGen + 1;
    generation <= maxGeneration;
    generation += 1
  ) {
    const count = 2 ** generation;
    const baseY = generationBaseY(generation);
    const localSpan = 2 ** (generation - clusterRootGen);

    for (let slotIndex = 0; slotIndex < count; slotIndex += 1) {
      const clusterSlot = Math.floor(slotIndex / localSpan);
      const branchX = branchXBySlot.get(clusterSlot);

      if (branchX == null) {
        continue;
      }

      // Gen 5: single staggered pair (no multi-pair stack)
      if (generation === clusterRootGen + 1) {
        const isMother = slotIndex % 2 === 1;
        positions.set(nodeKey(generation, slotIndex), {
          x:
            branchX +
            (isMother
              ? FAMILY_TREE_LAYOUT.clusterPairDx
              : -FAMILY_TREE_LAYOUT.clusterPairDx),
          y:
            baseY +
            (isMother ? FAMILY_TREE_LAYOUT.clusterMotherExtraY * 0.35 : 0),
        });
        continue;
      }

      positions.set(
        nodeKey(generation, slotIndex),
        clusterNodePosition(generation, slotIndex, branchX, baseY),
      );
    }
  }

  return positions;
}

export function buildPedigreeSlots(
  persons: FamilyTreePerson[],
  rootId: string,
  maxGenerations = DEFAULT_MAX_GENERATION,
): FamilyTreeSlot[] {
  const byId = new Map(persons.map((person) => [person.id, person]));
  const slots: FamilyTreeSlot[] = [];

  if (!byId.has(rootId)) {
    return slots;
  }

  const levelIds: Array<Array<string | null>> = [[rootId]];

  for (let depth = 1; depth <= maxGenerations; depth += 1) {
    const previous = levelIds[depth - 1] ?? [];
    const next: Array<string | null> = [];

    for (const personId of previous) {
      const person = personId ? byId.get(personId) : undefined;
      next.push(person?.parents?.fatherId ?? null);
      next.push(person?.parents?.motherId ?? null);
    }

    if (next.every((id) => !id) && depth > 1) {
      break;
    }

    levelIds.push(next);
  }

  levelIds.forEach((level, generation) => {
    level.forEach((personId, slotIndex) => {
      slots.push({
        generation,
        slotIndex,
        person: personId ? (byId.get(personId) ?? null) : null,
      });
    });
  });

  return slots;
}

export function computeFamilyTreeLayout(slots: FamilyTreeSlot[]): TreeLayoutResult {
  if (slots.length === 0) {
    const canvas = computeCanvasMetrics(0);
    return { nodes: [], edges: [], forks: [], maxGeneration: 0, canvas };
  }

  const maxGeneration = Math.max(...slots.map((slot) => slot.generation));
  const canvas = computeCanvasMetrics(maxGeneration);
  const xyByKey = placeAllCoordinates(maxGeneration, canvas);
  const slotByKey = new Map(
    slots.map((slot) => [nodeKey(slot.generation, slot.slotIndex), slot]),
  );

  const nodes: LayoutNode[] = [];

  for (let generation = 0; generation <= maxGeneration; generation += 1) {
    const count = 2 ** generation;
    const metrics = metricsForGeneration(generation);

    for (let slotIndex = 0; slotIndex < count; slotIndex += 1) {
      const key = nodeKey(generation, slotIndex);
      const pos = xyByKey.get(key);

      if (!pos) {
        continue;
      }

      nodes.push({
        key,
        generation,
        slotIndex,
        person: slotByKey.get(key)?.person ?? null,
        x: pos.x,
        y: pos.y,
        width: metrics.width,
        height: metrics.height,
        fontSize: metrics.fontSize,
        showFullDates: metrics.showFullDates,
        labelMode: metrics.labelMode,
        showLeafAccent: false,
        anchorTop: { x: pos.x, y: pos.y - metrics.height / 2 },
        anchorBottom: { x: pos.x, y: pos.y + metrics.height / 2 },
      });
    }
  }

  const nodeByKey = new Map(nodes.map((node) => [node.key, node]));
  const edges: LayoutEdge[] = [];
  const forks: LayoutFork[] = [];
  const color = FAMILY_TREE_LAYOUT.branchColor;

  for (let generation = 0; generation < maxGeneration; generation += 1) {
    const childCount = 2 ** generation;

    for (let slotIndex = 0; slotIndex < childCount; slotIndex += 1) {
      const childKey = nodeKey(generation, slotIndex);
      const childNode = nodeByKey.get(childKey);
      const leftKey = nodeKey(generation + 1, slotIndex * 2);
      const rightKey = nodeKey(generation + 1, slotIndex * 2 + 1);
      const leftNode = nodeByKey.get(leftKey);
      const rightNode = nodeByKey.get(rightKey);

      if (!childNode || !leftNode || !rightNode) {
        continue;
      }

      const parentGen = generation + 1;
      const strokeWidth = strokeWidthForGeneration(parentGen);
      const strokeOpacity = parentGen >= 6 ? 0.65 : 0.85;
      const from = childNode.anchorBottom;
      const left = leftNode.anchorTop;
      const right = rightNode.anchorTop;

      const leftEdge: LayoutEdge = {
        id: `${childKey}->${leftKey}`,
        fromKey: childKey,
        toKey: leftKey,
        child: from,
        parent: left,
        generation: parentGen,
        path: cubicPath(from, left),
        strokeWidth,
        strokeOpacity,
        strokeColor: color,
      };

      const rightEdge: LayoutEdge = {
        id: `${childKey}->${rightKey}`,
        fromKey: childKey,
        toKey: rightKey,
        child: from,
        parent: right,
        generation: parentGen,
        path: cubicPath(from, right),
        strokeWidth,
        strokeOpacity,
        strokeColor: color,
      };

      forks.push({
        id: `fork-${childKey}`,
        childKey,
        generation: parentGen,
        stemPath: "",
        leftEdge,
        rightEdge,
        strokeWidth,
        strokeOpacity,
        strokeColor: color,
      });

      edges.push(leftEdge, rightEdge);
    }
  }

  // Extra vertical root anchors into parchment under each Gen-4 cluster tip
  if (maxGeneration >= FAMILY_TREE_LAYOUT.clusterRootGeneration) {
    const clusterCount = canvas.clusterCount;
    const usable = canvas.width - canvas.marginX * 2;

    for (let col = 0; col < clusterCount; col += 1) {
      const branchX = canvas.marginX + ((col + 0.5) * usable) / clusterCount;
      const startY = generationBaseY(Math.min(maxGeneration, 8)) + 40;
      const endY = canvas.height - 48;
      const path = `M ${branchX} ${startY} C ${branchX} ${startY + 40}, ${branchX} ${endY - 40}, ${branchX} ${endY}`;

      edges.push({
        id: `root-anchor-${col}`,
        fromKey: `cluster-${col}`,
        toKey: `parchment-${col}`,
        child: { x: branchX, y: startY },
        parent: { x: branchX, y: endY },
        generation: 8,
        path,
        strokeWidth: FAMILY_TREE_LAYOUT.deepStrokeWidth,
        strokeOpacity: 0.35,
        strokeColor: color,
      });
    }
  }

  return { nodes, edges, forks, maxGeneration, canvas };
}

export function useTreeLayout(
  persons: FamilyTreePerson[],
  rootId: string,
  maxGenerations = DEFAULT_MAX_GENERATION,
): TreeLayoutResult {
  return useMemo(() => {
    const slots = buildPedigreeSlots(persons, rootId, maxGenerations);
    return computeFamilyTreeLayout(slots);
  }, [persons, rootId, maxGenerations]);
}

/* Compatibility stubs */
export function radiusForGeneration(generation: number): number {
  return generationBaseY(generation);
}

export function polarToCartesian(
  centerX: number,
  centerY: number,
  r: number,
  angleRad: number,
): { x: number; y: number } {
  return {
    x: centerX + r * Math.cos(angleRad),
    y: centerY + r * Math.sin(angleRad),
  };
}

export function angleForSlot(): number {
  return 0;
}
