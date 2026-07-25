import type { TreeTemplateId } from "@/lib/genealogy/tree-templates";

import type { SvgTreeLayout, TreeNode } from "./types";

function findTowardRootNode(
  currentNode: TreeNode,
  layout: SvgTreeLayout,
): TreeNode | null {
  if (currentNode.branch === "root" || currentNode.depth === 0) {
    return null;
  }

  let best: TreeNode | null = null;

  for (const edge of layout.edges) {
    if (edge.kind !== "branch") {
      continue;
    }

    let other: TreeNode | undefined;

    if (edge.toKey === currentNode.key) {
      other = layout.nodeByKey.get(edge.fromKey);
    } else if (edge.fromKey === currentNode.key) {
      other = layout.nodeByKey.get(edge.toKey);
    }

    if (!other) {
      continue;
    }

    if (other.branch === "root" || other.depth < currentNode.depth) {
      if (!best || other.depth < best.depth) {
        best = other;
      }
    }
  }

  return best;
}

function findEdgeBetween(
  leftKey: string,
  rightKey: string,
  layout: SvgTreeLayout,
) {
  return layout.edges.find(
    (item) =>
      item.kind === "branch" &&
      ((item.fromKey === leftKey && item.toKey === rightKey) ||
        (item.fromKey === rightKey && item.toKey === leftKey)),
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

    const edge = findEdgeBetween(currentNode.key, towardRootNode.key, layout);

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
