import type { EditorGeneration } from "@/types/rodokmen";
import type { TreeTemplateId } from "@/lib/genealogy/tree-templates";

import type { LayoutMetrics, SvgTreeLayout, TreeEdge, TreeNode } from "./types";

function nodeKey(
  generationLevel: number,
  slotIndex: number,
  personId: string | null,
): string {
  return personId ?? `empty:${generationLevel}:${slotIndex}`;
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

function organicTrunkPath(
  points: Array<{ x: number; y: number }>,
  flowsDown: boolean,
): string {
  if (points.length < 2) {
    return "";
  }

  const [start, ...rest] = points;
  let path = `M ${start.x} ${start.y}`;

  for (let index = 0; index < rest.length; index += 1) {
    const current = rest[index];
    const previous = index === 0 ? start : rest[index - 1];
    const dy = current.y - previous.y;
    const direction = flowsDown ? 1 : -1;
    const c1x = previous.x;
    const c1y = previous.y + dy * 0.55 * direction;
    const c2x = current.x;
    const c2y = current.y - dy * 0.45 * direction;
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
  const flowsDown = template === "roots";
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

  const rowWidths = generations.map((generation) => {
    const slotCount = Math.max(generation.slots.length, 1);
    return (
      slotCount * metrics.cardWidth + Math.max(slotCount - 1, 0) * metrics.slotGap
    );
  });

  const contentWidth = Math.max(...rowWidths, metrics.cardWidth);
  const bandHeight =
    metrics.labelHeight + metrics.cardHeight + metrics.generationGap;
  const contentHeight =
    generations.length * bandHeight - metrics.generationGap + metrics.labelHeight;
  const paddingTop = flowsDown ? metrics.paddingY : metrics.paddingY + metrics.labelHeight;
  const paddingBottom = flowsDown ? metrics.paddingY : metrics.paddingY;
  const width = contentWidth + metrics.paddingX * 2;
  const height = contentHeight + paddingTop + paddingBottom;

  const nodeByKey = new Map<string, TreeNode>();
  const nodeByPersonId = new Map<string, TreeNode>();

  generations.forEach((generation, generationIndex) => {
    const rowWidth = rowWidths[generationIndex] ?? metrics.cardWidth;
    const rowStartX = metrics.paddingX + (contentWidth - rowWidth) / 2;
    const slotCount = generation.slots.length;

    const yCenter = flowsDown
      ? paddingTop +
        generationIndex * bandHeight +
        metrics.labelHeight +
        metrics.cardHeight / 2
      : height -
        paddingBottom -
        generationIndex * bandHeight -
        metrics.labelHeight -
        metrics.cardHeight / 2;

    generation.slots.forEach((person, slotIndex) => {
      const x =
        rowStartX +
        slotIndex * (metrics.cardWidth + metrics.slotGap) +
        metrics.cardWidth / 2;

      const key = nodeKey(generation.level, slotIndex, person?.id ?? null);
      const halfHeight = metrics.cardHeight / 2;

      const node: TreeNode = {
        key,
        personId: person?.id ?? null,
        person,
        generationLevel: generation.level,
        generationIndex,
        slotIndex,
        label: generation.label,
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

  const trunkPoints: Array<{ x: number; y: number }> = [];

  generations.forEach((generation, generationIndex) => {
    const generationNodes = nodes.filter(
      (node) => node.generationIndex === generationIndex,
    );

    if (generationNodes.length === 0) {
      return;
    }

    const centroidX =
      generationNodes.reduce((sum, node) => sum + node.x, 0) /
      generationNodes.length;
    const centroidY = generationNodes[0]?.y ?? 0;
    trunkPoints.push({ x: centroidX, y: centroidY });

    if (generationIndex === 0) {
      return;
    }

    const parentGeneration = generations[generationIndex];
    const childGeneration = generations[generationIndex - 1];

    if (!parentGeneration || !childGeneration) {
      return;
    }

    childGeneration.slots.forEach((_childPerson, childSlotIndex) => {
      const childNode = nodes.find(
        (node) =>
          node.generationIndex === generationIndex - 1 &&
          node.slotIndex === childSlotIndex,
      );

      if (!childNode) {
        return;
      }

      const parentSlots = [childSlotIndex * 2, childSlotIndex * 2 + 1];

      parentSlots.forEach((parentSlotIndex, branchIndex) => {
        const parentNode = nodes.find(
          (node) =>
            node.generationIndex === generationIndex &&
            node.slotIndex === parentSlotIndex,
        );

        if (!parentNode) {
          return;
        }

        const wobble = branchIndex === 0 ? -10 : 10;
        const path =
          template === "roots"
            ? organicBranchPath(
                childNode.anchorBottom,
                parentNode.anchorTop,
                wobble,
              )
            : organicBranchPath(
                childNode.anchorTop,
                parentNode.anchorBottom,
                wobble,
              );

        edges.push({
          id: `${childNode.key}->${parentNode.key}`,
          fromKey: childNode.key,
          toKey: parentNode.key,
          path,
          kind: "branch",
        });
      });
    });
  });

  const trunkPath = organicTrunkPath(trunkPoints, flowsDown);

  if (trunkPath) {
    edges.unshift({
      id: "trunk-spine",
      fromKey: trunkPoints[0] ? nodeKey(generations[0].level, 0, generations[0].slots[0]?.id ?? null) : "trunk",
      toKey: "trunk-end",
      path: trunkPath,
      kind: "trunk",
    });
  }

  return {
    nodes,
    edges,
    width,
    height,
    nodeByKey,
    nodeByPersonId,
  };
}
