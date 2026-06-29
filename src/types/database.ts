export type Gender = "male" | "female" | "unknown";

export type RelationshipType = "spouse" | "parent_child";

export type Person = {
  gedcomId: string;
  firstName: string | null;
  lastName: string | null;
  maidenName: string | null;
  gender: Gender;
  birthDate: string | null;
  birthPlace: string | null;
  deathDate: string | null;
  deathPlace: string | null;
  notes: string | null;
};

export type Relationship = {
  gedcomFamilyId: string | null;
  type: RelationshipType;
  fromGedcomId: string;
  toGedcomId: string;
  startDate: string | null;
  startPlace: string | null;
};
