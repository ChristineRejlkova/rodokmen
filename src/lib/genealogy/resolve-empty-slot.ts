import type { EditorGeneration } from "@/types/rodokmen";
import type { TreeTemplateId } from "@/lib/genealogy/tree-templates";

import type { RelativeKind } from "./person-mutations";

export function resolveEmptySlotRelative(
  generations: EditorGeneration[],
  _template: TreeTemplateId,
  generationLevel: number,
  slotIndex: number,
): { anchorId: string; kind: RelativeKind } | null {
  const parentGeneration = generations.find(
    (generation) => generation.level === generationLevel - 1,
  );

  if (!parentGeneration) {
    return null;
  }

  const child = parentGeneration.slots[Math.floor(slotIndex / 2)];
  if (!child) {
    return null;
  }

  return {
    anchorId: child.id,
    kind: slotIndex % 2 === 0 ? "father" : "mother",
  };
}
