import type { GenerationLevel, GenerationsData } from "@/types/generations";
import type { FamilyData } from "@/types/rodokmen";
import type { StoredPerson, StoredRelationship } from "@/types/supabase";

const GENERATION_LEVELS: GenerationLevel[] = [1, 2, 3, 4, 5, 6, 7, 8];

export function generationsToFamilyData(data: GenerationsData): FamilyData {
  const personsByGedcomId = new Map<string, StoredPerson>();
  let personIndex = 0;

  for (const level of GENERATION_LEVELS) {
    for (const person of data.generations[level] ?? []) {
      if (!person || personsByGedcomId.has(person.gedcomId)) {
        continue;
      }

      personIndex += 1;
      personsByGedcomId.set(person.gedcomId, {
        ...person,
        id: `import-person-${personIndex}`,
      });
    }
  }

  const relationships: StoredRelationship[] = [];
  let relationshipIndex = 0;

  for (const level of GENERATION_LEVELS) {
    if (level >= 8) {
      continue;
    }

    const children = data.generations[level] ?? [];
    const parents = data.generations[(level + 1) as GenerationLevel] ?? [];

    children.forEach((child, childIndex) => {
      if (!child) {
        return;
      }

      const parentIndex = childIndex * 2;
      const father = parents[parentIndex];
      const mother = parents[parentIndex + 1];

      for (const parent of [father, mother]) {
        if (!parent) {
          continue;
        }

        relationshipIndex += 1;
        relationships.push({
          id: `import-rel-${relationshipIndex}`,
          gedcomFamilyId: null,
          type: "parent_child",
          fromGedcomId: parent.gedcomId,
          toGedcomId: child.gedcomId,
          fromPersonId:
            personsByGedcomId.get(parent.gedcomId)?.id ?? "",
          toPersonId: personsByGedcomId.get(child.gedcomId)?.id ?? "",
          startDate: null,
          startPlace: null,
        });
      }
    });
  }

  return {
    persons: [...personsByGedcomId.values()],
    relationships,
  };
}
