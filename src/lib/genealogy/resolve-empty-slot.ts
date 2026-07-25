import type { EditorGeneration } from "@/types/rodokmen";
import type { TreeTemplateId } from "@/lib/genealogy/tree-templates";

import type { RelativeKind } from "./person-mutations";

export function resolveEmptySlotRelative(
  generations: EditorGeneration[],
  template: TreeTemplateId,
  generationLevel: number,
  slotIndex: number,
): { anchorId: string; kind: RelativeKind } | null {
  const target = generations.find(
    (generation) => generation.level === generationLevel,
  );

  if (!target) {
    return null;
  }

  // Prázdné sloty ve vývodu předků — otec/matka dítěte v bližší generaci
  if (target.branch === "ancestors" || template === "roots") {
    const childGeneration = generations.find(
      (generation) =>
        (generation.branch === "ancestors" || generation.branch === "root") &&
        generation.depth === target.depth - 1,
    );

    if (!childGeneration) {
      return null;
    }

    const child = childGeneration.slots[Math.floor(slotIndex / 2)];
    if (!child) {
      return null;
    }

    return {
      anchorId: child.id,
      kind: slotIndex % 2 === 0 ? "father" : "mother",
    };
  }

  // Prázdné sloty v rozrodu potomků — dítě rodiče v bližší generaci
  if (target.branch === "descendants") {
    const parentGeneration = generations.find(
      (generation) =>
        (generation.branch === "descendants" || generation.branch === "root") &&
        generation.depth === target.depth - 1,
    );

    const parent = parentGeneration?.slots[0];
    if (!parent) {
      return null;
    }

    return {
      anchorId: parent.id,
      kind: "child",
    };
  }

  return null;
}
