import type { GedcomPersonRecord } from "@/types/gedcom-frontend";

import { createEmptyPerson } from "./person-utils";

export type RelativeKind = "father" | "mother" | "child";

function clonePersons(persons: GedcomPersonRecord[]): GedcomPersonRecord[] {
  return persons.map((person) => ({
    ...person,
    spouses: [...person.spouses],
  }));
}

export function updatePersonInList(
  persons: GedcomPersonRecord[],
  personId: string,
  updates: Partial<GedcomPersonRecord>,
): GedcomPersonRecord[] {
  return persons.map((person) =>
    person.id === personId ? { ...person, ...updates, id: person.id } : person,
  );
}

export function upsertPerson(
  persons: GedcomPersonRecord[],
  person: GedcomPersonRecord,
): GedcomPersonRecord[] {
  const exists = persons.some((item) => item.id === person.id);
  if (exists) {
    return updatePersonInList(persons, person.id, person);
  }
  return [...persons, person];
}

export function addFatherToPerson(
  persons: GedcomPersonRecord[],
  childId: string,
): { persons: GedcomPersonRecord[]; newPerson: GedcomPersonRecord } {
  const next = clonePersons(persons);
  const child = next.find((person) => person.id === childId);

  if (!child) {
    throw new Error("Osoba nebyla nalezena.");
  }

  const father = createEmptyPerson("M");
  child.fatherId = father.id;

  return {
    persons: [...next, father],
    newPerson: father,
  };
}

export function addMotherToPerson(
  persons: GedcomPersonRecord[],
  childId: string,
): { persons: GedcomPersonRecord[]; newPerson: GedcomPersonRecord } {
  const next = clonePersons(persons);
  const child = next.find((person) => person.id === childId);

  if (!child) {
    throw new Error("Osoba nebyla nalezena.");
  }

  const mother = createEmptyPerson("F");
  child.motherId = mother.id;

  return {
    persons: [...next, mother],
    newPerson: mother,
  };
}

export function addChildToPerson(
  persons: GedcomPersonRecord[],
  parentId: string,
): { persons: GedcomPersonRecord[]; newPerson: GedcomPersonRecord } {
  const next = clonePersons(persons);
  const parent = next.find((person) => person.id === parentId);

  if (!parent) {
    throw new Error("Osoba nebyla nalezena.");
  }

  const child = createEmptyPerson("M");

  if (parent.gender === "M") {
    child.fatherId = parent.id;
    const spouseId = parent.spouses[0];
    if (spouseId) {
      child.motherId = spouseId;
    }
  } else {
    child.motherId = parent.id;
    const spouseId = parent.spouses[0];
    if (spouseId) {
      child.fatherId = spouseId;
    }
  }

  return {
    persons: [...next, child],
    newPerson: child,
  };
}

export function addRelativeToPerson(
  persons: GedcomPersonRecord[],
  anchorId: string,
  kind: RelativeKind,
): { persons: GedcomPersonRecord[]; newPerson: GedcomPersonRecord } {
  switch (kind) {
    case "father":
      return addFatherToPerson(persons, anchorId);
    case "mother":
      return addMotherToPerson(persons, anchorId);
    case "child":
      return addChildToPerson(persons, anchorId);
    default:
      throw new Error("Neznámý typ příbuzného.");
  }
}
