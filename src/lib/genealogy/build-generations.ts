import type { EditorGeneration } from "@/types/rodokmen";
import type { GedcomPersonRecord } from "@/types/gedcom-frontend";

const GENERATION_LABELS = [
  "JÁ",
  "Rodiče",
  "Prarodiče",
  "Praprarodiče",
  "4. generace",
  "5. generace",
  "6. generace",
  "7. generace",
  "8. generace",
  "9. generace",
] as const;

/** Kořen + 9 generací předků (shodné s mock / šablonou rodokmenu). */
const ANCESTOR_MAX_DEPTH = 10;

function buildParentMap(persons: GedcomPersonRecord[]) {
  const parentsOf = new Map<string, string[]>();

  for (const person of persons) {
    const parents = [person.fatherId, person.motherId].filter(
      (id): id is string => Boolean(id),
    );

    if (parents.length > 0) {
      parentsOf.set(person.id, parents);
    }
  }

  return parentsOf;
}

function sortParents(
  parentIds: string[],
  personById: Map<string, GedcomPersonRecord>,
): string[] {
  return [...parentIds].sort((leftId, rightId) => {
    const leftGender = personById.get(leftId)?.gender;
    const rightGender = personById.get(rightId)?.gender;

    if (leftGender === "M" && rightGender !== "M") {
      return -1;
    }

    if (leftGender === "F" && rightGender !== "F") {
      return 1;
    }

    return leftId.localeCompare(rightId);
  });
}

function collectPedigreeIds(
  rootId: string,
  parentsOf: Map<string, string[]>,
  personById: Map<string, GedcomPersonRecord>,
  maxDepth = ANCESTOR_MAX_DEPTH,
): string[][] {
  const levels: string[][] = [[rootId]];

  for (let depth = 1; depth < maxDepth; depth += 1) {
    const previousLevel = levels[depth - 1] ?? [];
    const nextLevel: string[] = [];

    for (const personId of previousLevel) {
      const parents = sortParents(parentsOf.get(personId) ?? [], personById);
      nextLevel.push(parents[0] ?? "", parents[1] ?? "");
    }

    if (nextLevel.every((personId) => !personId)) {
      break;
    }

    levels.push(nextLevel);
  }

  return levels;
}

export function buildGenerationsFromPersons(
  persons: GedcomPersonRecord[],
  rootId: string,
): EditorGeneration[] {
  const personById = new Map(persons.map((person) => [person.id, person]));
  const parentsOf = buildParentMap(persons);

  if (!rootId || !personById.has(rootId)) {
    return [];
  }

  const levels = collectPedigreeIds(rootId, parentsOf, personById);

  return levels.map((level, index) => ({
    level: index + 1,
    label: GENERATION_LABELS[index] ?? `${index + 1}. generace`,
    slots: level.map((personId) =>
      personId ? (personById.get(personId) ?? null) : null,
    ),
    branch: index === 0 ? ("root" as const) : ("ancestors" as const),
    depth: index,
  }));
}
