import type { EditorGeneration } from "@/types/rodokmen";
import type { GedcomPersonRecord } from "@/types/gedcom-frontend";

const DESCENDANT_LABELS = [
  "JÁ",
  "Děti",
  "Vnoučata",
  "Pravnoučata",
  "5. generace",
  "6. generace",
  "7. generace",
  "8. generace",
] as const;

export function buildChildrenMap(persons: GedcomPersonRecord[]) {
  const childrenOf = new Map<string, string[]>();

  const addChild = (parentId: string, childId: string) => {
    const children = childrenOf.get(parentId) ?? [];
    if (!children.includes(childId)) {
      children.push(childId);
    }
    childrenOf.set(parentId, children);
  };

  for (const person of persons) {
    if (person.fatherId) {
      addChild(person.fatherId, person.id);
    }
    if (person.motherId) {
      addChild(person.motherId, person.id);
    }
  }

  return childrenOf;
}

function sortChildren(
  childIds: string[],
  personById: Map<string, GedcomPersonRecord>,
): string[] {
  return [...childIds].sort((leftId, rightId) => {
    const leftBirth = personById.get(leftId)?.birthDate ?? "";
    const rightBirth = personById.get(rightId)?.birthDate ?? "";

    if (leftBirth && rightBirth) {
      return leftBirth.localeCompare(rightBirth);
    }

    return leftId.localeCompare(rightId);
  });
}

function collectDescendantIds(
  rootId: string,
  childrenOf: Map<string, string[]>,
  personById: Map<string, GedcomPersonRecord>,
  maxDepth = 8,
): string[][] {
  const levels: string[][] = [[rootId]];

  for (let depth = 1; depth < maxDepth; depth += 1) {
    const previousLevel = levels[depth - 1] ?? [];
    const nextLevel: string[] = [];
    const seen = new Set<string>();

    for (const personId of previousLevel) {
      const children = sortChildren(childrenOf.get(personId) ?? [], personById);

      for (const childId of children) {
        if (!seen.has(childId)) {
          seen.add(childId);
          nextLevel.push(childId);
        }
      }
    }

    if (nextLevel.length === 0) {
      break;
    }

    levels.push(nextLevel);
  }

  return levels;
}

export function buildDescendantGenerationsFromPersons(
  persons: GedcomPersonRecord[],
  rootId: string,
): EditorGeneration[] {
  const personById = new Map(persons.map((person) => [person.id, person]));
  const childrenOf = buildChildrenMap(persons);

  if (!rootId || !personById.has(rootId)) {
    return [];
  }

  const levels = collectDescendantIds(rootId, childrenOf, personById);

  return levels.map((level, index) => ({
    level: index + 1,
    label: DESCENDANT_LABELS[index] ?? `${index + 1}. generace`,
    slots: level.map((personId) => personById.get(personId) ?? null),
    branch: index === 0 ? ("root" as const) : ("descendants" as const),
    depth: index,
  }));
}
