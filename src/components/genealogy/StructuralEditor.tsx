"use client";

import type { RelativeKind } from "@/lib/genealogy/person-mutations";
import type { TreeTemplateId } from "@/lib/genealogy/tree-templates";
import type { EditorGeneration } from "@/types/rodokmen";
import type { GedcomPersonRecord } from "@/types/gedcom-frontend";

import { SvgGenealogyTree } from "./SvgGenealogyTree";

type StructuralEditorProps = {
  individuals: GedcomPersonRecord[];
  generations: EditorGeneration[];
  template: TreeTemplateId;
  rootPersonId: string;
  onEditPerson?: (person: GedcomPersonRecord) => void;
  onAddRelative?: (
    anchorPerson: GedcomPersonRecord,
    kind: RelativeKind,
  ) => void;
  onFillEmptySlot?: (generationLevel: number, slotIndex: number) => void;
};

export function StructuralEditor(props: StructuralEditorProps) {
  return <SvgGenealogyTree {...props} />;
}
