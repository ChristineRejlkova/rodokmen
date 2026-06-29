import type { Person, Relationship } from "@/types/database";

export type GedcomImportSuccess = {
  success: true;
  persons: Person[];
  relationships: Relationship[];
};

export type GedcomImportFailure = {
  success: false;
  error: string;
  details?: string[];
};

export type GedcomImportResult = GedcomImportSuccess | GedcomImportFailure;

export type GedcomCompactNode = {
  type: string;
  data: Record<string, string | string[] | undefined>;
  children: GedcomCompactNode[];
};

export type GedcomCompactRoot = {
  type: "root";
  children: GedcomCompactNode[];
};
