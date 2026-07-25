import type { GedcomPersonRecord } from "@/types/gedcom-frontend";
import type { StoredPerson, StoredRelationship } from "@/types/supabase";

export type AppView = "editor" | "preview";

export type FamilyData = {
  persons: StoredPerson[];
  relationships: StoredRelationship[];
};

/** Větev generace vůči výchozí osobě (JÁ). */
export type GenerationBranch = "root" | "ancestors" | "descendants";

export type EditorGeneration = {
  level: number;
  label: string;
  slots: Array<GedcomPersonRecord | null>;
  branch: GenerationBranch;
  /** Vzdálenost od JÁ (0 = výchozí osoba). */
  depth: number;
};
