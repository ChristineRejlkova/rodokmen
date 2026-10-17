import { formatDate, type DateFormatMode } from "@/lib/genealogy/format-date";
import { displayPersonName } from "@/lib/genealogy/person-utils";
import type { FamilyTreePerson } from "@/lib/genealogy/family-tree/types";
import type { GedcomPersonRecord } from "@/types/gedcom-frontend";

/** Mapuje GEDCOM osoby na flat pedigree model pro FamilyTree. */
export function toFamilyTreePersons(
  persons: GedcomPersonRecord[],
  dateFormat: DateFormatMode = "numeric",
): FamilyTreePerson[] {
  return persons.map((person) => ({
    id: person.id,
    name: displayPersonName(person),
    birthDate: person.birthDate
      ? formatDate(person.birthDate, dateFormat)
      : undefined,
    deathDate: person.deathDate
      ? formatDate(person.deathDate, dateFormat)
      : undefined,
    marriedDate: person.marriageDate
      ? formatDate(person.marriageDate, dateFormat)
      : undefined,
    gender: person.gender,
    parents: {
      fatherId: person.fatherId ?? undefined,
      motherId: person.motherId ?? undefined,
    },
  }));
}
