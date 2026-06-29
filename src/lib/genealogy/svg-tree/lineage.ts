import type { TreeTemplateId } from "@/lib/genealogy/tree-templates";

import type { SvgTreeLayout } from "./types";

function findTowardRootNode(
  currentNode: SvgTreeLayout["nodes"][number],
  layout: SvgTreeLayout,
) {
  if (currentNode.generationIndex === 0) {
    return null;
  }

  return layout.nodes.find(
    (node) =>
      node.generationIndex === currentNode.generationIndex - 1 &&
      node.slotIndex === Math.floor(currentNode.slotIndex / 2),
  );
}

export function getLineageEdgeIds(
  personId: string,
  rootPersonId: string,
  _template: TreeTemplateId,
  layout: SvgTreeLayout,
): Set<string> {
  const highlighted = new Set<string>();

  if (!personId) {
    return highlighted;
  }

  if (personId === rootPersonId) {
    highlighted.add("trunk-spine");
    return highlighted;
  }

  let currentNode = layout.nodeByPersonId.get(personId);

  while (currentNode && currentNode.personId !== rootPersonId) {
    const towardRootNode = findTowardRootNode(currentNode, layout);

    if (!towardRootNode) {
      break;
    }

    const fromKey = towardRootNode.key;
    const toKey = currentNode.key;

    const edge = layout.edges.find(
      (item) =>
        item.kind === "branch" &&
        item.fromKey === fromKey &&
        item.toKey === toKey,
    );

    if (edge) {
      highlighted.add(edge.id);
    }

    currentNode = towardRootNode;
  }

  if (currentNode?.personId === rootPersonId) {
    highlighted.add("trunk-spine");
  }

  return highlighted;
}

export function getLineageNodeKeys(
  personId: string,
  rootPersonId: string,
  _template: TreeTemplateId,
  layout: SvgTreeLayout,
): Set<string> {
  const keys = new Set<string>();
  const rootNode = layout.nodeByPersonId.get(rootPersonId);

  if (rootNode) {
    keys.add(rootNode.key);
  }

  if (!personId) {
    return keys;
  }

  const startNode = layout.nodeByPersonId.get(personId);
  if (startNode) {
    keys.add(startNode.key);
  }

  let currentNode = startNode;

  while (currentNode && currentNode.personId !== rootPersonId) {
    const towardRootNode = findTowardRootNode(currentNode, layout);
    if (!towardRootNode) {
      break;
    }

    keys.add(towardRootNode.key);
    currentNode = towardRootNode;
  }

  return keys;
}
