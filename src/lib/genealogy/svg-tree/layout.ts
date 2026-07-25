import type { EditorGeneration, GenerationBranch } from "@/types/rodokmen";
import type { TreeTemplateId } from "@/lib/genealogy/tree-templates";
import { buildChildrenMap } from "@/lib/genealogy/build-descendant-generations";

import type { LayoutMetrics, SvgTreeLayout, TreeEdge, TreeNode } from "./types";

function nodeKey(
  generationLevel: number,
  slotIndex: number,
  personId: string | null,
): string {
  return `${generationLevel}:${slotIndex}:${personId ?? "empty"}`;
}

function organicBranchPath(
  from: { x: number; y: number },
  to: { x: number; y: number },
  wobble: number,
): string {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const c1x = from.x + dx * 0.12 + wobble;
  const c1y = from.y + dy * 0.42;
  const c2x = to.x - dx * 0.12 - wobble * 0.5;
  const c2y = to.y - dy * 0.42;

  return `M ${from.x} ${from.y} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${to.x} ${to.y}`;
}

function organicTrunkPath(points: Array<{ x: number; y: number }>): string {
  if (points.length < 2) {
    return "";
  }

  const [start, ...rest] = points;
  let path = `M ${start.x} ${start.y}`;

  for (let index = 0; index < rest.length; index += 1) {
    const current = rest[index]!;
    const previous = index === 0 ? start! : rest[index - 1]!;
    const dy = current.y - previous.y;
    const c1x = previous.x;
    const c1y = previous.y + dy * 0.55;
    const c2x = current.x;
    const c2y = current.y - dy * 0.45;
    path += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${current.x} ${current.y}`;
  }

  return path;
}

export function getLayoutMetrics(isCompact: boolean): LayoutMetrics {
  return {
    cardWidth: isCompact ? 160 : 176,
    cardHeight: isCompact ? 96 : 108,
    slotGap: isCompact ? 16 : 20,
    generationGap: isCompact ? 72 : 96,
    labelHeight: 44,
    paddingX: isCompact ? 32 : 48,
    paddingY: isCompact ? 32 : 48,
    trunkStroke: isCompact ? 5 : 8,
    branchStroke: isCompact ? 2.5 : 4,
  };
}

type VisualRow = {
  generation: EditorGeneration;
  /** Index in original generations array. */
  sourceIndex: number;
};

/**
 * Pořadí řádků shora dolů:
 * - roots: JÁ → předci
 * - crown: potomci (nejvzdálenější) → … → JÁ
 * - hourglass: potomci ↑ → JÁ → předci ↓
 */
function orderVisualRows(
  generations: EditorGeneration[],
  template: TreeTemplateId,
): VisualRow[] {
  if (template === "hourglass") {
    const root = generations.find((generation) => generation.branch === "root");
    const ancestors = generations
      .map((generation, sourceIndex) => ({ generation, sourceIndex }))
      .filter((row) => row.generation.branch === "ancestors")
      .sort((left, right) => left.generation.depth - right.generation.depth);
    const descendants = generations
      .map((generation, sourceIndex) => ({ generation, sourceIndex }))
      .filter((row) => row.generation.branch === "descendants")
      .sort((left, right) => right.generation.depth - left.generation.depth);

    const rows: VisualRow[] = [...descendants];

    if (root) {
      rows.push({
        generation: root,
        sourceIndex: generations.indexOf(root),
      });
    }

    rows.push(...ancestors);
    return rows;
  }

  if (template === "crown") {
    return generations
      .map((generation, sourceIndex) => ({ generation, sourceIndex }))
      .sort((left, right) => right.generation.depth - left.generation.depth);
  }

  return generations.map((generation, sourceIndex) => ({
    generation,
    sourceIndex,
  }));
}

function addPedigreeEdges(
  edges: TreeEdge[],
  nodes: TreeNode[],
  childGeneration: EditorGeneration,
  parentGeneration: EditorGeneration,
  flowsTowardParentsDown: boolean,
): void {
  childGeneration.slots.forEach((_childPerson, childSlotIndex) => {
    const childNode = nodes.find(
      (node) =>
        node.generationLevel === childGeneration.level &&
        node.slotIndex === childSlotIndex,
    );

    if (!childNode) {
      return;
    }

    const parentSlots = [childSlotIndex * 2, childSlotIndex * 2 + 1];

    parentSlots.forEach((parentSlotIndex, branchIndex) => {
      const parentNode = nodes.find(
        (node) =>
          node.generationLevel === parentGeneration.level &&
          node.slotIndex === parentSlotIndex,
      );

      if (!parentNode) {
        return;
      }

      const wobble = branchIndex === 0 ? -10 : 10;
      const path = flowsTowardParentsDown
        ? organicBranchPath(childNode.anchorBottom, parentNode.anchorTop, wobble)
        : organicBranchPath(childNode.anchorTop, parentNode.anchorBottom, wobble);

      edges.push({
        id: `${childNode.key}->${parentNode.key}`,
        fromKey: childNode.key,
        toKey: parentNode.key,
        path,
        kind: "branch",
      });
    });
  });
}

function addDescendantEdges(
  edges: TreeEdge[],
  nodes: TreeNode[],
  parentGeneration: EditorGeneration,
  childGeneration: EditorGeneration,
  childrenOf: Map<string, string[]>,
  flowsTowardChildrenUp: boolean,
): void {
  parentGeneration.slots.forEach((parentPerson) => {
    if (!parentPerson) {
      return;
    }

    const parentNode = nodes.find((node) => node.personId === parentPerson.id);

    if (!parentNode) {
      return;
    }

    const childIds = childrenOf.get(parentPerson.id) ?? [];

    childIds.forEach((childId, branchIndex) => {
      const childInRow = childGeneration.slots.some(
        (person) => person?.id === childId,
      );

      if (!childInRow) {
        return;
      }

      const childNode = nodes.find((node) => node.personId === childId);

      if (!childNode) {
        return;
      }

      const wobble = branchIndex % 2 === 0 ? -10 : 10;
      const path = flowsTowardChildrenUp
        ? organicBranchPath(parentNode.anchorTop, childNode.anchorBottom, wobble)
        : organicBranchPath(
            parentNode.anchorBottom,
            childNode.anchorTop,
            wobble,
          );

      edges.push({
        id: `${parentNode.key}->${childNode.key}`,
        fromKey: parentNode.key,
        toKey: childNode.key,
        path,
        kind: "branch",
      });
    });
  });
}

export function computeSvgTreeLayout(
  generations: EditorGeneration[],
  template: TreeTemplateId,
  isCompact: boolean,
  metricsOverride?: Partial<LayoutMetrics>,
): SvgTreeLayout {
  const metrics = {
    ...getLayoutMetrics(isCompact),
    ...metricsOverride,
  };
  const nodes: TreeNode[] = [];
  const edges: TreeEdge[] = [];

  if (generations.length === 0) {
    return {
      nodes,
      edges,
      width: 0,
      height: 0,
      nodeByKey: new Map(),
      nodeByPersonId: new Map(),
    };
  }

  const visualRows = orderVisualRows(generations, template);
  const rowWidths = visualRows.map(({ generation }) => {
    const slotCount = Math.max(generation.slots.length, 1);
    return (
      slotCount * metrics.cardWidth + Math.max(slotCount - 1, 0) * metrics.slotGap
    );
  });

  const contentWidth = Math.max(...rowWidths, metrics.cardWidth);
  const bandHeight =
    metrics.labelHeight + metrics.cardHeight + metrics.generationGap;
  const contentHeight =
    visualRows.length * bandHeight - metrics.generationGap + metrics.labelHeight;
  const paddingTop = metrics.paddingY + metrics.labelHeight;
  const paddingBottom = metrics.paddingY;
  const width = contentWidth + metrics.paddingX * 2;
  const height = contentHeight + paddingTop + paddingBottom;

  const nodeByKey = new Map<string, TreeNode>();
  const nodeByPersonId = new Map<string, TreeNode>();

  visualRows.forEach(({ generation, sourceIndex }, visualIndex) => {
    const rowWidth = rowWidths[visualIndex] ?? metrics.cardWidth;
    const rowStartX = metrics.paddingX + (contentWidth - rowWidth) / 2;
    const yCenter =
      paddingTop +
      visualIndex * bandHeight +
      metrics.labelHeight +
      metrics.cardHeight / 2;

    generation.slots.forEach((person, slotIndex) => {
      const x =
        rowStartX +
        slotIndex * (metrics.cardWidth + metrics.slotGap) +
        metrics.cardWidth / 2;

      const key = nodeKey(generation.level, slotIndex, person?.id ?? null);
      const halfHeight = metrics.cardHeight / 2;
      const branch: GenerationBranch = generation.branch;
      const depth = generation.depth;

      const node: TreeNode = {
        key,
        personId: person?.id ?? null,
        person,
        generationLevel: generation.level,
        generationIndex: sourceIndex,
        slotIndex,
        label: generation.label,
        branch,
        depth,
        x,
        y: yCenter,
        anchorTop: { x, y: yCenter - halfHeight },
        anchorBottom: { x, y: yCenter + halfHeight },
      };

      nodes.push(node);
      nodeByKey.set(key, node);

      if (person) {
        nodeByPersonId.set(person.id, node);
      }
    });
  });

  const childrenOf = buildChildrenMap(
    generations.flatMap((generation) =>
      generation.slots.filter((person): person is NonNullable<typeof person> =>
        Boolean(person),
      ),
    ),
  );

  const byBranchDepth = (branch: GenerationBranch, depth: number) =>
    generations.find(
      (generation) => generation.branch === branch && generation.depth === depth,
    );

  const rootGeneration = byBranchDepth("root", 0) ?? generations[0];

  if (template === "roots" || template === "hourglass") {
    const ancestorDepths = generations
      .filter((generation) => generation.branch === "ancestors")
      .map((generation) => generation.depth)
      .sort((left, right) => left - right);

    for (const depth of ancestorDepths) {
      const parentGeneration = byBranchDepth("ancestors", depth);
      const childGeneration =
        depth === 1
          ? rootGeneration
          : byBranchDepth("ancestors", depth - 1);

      if (!parentGeneration || !childGeneration) {
        continue;
      }

      addPedigreeEdges(edges, nodes, childGeneration, parentGeneration, true);
    }
  }

  if (template === "crown" || template === "hourglass") {
    const descendantDepths = generations
      .filter((generation) => generation.branch === "descendants")
      .map((generation) => generation.depth)
      .sort((left, right) => left - right);

    for (const depth of descendantDepths) {
      const childGeneration = byBranchDepth("descendants", depth);
      const parentGeneration =
        depth === 1
          ? rootGeneration
          : byBranchDepth("descendants", depth - 1);

      if (!parentGeneration || !childGeneration) {
        continue;
      }

      addDescendantEdges(
        edges,
        nodes,
        parentGeneration,
        childGeneration,
        childrenOf,
        true,
      );
    }
  }

  const trunkPoints = visualRows
    .map(({ generation }) => {
      const generationNodes = nodes.filter(
        (node) => node.generationLevel === generation.level,
      );

      if (generationNodes.length === 0) {
        return null;
      }

      const centroidX =
        generationNodes.reduce((sum, node) => sum + node.x, 0) /
        generationNodes.length;
      const centroidY = generationNodes[0]?.y ?? 0;

      return { x: centroidX, y: centroidY };
    })
    .filter((point): point is { x: number; y: number } => Boolean(point));

  const trunkPath = organicTrunkPath(trunkPoints);

  if (trunkPath) {
    const rootNode = nodes.find((node) => node.branch === "root");
    edges.unshift({
      id: "trunk-spine",
      fromKey: rootNode?.key ?? "trunk",
      toKey: "trunk-end",
      path: trunkPath,
      kind: "trunk",
    });
  }

  const uniqueEdges: TreeEdge[] = [];
  const seenEdgeIds = new Set<string>();

  for (const edge of edges) {
    if (seenEdgeIds.has(edge.id)) {
      continue;
    }

    seenEdgeIds.add(edge.id);
    uniqueEdges.push(edge);
  }

  return {
    nodes,
    edges: uniqueEdges,
    width,
    height,
    nodeByKey,
    nodeByPersonId,
  };
}
