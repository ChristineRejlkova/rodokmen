import type { GedcomGender, GedcomPersonRecord } from "@/types/gedcom-frontend";
import { formatDate, type DateFormatMode } from "@/lib/genealogy/format-date";

export function displayPersonName(person: Pick<GedcomPersonRecord, "firstName" | "lastName">): string {
  const parts = [person.firstName, person.lastName].filter(Boolean);
  return parts.length > 0 ? parts.join(" ") : "Neznámá osoba";
}

export function formatLifeDates(
  person: Pick<GedcomPersonRecord, "birthDate" | "birthPlace" | "deathDate" | "deathPlace">,
  dateFormat: DateFormatMode = "numeric",
): string {
  const birthDate = formatDate(person.birthDate, dateFormat);
  const deathDate = formatDate(person.deathDate, dateFormat);
  const birth = [birthDate || null, person.birthPlace].filter(Boolean).join(", ");
  const death = [deathDate || null, person.deathPlace].filter(Boolean).join(", ");

  if (birth && death) {
    return `* ${birth}  † ${death}`;
  }

  if (birth) {
    return `* ${birth}`;
  }

  if (death) {
    return `† ${death}`;
  }

  return "Datum neuvedeno";
}

export function createEmptyPerson(gender: GedcomGender): GedcomPersonRecord {
  return {
    id: generatePersonId(),
    firstName: "",
    lastName: "",
    birthDate: null,
    birthPlace: null,
    deathDate: null,
    deathPlace: null,
    gender,
    fatherId: null,
    motherId: null,
    spouses: [],
  };
}

export function generatePersonId(): string {
  const suffix =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : `${Date.now()}`;

  return `@I${suffix}_new@`;
}

export function resolveRootPersonId(
  persons: GedcomPersonRecord[],
  preferredRootId?: string,
): string {
  if (preferredRootId && persons.some((person) => person.id === preferredRootId)) {
    return preferredRootId;
  }

  const parentIds = new Set<string>();
  for (const person of persons) {
    if (person.fatherId) {
      parentIds.add(person.fatherId);
    }
    if (person.motherId) {
      parentIds.add(person.motherId);
    }
  }

  const leaf = persons.find((person) => !parentIds.has(person.id));
  return leaf?.id ?? persons[0]?.id ?? "";
}
