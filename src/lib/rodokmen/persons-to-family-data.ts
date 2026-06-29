import type { GedcomPersonRecord } from "@/types/gedcom-frontend";
import type { FamilyData } from "@/types/rodokmen";
import type { StoredPerson, StoredRelationship } from "@/types/supabase";

function toStoredGender(gender: GedcomPersonRecord["gender"]) {
  return gender === "F" ? "female" : "male";
}

export function personsToFamilyData(persons: GedcomPersonRecord[]): FamilyData {
  const storedPersons: StoredPerson[] = persons.map((person, index) => ({
    id: `import-person-${index + 1}`,
    gedcomId: person.id,
    firstName: person.firstName || null,
    lastName: person.lastName || null,
    maidenName: null,
    gender: toStoredGender(person.gender),
    birthDate: person.birthDate,
    birthPlace: person.birthPlace,
    deathDate: person.deathDate,
    deathPlace: person.deathPlace,
    notes: null,
  }));

  const gedcomToId = new Map(
    storedPersons.map((person) => [person.gedcomId, person.id]),
  );

  const relationships: StoredRelationship[] = [];
  let relationshipIndex = 0;

  for (const person of persons) {
    if (person.fatherId) {
      relationshipIndex += 1;
      relationships.push({
        id: `import-rel-${relationshipIndex}`,
        gedcomFamilyId: null,
        type: "parent_child",
        fromGedcomId: person.fatherId,
        toGedcomId: person.id,
        fromPersonId: gedcomToId.get(person.fatherId) ?? "",
        toPersonId: gedcomToId.get(person.id) ?? "",
        startDate: null,
        startPlace: null,
      });
    }

    if (person.motherId) {
      relationshipIndex += 1;
      relationships.push({
        id: `import-rel-${relationshipIndex}`,
        gedcomFamilyId: null,
        type: "parent_child",
        fromGedcomId: person.motherId,
        toGedcomId: person.id,
        fromPersonId: gedcomToId.get(person.motherId) ?? "",
        toPersonId: gedcomToId.get(person.id) ?? "",
        startDate: null,
        startPlace: null,
      });
    }

    for (const spouseId of person.spouses) {
      if (person.id.localeCompare(spouseId) > 0) {
        continue;
      }

      relationshipIndex += 1;
      relationships.push({
        id: `import-rel-${relationshipIndex}`,
        gedcomFamilyId: null,
        type: "spouse",
        fromGedcomId: person.id,
        toGedcomId: spouseId,
        fromPersonId: gedcomToId.get(person.id) ?? "",
        toPersonId: gedcomToId.get(spouseId) ?? "",
        startDate: null,
        startPlace: null,
      });
    }
  }

  return {
    persons: storedPersons,
    relationships,
  };
}
