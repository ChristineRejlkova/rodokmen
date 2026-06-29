import type { GedcomPersonRecord } from "@/types/gedcom-frontend";
import type { StoredPerson, StoredRelationship } from "@/types/supabase";

export type AppView = "editor" | "preview";

export type FamilyData = {
  persons: StoredPerson[];
  relationships: StoredRelationship[];
};

export type EditorGeneration = {
  level: number;
  label: string;
  slots: Array<GedcomPersonRecord | null>;
};
