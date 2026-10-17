import type { GedcomGender, GedcomPersonRecord } from "@/types/gedcom-frontend";

import type { ParsedFamily, ParsedIndividual } from "./mapper";

function addUniqueSpouse(person: GedcomPersonRecord, spouseId: string): void {
  if (!person.spouses.includes(spouseId)) {
    person.spouses.push(spouseId);
  }
}

function resolveGender(
  individual: ParsedIndividual,
  inferred: GedcomGender | null,
): GedcomGender {
  if (individual.gender === "M" || individual.gender === "F") {
    return individual.gender;
  }

  return inferred ?? "M";
}

export function linkFamilies(
  individuals: ParsedIndividual[],
  families: ParsedFamily[],
): { persons: GedcomPersonRecord[]; warnings: string[] } {
  const warnings: string[] = [];
  const persons = new Map<string, GedcomPersonRecord>();

  for (const individual of individuals) {
    persons.set(individual.id, {
      id: individual.id,
      firstName: individual.firstName,
      lastName: individual.lastName,
      birthDate: individual.birthDate,
      birthPlace: individual.birthPlace,
      deathDate: individual.deathDate,
      deathPlace: individual.deathPlace,
      marriageDate: null,
      gender: resolveGender(individual, null),
      fatherId: null,
      motherId: null,
      spouses: [],
    });
  }

  for (const family of families) {
    const { id, husbandId, wifeId, childIds } = family;

    if (!husbandId && !wifeId) {
      warnings.push(`Rodina ${id} nemá otce (HUSB) ani matku (WIFE).`);
    } else if (!husbandId) {
      warnings.push(`Rodina ${id} nemá otce (HUSB).`);
    } else if (!wifeId) {
      warnings.push(`Rodina ${id} nemá matku (WIFE).`);
    }

    if (husbandId && !persons.has(husbandId)) {
      warnings.push(`Rodina ${id}: otec ${husbandId} nebyl nalezen mezi INDI.`);
    }

    if (wifeId && !persons.has(wifeId)) {
      warnings.push(`Rodina ${id}: matka ${wifeId} nebyla nalezena mezi INDI.`);
    }

    if (husbandId && wifeId) {
      const husband = persons.get(husbandId);
      const wife = persons.get(wifeId);
      const husbandIndividual = individuals.find(
        (person) => person.id === husbandId,
      );
      const wifeIndividual = individuals.find((person) => person.id === wifeId);

      if (husband && husbandIndividual) {
        husband.gender = resolveGender(husbandIndividual, "M");
      }

      if (wife && wifeIndividual) {
        wife.gender = resolveGender(wifeIndividual, "F");
      }

      if (husband && wife) {
        addUniqueSpouse(husband, wifeId);
        addUniqueSpouse(wife, husbandId);
      }
    }

    for (const childId of childIds) {
      const child = persons.get(childId);

      if (!child) {
        warnings.push(
          `Rodina ${id}: dítě ${childId} nebylo nalezeno mezi INDI.`,
        );
        continue;
      }

      if (husbandId) {
        if (child.fatherId && child.fatherId !== husbandId) {
          warnings.push(
            `Osoba ${childId} má více různých otců (${child.fatherId}, ${husbandId}).`,
          );
        }
        child.fatherId = child.fatherId ?? husbandId;
      }

      if (wifeId) {
        if (child.motherId && child.motherId !== wifeId) {
          warnings.push(
            `Osoba ${childId} má více různých matek (${child.motherId}, ${wifeId}).`,
          );
        }
        child.motherId = child.motherId ?? wifeId;
      }
    }
  }

  for (const person of persons.values()) {
    if (!person.firstName && !person.lastName) {
      warnings.push(`Osoba ${person.id} nemá vyplněné jméno (NAME).`);
    }
  }

  return {
    persons: [...persons.values()],
    warnings,
  };
}
