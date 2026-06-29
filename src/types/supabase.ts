import type { Person, Relationship } from "@/types/database";

export type PersonRow = {
  id: string;
  gedcom_id: string;
  first_name: string | null;
  last_name: string | null;
  maiden_name: string | null;
  gender: Person["gender"];
  birth_date: string | null;
  birth_place: string | null;
  death_date: string | null;
  death_place: string | null;
  notes: string | null;
  created_at: string;
};

export type RelationshipRow = {
  id: string;
  gedcom_family_id: string | null;
  type: Relationship["type"];
  from_person_id: string;
  to_person_id: string;
  start_date: string | null;
  start_place: string | null;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      persons: {
        Row: PersonRow;
        Insert: Omit<PersonRow, "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<PersonRow>;
        Relationships: [];
      };
      relationships: {
        Row: RelationshipRow;
        Insert: Omit<RelationshipRow, "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<RelationshipRow>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

export type StoredPerson = Person & { id: string };
export type StoredRelationship = Relationship & {
  id: string;
  fromPersonId: string;
  toPersonId: string;
};

export type GedcomImportPayload = {
  persons: StoredPerson[];
  relationships: StoredRelationship[];
};
