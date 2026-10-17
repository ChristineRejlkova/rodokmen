import type { FamilyTreePerson } from "@/lib/genealogy/family-tree/types";
import { buildPedigreeSlots } from "@/lib/genealogy/family-tree/useTreeLayout";

/**
 * Počty slotů v šabloně public/assets/sablona_rodokmen_2.svg
 * Gen 6 v šabloně není (popisky jdou 5. → 7. → 8.).
 */
export const RODOKMEN_TEMPLATE_COUNTS = [
  1, 2, 4, 8, 16, 32, 0, 64, 128,
] as const;

export type RodokmenTemplatePerson = {
  name: string;
  birth?: string;
  death?: string;
  marriage?: string;
  gender?: "M" | "F";
  generation: number;
  slot_index: number;
};

function parentById(
  person: FamilyTreePerson | null | undefined,
  byId: Map<string, FamilyTreePerson>,
  which: "father" | "mother",
): FamilyTreePerson | null {
  if (!person) {
    return null;
  }
  const id =
    which === "father" ? person.parents?.fatherId : person.parents?.motherId;
  if (!id) {
    return null;
  }
  return byId.get(id) ?? null;
}

function toPayload(
  person: FamilyTreePerson,
  generation: number,
  slotIndex: number,
): RodokmenTemplatePerson {
  return {
    name: person.name,
    birth: person.birthDate,
    death: person.deathDate,
    marriage: person.gender === "F" ? person.marriedDate : undefined,
    gender: person.gender,
    generation,
    slot_index: slotIndex,
  };
}

/**
 * Mapuje pedigree na sloty šablony (1+2+4+8+16+32+64+128).
 * Gen 0–5 = ahnentafel.
 * Gen 7 = 64: otec (0–31) + matka (32–63) každého z gen 5.
 * Gen 8 = 128: rodiče mužů z gen 7 (0–63) + rodiče žen z gen 7 (64–127).
 */
export function toRodokmenTemplatePeople(
  persons: FamilyTreePerson[],
  rootId: string,
): RodokmenTemplatePerson[] {
  const byId = new Map(persons.map((person) => [person.id, person]));
  const pedigree = buildPedigreeSlots(persons, rootId, 10);
  const byKey = new Map(
    pedigree.map((slot) => [`${slot.generation}:${slot.slotIndex}`, slot.person]),
  );

  const out: RodokmenTemplatePerson[] = [];

  for (let generation = 0; generation <= 5; generation += 1) {
    const count = RODOKMEN_TEMPLATE_COUNTS[generation] ?? 0;
    for (let slotIndex = 0; slotIndex < count; slotIndex += 1) {
      const person = byKey.get(`${generation}:${slotIndex}`) ?? null;
      if (!person) {
        continue;
      }
      out.push(toPayload(person, generation, slotIndex));
    }
  }

  const gen7Men: Array<FamilyTreePerson | null> = [];
  const gen7Women: Array<FamilyTreePerson | null> = [];

  for (let slotIndex = 0; slotIndex < 32; slotIndex += 1) {
    const gen5 = byKey.get(`5:${slotIndex}`) ?? null;
    const father = parentById(gen5, byId, "father");
    const mother = parentById(gen5, byId, "mother");
    gen7Men.push(father);
    gen7Women.push(mother);
    if (father) {
      out.push(toPayload(father, 7, slotIndex));
    }
    if (mother) {
      out.push(toPayload(mother, 7, slotIndex + 32));
    }
  }

  // Gen 8 = 4 řádky: M/F k mužům z gen 7, pak M/F k ženám z gen 7
  for (let slotIndex = 0; slotIndex < 32; slotIndex += 1) {
    const man = gen7Men[slotIndex] ?? null;
    const woman = gen7Women[slotIndex] ?? null;
    const manFather = parentById(man, byId, "father");
    const manMother = parentById(man, byId, "mother");
    const womanFather = parentById(woman, byId, "father");
    const womanMother = parentById(woman, byId, "mother");
    if (manFather) {
      out.push(toPayload(manFather, 8, slotIndex));
    }
    if (manMother) {
      out.push(toPayload(manMother, 8, slotIndex + 32));
    }
    if (womanFather) {
      out.push(toPayload(womanFather, 8, slotIndex + 64));
    }
    if (womanMother) {
      out.push(toPayload(womanMother, 8, slotIndex + 96));
    }
  }

  return out;
}
