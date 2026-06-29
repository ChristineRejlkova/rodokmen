import type { SupabaseClient } from "@supabase/supabase-js";

import type { Person, Relationship } from "@/types/database";
import type {
  Database,
  GedcomImportPayload,
  StoredPerson,
  StoredRelationship,
} from "@/types/supabase";

function toPersonInsert(person: Person) {
  return {
    gedcom_id: person.gedcomId,
    first_name: person.firstName,
    last_name: person.lastName,
    maiden_name: person.maidenName,
    gender: person.gender,
    birth_date: person.birthDate,
    birth_place: person.birthPlace,
    death_date: person.deathDate,
    death_place: person.deathPlace,
    notes: person.notes,
  };
}

function toStoredPerson(row: {
  id: string;
  gedcom_id: string;
  first_name: string | null;
  last_name: string | null;
  maiden_name: string | null;
  gender: Person["gender"];
  birth_date: string | null;
  birth_place: string | null;
  death_date: string | null;
  death_place: string | null;
  notes: string | null;
}): StoredPerson {
  return {
    id: row.id,
    gedcomId: row.gedcom_id,
    firstName: row.first_name,
    lastName: row.last_name,
    maidenName: row.maiden_name,
    gender: row.gender,
    birthDate: row.birth_date,
    birthPlace: row.birth_place,
    deathDate: row.death_date,
    deathPlace: row.death_place,
    notes: row.notes,
  };
}

export async function saveGedcomToSupabase(
  supabase: SupabaseClient<Database>,
  persons: Person[],
  relationships: Relationship[],
): Promise<GedcomImportPayload> {
  const { data: insertedPersons, error: personsError } = await supabase
    .from("persons")
    .insert(persons.map(toPersonInsert))
    .select(
      "id, gedcom_id, first_name, last_name, maiden_name, gender, birth_date, birth_place, death_date, death_place, notes",
    );

  if (personsError) {
    throw new Error(personsError.message);
  }

  const personIdByGedcomId = new Map(
    insertedPersons.map((person) => [person.gedcom_id, person.id]),
  );
  const gedcomIdByPersonId = new Map(
    insertedPersons.map((person) => [person.id, person.gedcom_id]),
  );

  const relationshipRows = relationships.flatMap((relationship) => {
    const fromPersonId = personIdByGedcomId.get(relationship.fromGedcomId);
    const toPersonId = personIdByGedcomId.get(relationship.toGedcomId);

    if (!fromPersonId || !toPersonId) {
      return [];
    }

    return [
      {
        gedcom_family_id: relationship.gedcomFamilyId,
        type: relationship.type,
        from_person_id: fromPersonId,
        to_person_id: toPersonId,
        start_date: relationship.startDate,
        start_place: relationship.startPlace,
      },
    ];
  });

  let storedRelationships: StoredRelationship[] = [];

  if (relationshipRows.length > 0) {
    const { data: insertedRelationships, error: relationshipsError } =
      await supabase
        .from("relationships")
        .insert(relationshipRows)
        .select(
          "id, gedcom_family_id, type, from_person_id, to_person_id, start_date, start_place",
        );

    if (relationshipsError) {
      throw new Error(relationshipsError.message);
    }

    storedRelationships = insertedRelationships.map((relationship) => ({
      id: relationship.id,
      gedcomFamilyId: relationship.gedcom_family_id,
      type: relationship.type,
      fromGedcomId: gedcomIdByPersonId.get(relationship.from_person_id) ?? "",
      toGedcomId: gedcomIdByPersonId.get(relationship.to_person_id) ?? "",
      fromPersonId: relationship.from_person_id,
      toPersonId: relationship.to_person_id,
      startDate: relationship.start_date,
      startPlace: relationship.start_place,
    }));
  }

  return {
    persons: insertedPersons.map(toStoredPerson),
    relationships: storedRelationships,
  };
}
