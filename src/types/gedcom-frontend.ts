export type GedcomGender = "M" | "F";

export type GedcomPersonRecord = {
  id: string;
  firstName: string;
  lastName: string;
  birthDate: string | null;
  birthPlace: string | null;
  deathDate: string | null;
  deathPlace: string | null;
  /** Datum sňatku (zejména u žen v tiskové šabloně). */
  marriageDate: string | null;
  gender: GedcomGender;
  fatherId: string | null;
  motherId: string | null;
  spouses: string[];
};

export type GedcomPersonsParseSuccess = {
  success: true;
  persons: GedcomPersonRecord[];
  warnings: string[];
};

export type GedcomPersonsParseFailure = {
  success: false;
  error: string;
  details?: string[];
  warnings?: string[];
};

export type GedcomPersonsParseResult =
  | GedcomPersonsParseSuccess
  | GedcomPersonsParseFailure;
