import { useMemo } from "react";

import {
  FAMILY_TREE_CANVAS,
  type FamilyTreePerson,
  type FamilyTreeSlot,
  type LayoutEdge,
  type LayoutNode,
  type TreeLayoutResult,
} from "./types";

const MAX_GENERATIONS = 8;

function strokeWidthForGeneration(generation: number): number {
  // Gen 1 = 6px … Gen 7/8 ≈ 1.2px
  const table: Record<number, number> = {
    1: 6,
    2: 4.5,
    3: 3,
    4: 2.4,
    5: 1.9,
    6: 1.5,
    7: 1.2,
    8: 1.2,
  };

  return table[generation] ?? 1.2;
}

function cardSizeForDepth(maxGeneration: number): { width: number; height: number } {
  if (maxGeneration <= 3) {
    return { width: 168, height: 78 };
  }

  if (maxGeneration <= 4) {
    return { width: 132, height: 64 };
  }

  if (maxGeneration <= 5) {
    return { width: 96, height: 52 };
  }

  if (maxGeneration <= 6) {
    return { width: 72, height: 44 };
  }

  return { width: 52, height: 36 };
}

function cubicRootPath(
  child: { x: number; y: number },
  parent: { x: number; y: number },
): string {
  const midY = (child.y + parent.y) / 2;
  return `M ${child.x} ${child.y} C ${child.x} ${midY}, ${parent.x} ${midY}, ${parent.x} ${parent.y}`;
}

function nodeKey(generation: number, slotIndex: number): string {
  return `g${generation}-s${slotIndex}`;
}

function generationY(generation: number, maxGeneration: number): number {
  if (generation === 0) {
    return FAMILY_TREE_CANVAS.rootY;
  }

  if (maxGeneration <= 1) {
    return FAMILY_TREE_CANVAS.firstGenY;
  }

  const t = (generation - 1) / (maxGeneration - 1);
  return (
    FAMILY_TREE_CANVAS.firstGenY +
    t * (FAMILY_TREE_CANVAS.lastGenY - FAMILY_TREE_CANVAS.firstGenY)
  );
}

/**
 * Sestaví pevné pedigree sloty 0…maxGeneration z flat mapy osob.
 * Otec = sudý slot (2i), matka = lichý (2i+1).
 */
export function buildPedigreeSlots(
  persons: FamilyTreePerson[],
  rootId: string,
  maxGenerations = MAX_GENERATIONS,
): FamilyTreeSlot[] {
  const byId = new Map(persons.map((person) => [person.id, person]));
  const slots: FamilyTreeSlot[] = [];

  if (!byId.has(rootId)) {
    return slots;
  }

  const levelIds: Array<Array<string | null>> = [[rootId]];

  for (let depth = 1; depth < maxGenerations; depth += 1) {
    const previous = levelIds[depth - 1] ?? [];
    const next: Array<string | null> = [];

    for (const personId of previous) {
      const person = personId ? byId.get(personId) : undefined;
      next.push(person?.parents?.fatherId ?? null);
      next.push(person?.parents?.motherId ?? null);
    }

    if (next.every((id) => !id)) {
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
    return {
      nodes: [],
      edges: [],
      maxGeneration: 0,
      cardWidth: 168,
      cardHeight: 78,
    };
  }

  const maxGeneration = Math.max(...slots.map((slot) => slot.generation));
  const { width: cardWidth, height: cardHeight } = cardSizeForDepth(maxGeneration);
  const halfW = cardWidth / 2;
  const halfH = cardHeight / 2;

  const xByKey = new Map<string, number>();
  const leafCount = 2 ** maxGeneration;

  // 1) Nejhlubší generace — rovnoměrně napříč X
  for (let slotIndex = 0; slotIndex < leafCount; slotIndex += 1) {
    const x =
      FAMILY_TREE_CANVAS.marginX +
      ((slotIndex + 0.5) * FAMILY_TREE_CANVAS.usableWidth) / leafCount;
    xByKey.set(nodeKey(maxGeneration, slotIndex), x);
  }

  // 2) Horní generace — střed mezi dvěma dětmi
  for (let generation = maxGeneration - 1; generation >= 0; generation -= 1) {
    const count = 2 ** generation;

    for (let slotIndex = 0; slotIndex < count; slotIndex += 1) {
      if (generation === 0) {
        xByKey.set(nodeKey(0, 0), FAMILY_TREE_CANVAS.rootX);
        continue;
      }

      const left = xByKey.get(nodeKey(generation + 1, slotIndex * 2));
      const right = xByKey.get(nodeKey(generation + 1, slotIndex * 2 + 1));

      if (left == null || right == null) {
        continue;
      }

      xByKey.set(nodeKey(generation, slotIndex), (left + right) / 2);
    }
  }

  const slotByKey = new Map(
    slots.map((slot) => [nodeKey(slot.generation, slot.slotIndex), slot]),
  );

  const nodes: LayoutNode[] = [];

  for (let generation = 0; generation <= maxGeneration; generation += 1) {
    const count = 2 ** generation;
    const y = generationY(generation, maxGeneration);

    for (let slotIndex = 0; slotIndex < count; slotIndex += 1) {
      const key = nodeKey(generation, slotIndex);
      const x = xByKey.get(key);

      if (x == null) {
        continue;
      }

      const slot = slotByKey.get(key);
      const person = slot?.person ?? null;

      nodes.push({
        key,
        generation,
        slotIndex,
        person,
        x,
        y,
        width: generation === 0 ? Math.max(cardWidth, 148) : cardWidth,
        height: generation === 0 ? Math.max(cardHeight, 72) : cardHeight,
        anchorTop: { x, y: y - halfH },
        anchorBottom: { x, y: y + halfH },
      });
    }
  }

  // Uprav kotvy podle skutečné výšky karty (root může být větší)
  for (const node of nodes) {
    node.anchorTop = { x: node.x, y: node.y - node.height / 2 };
    node.anchorBottom = { x: node.x, y: node.y + node.height / 2 };
  }

  const nodeByKey = new Map(nodes.map((node) => [node.key, node]));
  const edges: LayoutEdge[] = [];

  for (const node of nodes) {
    if (node.generation === 0) {
      continue;
    }

    const parentSlot = Math.floor(node.slotIndex / 2);
    const childKey = nodeKey(node.generation - 1, parentSlot);
    const childNode = nodeByKey.get(childKey);

    if (!childNode) {
      continue;
    }

    const child = childNode.anchorBottom;
    const parent = node.anchorTop;

    edges.push({
      id: `${childKey}->${node.key}`,
      fromKey: childKey,
      toKey: node.key,
      child,
      parent,
      generation: node.generation,
      path: cubicRootPath(child, parent),
      strokeWidth: strokeWidthForGeneration(node.generation),
    });
  }

  return {
    nodes,
    edges,
    maxGeneration,
    cardWidth,
    cardHeight,
  };
}

export function useTreeLayout(
  persons: FamilyTreePerson[],
  rootId: string,
  maxGenerations = MAX_GENERATIONS,
): TreeLayoutResult {
  return useMemo(() => {
    const slots = buildPedigreeSlots(persons, rootId, maxGenerations);
    return computeFamilyTreeLayout(slots);
  }, [persons, rootId, maxGenerations]);
}
