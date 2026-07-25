import type { GedcomPersonRecord } from "@/types/gedcom-frontend";

import { displayPersonName } from "./person-utils";

export function normalizeSearchText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
}

function personSearchHaystack(person: GedcomPersonRecord): string {
  return normalizeSearchText(
    [
      person.firstName,
      person.lastName,
      person.birthDate,
      person.birthPlace,
      person.deathDate,
      person.id,
    ]
      .filter(Boolean)
      .join(" "),
  );
}

export function filterPersonsForSearch(
  persons: GedcomPersonRecord[],
  query: string,
  limit: number,
): GedcomPersonRecord[] {
  const normalizedQuery = normalizeSearchText(query);

  const sorted = [...persons].sort((left, right) =>
    displayPersonName(left).localeCompare(displayPersonName(right), "cs"),
  );

  if (!normalizedQuery) {
    return sorted.slice(0, limit);
  }

  return sorted
    .filter((person) => personSearchHaystack(person).includes(normalizedQuery))
    .slice(0, limit);
}
