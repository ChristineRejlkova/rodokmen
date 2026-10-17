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
    marriageDate: null,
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

/** Maximální hloubka vývodu (počet generací předků) od dané osoby. */
export function countAncestorDepth(
  rootId: string,
  personById: Map<string, GedcomPersonRecord>,
  maxDepth = 32,
): number {
  let deepest = 0;
  const queue: Array<{ id: string; depth: number }> = [{ id: rootId, depth: 0 }];
  const seen = new Set<string>();

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current || seen.has(current.id) || current.depth > maxDepth) {
      continue;
    }
    seen.add(current.id);
    deepest = Math.max(deepest, current.depth);

    const person = personById.get(current.id);
    if (!person) {
      continue;
    }

    if (person.fatherId) {
      queue.push({ id: person.fatherId, depth: current.depth + 1 });
    }
    if (person.motherId) {
      queue.push({ id: person.motherId, depth: current.depth + 1 });
    }
  }

  return deepest;
}

/**
 * Kořen vývodu: preferovaný ID, jinak osoba která není rodičem nikoho
 * a má nejhlubší řetězec předků (typický proband GEDCOM exportu).
 */
export function resolveRootPersonId(
  persons: GedcomPersonRecord[],
  preferredRootId?: string,
): string {
  if (preferredRootId && persons.some((person) => person.id === preferredRootId)) {
    return preferredRootId;
  }

  if (persons.length === 0) {
    return "";
  }

  const personById = new Map(persons.map((person) => [person.id, person]));
  const parentIds = new Set<string>();
  for (const person of persons) {
    if (person.fatherId) {
      parentIds.add(person.fatherId);
    }
    if (person.motherId) {
      parentIds.add(person.motherId);
    }
  }

  const leaves = persons.filter((person) => !parentIds.has(person.id));
  const pool = leaves.length > 0 ? leaves : persons;

  let bestId = pool[0]!.id;
  let bestDepth = -1;

  for (const person of pool) {
    const depth = countAncestorDepth(person.id, personById);
    if (depth > bestDepth) {
      bestDepth = depth;
      bestId = person.id;
    }
  }

  return bestId;
}
