import type { Person, Relationship } from "@/types/database";
import type { FamilyData } from "@/types/rodokmen";
import type { StoredPerson, StoredRelationship } from "@/types/supabase";

const samplePersons: Person[] = [
  {
    gedcomId: "@I1@",
    firstName: "Jan",
    lastName: "Novák",
    maidenName: null,
    gender: "male",
    birthDate: "15. 1. 1945",
    birthPlace: "Praha",
    deathDate: "3. 6. 2010",
    deathPlace: "Brno",
    notes: null,
  },
  {
    gedcomId: "@I2@",
    firstName: "Marie",
    lastName: "Nováková",
    maidenName: "Svobodová",
    gender: "female",
    birthDate: "22. 4. 1948",
    birthPlace: "Olomouc",
    deathDate: null,
    deathPlace: null,
    notes: null,
  },
  {
    gedcomId: "@I3@",
    firstName: "Petr",
    lastName: "Novák",
    maidenName: null,
    gender: "male",
    birthDate: "8. 9. 1972",
    birthPlace: "Brno",
    deathDate: null,
    deathPlace: null,
    notes: null,
  },
  {
    gedcomId: "@I4@",
    firstName: "Eva",
    lastName: "Nováková",
    maidenName: "Malá",
    gender: "female",
    birthDate: "12. 2. 1975",
    birthPlace: "Brno",
    deathDate: null,
    deathPlace: null,
    notes: null,
  },
  {
    gedcomId: "@I5@",
    firstName: "Tomáš",
    lastName: "Novák",
    maidenName: null,
    gender: "male",
    birthDate: "30. 11. 2001",
    birthPlace: "Praha",
    deathDate: null,
    deathPlace: null,
    notes: null,
  },
  {
    gedcomId: "@I6@",
    firstName: "Lucie",
    lastName: "Nováková",
    maidenName: null,
    gender: "female",
    birthDate: "18. 7. 2004",
    birthPlace: "Praha",
    deathDate: null,
    deathPlace: null,
    notes: null,
  },
];

const sampleRelationships: Relationship[] = [
  {
    gedcomFamilyId: "@F1@",
    type: "spouse",
    fromGedcomId: "@I1@",
    toGedcomId: "@I2@",
    startDate: "1969",
    startPlace: "Brno",
  },
  {
    gedcomFamilyId: "@F1@",
    type: "parent_child",
    fromGedcomId: "@I1@",
    toGedcomId: "@I3@",
    startDate: null,
    startPlace: null,
  },
  {
    gedcomFamilyId: "@F1@",
    type: "parent_child",
    fromGedcomId: "@I2@",
    toGedcomId: "@I3@",
    startDate: null,
    startPlace: null,
  },
  {
    gedcomFamilyId: "@F1@",
    type: "parent_child",
    fromGedcomId: "@I1@",
    toGedcomId: "@I4@",
    startDate: null,
    startPlace: null,
  },
  {
    gedcomFamilyId: "@F1@",
    type: "parent_child",
    fromGedcomId: "@I2@",
    toGedcomId: "@I4@",
    startDate: null,
    startPlace: null,
  },
  {
    gedcomFamilyId: "@F2@",
    type: "spouse",
    fromGedcomId: "@I3@",
    toGedcomId: "@I4@",
    startDate: "1998",
    startPlace: "Praha",
  },
  {
    gedcomFamilyId: "@F2@",
    type: "parent_child",
    fromGedcomId: "@I3@",
    toGedcomId: "@I5@",
    startDate: null,
    startPlace: null,
  },
  {
    gedcomFamilyId: "@F2@",
    type: "parent_child",
    fromGedcomId: "@I4@",
    toGedcomId: "@I5@",
    startDate: null,
    startPlace: null,
  },
  {
    gedcomFamilyId: "@F2@",
    type: "parent_child",
    fromGedcomId: "@I3@",
    toGedcomId: "@I6@",
    startDate: null,
    startPlace: null,
  },
  {
    gedcomFamilyId: "@F2@",
    type: "parent_child",
    fromGedcomId: "@I4@",
    toGedcomId: "@I6@",
    startDate: null,
    startPlace: null,
  },
];

function withMockIds(
  persons: Person[],
  relationships: Relationship[],
): FamilyData {
  const personsWithIds: StoredPerson[] = persons.map((person, index) => ({
    ...person,
    id: `mock-person-${index + 1}`,
  }));

  const gedcomToId = new Map(
    personsWithIds.map((person) => [person.gedcomId, person.id]),
  );

  const relationshipsWithIds: StoredRelationship[] = relationships.map(
    (relationship, index) => ({
      ...relationship,
      id: `mock-relationship-${index + 1}`,
      fromPersonId: gedcomToId.get(relationship.fromGedcomId) ?? "",
      toPersonId: gedcomToId.get(relationship.toGedcomId) ?? "",
    }),
  );

  return {
    persons: personsWithIds,
    relationships: relationshipsWithIds,
  };
}

export const mockFamilyData: FamilyData = withMockIds(
  samplePersons,
  sampleRelationships,
);

export const mockRootGedcomId = "@I5@";
