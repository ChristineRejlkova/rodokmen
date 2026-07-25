import type { GedcomPersonRecord } from "@/types/gedcom-frontend";

import type { SvgTreeLayout } from "./types";

export type CommonAncestorResult = {
  personAId: string;
  personBId: string;
  /** Nejbližší společní předkové (MRCA). */
  ancestorIds: string[];
  /** Osoby na cestách A→MRCA a B→MRCA (včetně A, B, MRCA). */
  highlightedPersonIds: Set<string>;
  highlightedEdgeIds: Set<string>;
  highlightedNodeKeys: Set<string>;
};

function collectAncestorsWithDepth(
  personId: string,
  personById: Map<string, GedcomPersonRecord>,
): Map<string, number> {
  const depths = new Map<string, number>();
  const queue: Array<{ id: string; depth: number }> = [
    { id: personId, depth: 0 },
  ];

  while (queue.length > 0) {
    const current = queue.shift();

    if (!current) {
      break;
    }

    if (depths.has(current.id)) {
      continue;
    }

    depths.set(current.id, current.depth);
    const person = personById.get(current.id);

    if (!person) {
      continue;
    }

    if (person.fatherId) {
      queue.push({ id: person.fatherId, depth: current.depth + 1 });
    }

    if (person.motherId) {
      queue.push({ id: person.motherId, depth: current.depth + 1 });
    }
  }

  return depths;
}

/** Najde nejbližší společné předky (MRCA) dvou osob. */
export function findNearestCommonAncestors(
  personAId: string,
  personBId: string,
  persons: GedcomPersonRecord[],
): string[] {
  if (!personAId || !personBId || personAId === personBId) {
    return [];
  }

  const personById = new Map(persons.map((person) => [person.id, person]));

  if (!personById.has(personAId) || !personById.has(personBId)) {
    return [];
  }

  const depthsA = collectAncestorsWithDepth(personAId, personById);
  const depthsB = collectAncestorsWithDepth(personBId, personById);

  let bestScore = Number.POSITIVE_INFINITY;
  const candidates: string[] = [];

  for (const [ancestorId, depthA] of depthsA) {
    const depthB = depthsB.get(ancestorId);

    if (depthB == null) {
      continue;
    }

    const score = depthA + depthB;

    if (score < bestScore) {
      bestScore = score;
      candidates.length = 0;
      candidates.push(ancestorId);
    } else if (score === bestScore) {
      candidates.push(ancestorId);
    }
  }

  return candidates;
}

function walkPathPersonIds(
  fromId: string,
  toAncestorId: string,
  personById: Map<string, GedcomPersonRecord>,
): string[] {
  if (fromId === toAncestorId) {
    return [fromId];
  }

  const queue: Array<{ id: string; path: string[] }> = [
    { id: fromId, path: [fromId] },
  ];
  const visited = new Set<string>();

  while (queue.length > 0) {
    const current = queue.shift();

    if (!current || visited.has(current.id)) {
      continue;
    }

    visited.add(current.id);
    const person = personById.get(current.id);

    if (!person) {
      continue;
    }

    for (const parentId of [person.fatherId, person.motherId]) {
      if (!parentId) {
        continue;
      }

      const nextPath = [...current.path, parentId];

      if (parentId === toAncestorId) {
        return nextPath;
      }

      queue.push({ id: parentId, path: nextPath });
    }
  }

  return [];
}

function edgeIdBetweenNodes(
  childKey: string,
  parentKey: string,
  layout: SvgTreeLayout,
): string | null {
  const edge = layout.edges.find(
    (item) =>
      item.kind === "branch" &&
      item.fromKey === childKey &&
      item.toKey === parentKey,
  );

  return edge?.id ?? null;
}

/**
 * Spočítá zvýraznění vazby A–B přes nejbližší společné předky
 * (karty + SVG linie na cestách).
 */
export function computeCommonAncestorHighlight(
  personAId: string,
  personBId: string,
  persons: GedcomPersonRecord[],
  layout: SvgTreeLayout,
): CommonAncestorResult {
  const ancestorIds = findNearestCommonAncestors(
    personAId,
    personBId,
    persons,
  );
  const personById = new Map(persons.map((person) => [person.id, person]));
  const highlightedPersonIds = new Set<string>([personAId, personBId]);
  const highlightedEdgeIds = new Set<string>();
  const highlightedNodeKeys = new Set<string>();

  for (const id of [personAId, personBId, ...ancestorIds]) {
    const node = layout.nodeByPersonId.get(id);

    if (node) {
      highlightedNodeKeys.add(node.key);
    }

    highlightedPersonIds.add(id);
  }

  for (const ancestorId of ancestorIds) {
    for (const startId of [personAId, personBId]) {
      const path = walkPathPersonIds(startId, ancestorId, personById);

      for (let index = 0; index < path.length; index += 1) {
        const personId = path[index]!;
        highlightedPersonIds.add(personId);

        const node = layout.nodeByPersonId.get(personId);

        if (node) {
          highlightedNodeKeys.add(node.key);
        }

        if (index < path.length - 1) {
          const childNode = layout.nodeByPersonId.get(personId);
          const parentNode = layout.nodeByPersonId.get(path[index + 1]!);

          if (childNode && parentNode) {
            const edgeId = edgeIdBetweenNodes(
              childNode.key,
              parentNode.key,
              layout,
            );

            if (edgeId) {
              highlightedEdgeIds.add(edgeId);
            }
          }
        }
      }
    }
  }

  return {
    personAId,
    personBId,
    ancestorIds,
    highlightedPersonIds,
    highlightedEdgeIds,
    highlightedNodeKeys,
  };
}
