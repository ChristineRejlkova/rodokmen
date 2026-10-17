import type { GedcomGender, GedcomPersonRecord } from "@/types/gedcom-frontend";

export const mockRootPersonId = "@I5@";

/** Počet úrovní vývodu včetně kořene (0…9 = šablona až 9. generace předků). */
const GENERATION_COUNT = 10;

const MALE_FIRST_NAMES = [
  "Tomáš",
  "Petr",
  "Jan",
  "Josef",
  "Pavel",
  "Martin",
  "František",
  "Václav",
  "Milan",
  "Karel",
  "Luděk",
  "Roman",
  "Michal",
  "David",
  "Jiří",
  "Stanislav",
];

const FEMALE_FIRST_NAMES = [
  "Marie",
  "Eva",
  "Anna",
  "Jana",
  "Hana",
  "Lenka",
  "Věra",
  "Alena",
  "Kateřina",
  "Lucie",
  "Markéta",
  "Zdeňka",
  "Božena",
  "Jaroslava",
  "Ivana",
  "Dagmar",
];

const MALE_SURNAMES = [
  "Novák",
  "Svoboda",
  "Dvořák",
  "Černý",
  "Procházka",
  "Kučera",
  "Veselý",
  "Horák",
  "Němec",
  "Pokorný",
  "Pospíšil",
  "Král",
  "Růžička",
  "Beneš",
  "Fiala",
  "Urban",
];

const FEMALE_SURNAMES = [
  "Nováková",
  "Svobodová",
  "Dvořáková",
  "Černá",
  "Procházková",
  "Kučerová",
  "Veselá",
  "Horáková",
  "Němcová",
  "Pokorná",
  "Pospíšilová",
  "Králová",
  "Růžičková",
  "Benešová",
  "Fialová",
  "Urbanová",
];

const BIRTH_PLACES = [
  "Praha",
  "Brno",
  "Olomouc",
  "Ostrava",
  "Plzeň",
  "České Budějovice",
  "Hradec Králové",
  "Liberec",
  "Pardubice",
  "Zlín",
  "Jihlava",
  "Kroměříž",
  "Třebíč",
  "Prostějov",
  "Opava",
  "Kladno",
];

function toGedcomId(index: number): string {
  return `@I${index}@`;
}

/** Index osoby ve vývodu: kořen @I5@, rodiče @I3@/@I4@, prarodiče @I1@–@I7@, dál 8…255. */
function pedigreePersonIndex(level: number, slot: number): number {
  if (level === 0) {
    return 5;
  }

  if (level === 1) {
    return slot === 0 ? 3 : 4;
  }

  if (level === 2) {
    return [1, 2, 6, 7][slot]!;
  }

  return (1 << level) + slot;
}

function pickName(
  gender: GedcomGender,
  seed: number,
): { firstName: string; lastName: string } {
  if (gender === "M") {
    return {
      firstName: MALE_FIRST_NAMES[seed % MALE_FIRST_NAMES.length]!,
      lastName: MALE_SURNAMES[seed % MALE_SURNAMES.length]!,
    };
  }

  return {
    firstName: FEMALE_FIRST_NAMES[seed % FEMALE_FIRST_NAMES.length]!,
    lastName: FEMALE_SURNAMES[seed % FEMALE_SURNAMES.length]!,
  };
}

function formatBirthDate(year: number, seed: number): string {
  const day = (seed % 27) + 1;
  const month = (seed % 12) + 1;
  return `${day}. ${month}. ${year}`;
}

function createAncestorPerson(
  id: string,
  gender: GedcomGender,
  generationIndex: number,
  slotIndex: number,
): GedcomPersonRecord {
  const seed = generationIndex * 100 + slotIndex;
  const { firstName, lastName } = pickName(gender, seed);
  const birthYear = 2001 - generationIndex * 28 - (slotIndex % 5);
  // Muži i ženy: vždy narození + úmrtí (i u žijících odhadneme „budoucí“ jen u kořene ne)
  const deathYear = birthYear + 58 + (seed % 22);
  const marriageYear = birthYear + 20 + (seed % 8);

  return {
    id,
    firstName,
    lastName,
    birthDate: formatBirthDate(birthYear, seed),
    birthPlace: BIRTH_PLACES[seed % BIRTH_PLACES.length]!,
    deathDate:
      generationIndex === 0
        ? null
        : formatBirthDate(deathYear, seed + 3),
    deathPlace:
      generationIndex === 0
        ? null
        : BIRTH_PLACES[(seed + 1) % BIRTH_PLACES.length]!,
    // Ženy: vždy datum sňatku
    marriageDate:
      gender === "F"
        ? formatBirthDate(marriageYear, seed + 7)
        : null,
    gender,
    fatherId: null,
    motherId: null,
    spouses: [],
  };
}

function applyKnownPersonDetails(
  person: GedcomPersonRecord,
  generationIndex: number,
  slotIndex: number,
  childId: string,
): void {
  if (generationIndex === 0) {
    person.firstName = "Tomáš";
    person.lastName = "Novák";
    person.birthDate = "30. 11. 2001";
    person.birthPlace = "Praha";
    person.deathDate = null;
    person.marriageDate = null;
    return;
  }

  if (generationIndex === 1) {
    if (slotIndex === 0) {
      person.firstName = "Petr";
      person.lastName = "Novák";
      person.birthDate = "8. 9. 1972";
      person.birthPlace = "Brno";
      person.deathDate = "14. 3. 2045";
      person.marriageDate = null;
      return;
    }

    person.firstName = "Eva";
    person.lastName = "Nováková";
    person.birthDate = "12. 2. 1975";
    person.birthPlace = "Brno";
    person.deathDate = "2. 11. 2048";
    person.marriageDate = "18. 6. 1998";
    return;
  }

  if (generationIndex === 2 && childId === toGedcomId(3)) {
    if (slotIndex === 0) {
      person.firstName = "Jan";
      person.lastName = "Novák";
      person.birthDate = "15. 1. 1945";
      person.birthPlace = "Praha";
      person.deathDate = "3. 6. 2010";
      person.deathPlace = "Brno";
      person.marriageDate = null;
      return;
    }

    if (slotIndex === 1) {
      person.firstName = "Marie";
      person.lastName = "Nováková";
      person.birthDate = "22. 4. 1948";
      person.birthPlace = "Olomouc";
      person.deathDate = "9. 9. 2018";
      person.marriageDate = "12. 5. 1969";
    }
  }
}

/** Kompletní vývod 9 úrovní (kořen + 8 gen. předků: 1+2+…+256 = 511 osob). */
function buildEightGenerationPedigree(): GedcomPersonRecord[] {
  const personById = new Map<string, GedcomPersonRecord>();
  const levels: string[][] = [[mockRootPersonId]];

  const root = createAncestorPerson(mockRootPersonId, "M", 0, 0);
  applyKnownPersonDetails(root, 0, 0, mockRootPersonId);
  personById.set(mockRootPersonId, root);

  for (let generationIndex = 1; generationIndex < GENERATION_COUNT; generationIndex += 1) {
    const previousLevel = levels[generationIndex - 1] ?? [];
    const currentLevel: string[] = [];

    for (let slotIndex = 0; slotIndex < previousLevel.length * 2; slotIndex += 1) {
      const childId = previousLevel[Math.floor(slotIndex / 2)]!;
      const child = personById.get(childId);

      if (!child) {
        continue;
      }

      const isFather = slotIndex % 2 === 0;
      const parentIndex = pedigreePersonIndex(generationIndex, slotIndex);
      const parentId = toGedcomId(parentIndex);
      const parent =
        personById.get(parentId) ??
        createAncestorPerson(
          parentId,
          isFather ? "M" : "F",
          generationIndex,
          slotIndex,
        );

      applyKnownPersonDetails(parent, generationIndex, slotIndex, childId);
      personById.set(parentId, parent);
      currentLevel.push(parentId);

      if (isFather) {
        child.fatherId = parentId;
      } else {
        child.motherId = parentId;
      }
    }

    levels.push(currentLevel);
  }

  return Array.from(personById.values()).sort((left, right) => {
    const leftIndex = Number(left.id.replace(/\D/g, ""));
    const rightIndex = Number(right.id.replace(/\D/g, ""));
    return leftIndex - rightIndex;
  });
}

function withDemoDescendants(
  pedigree: GedcomPersonRecord[],
): GedcomPersonRecord[] {
  const persons = [...pedigree];
  const root = persons.find((person) => person.id === mockRootPersonId);

  if (!root) {
    return persons;
  }

  const childA: GedcomPersonRecord = {
    id: "@I300@",
    firstName: "Adam",
    lastName: "Novák",
    birthDate: "14. 3. 2024",
    birthPlace: "Praha",
    deathDate: "1. 1. 2095",
    deathPlace: "Praha",
    marriageDate: null,
    gender: "M",
    fatherId: mockRootPersonId,
    motherId: null,
    spouses: [],
  };

  const childB: GedcomPersonRecord = {
    id: "@I301@",
    firstName: "Eliška",
    lastName: "Nováková",
    birthDate: "2. 9. 2026",
    birthPlace: "Praha",
    deathDate: "15. 8. 2101",
    deathPlace: "Praha",
    marriageDate: "20. 5. 2048",
    gender: "F",
    fatherId: mockRootPersonId,
    motherId: null,
    spouses: [],
  };

  const grandchildA: GedcomPersonRecord = {
    id: "@I302@",
    firstName: "Matyáš",
    lastName: "Novák",
    birthDate: "11. 1. 2048",
    birthPlace: "Brno",
    deathDate: "3. 3. 2120",
    deathPlace: "Brno",
    marriageDate: null,
    gender: "M",
    fatherId: "@I300@",
    motherId: null,
    spouses: [],
  };

  const grandchildB: GedcomPersonRecord = {
    id: "@I303@",
    firstName: "Sofie",
    lastName: "Nováková",
    birthDate: "7. 6. 2050",
    birthPlace: "Brno",
    deathDate: "22. 12. 2125",
    deathPlace: "Brno",
    marriageDate: "14. 9. 2072",
    gender: "F",
    fatherId: "@I300@",
    motherId: null,
    spouses: [],
  };

  const greatGrandchild: GedcomPersonRecord = {
    id: "@I304@",
    firstName: "Viktor",
    lastName: "Novák",
    birthDate: "19. 4. 2072",
    birthPlace: "Olomouc",
    deathDate: "8. 7. 2148",
    deathPlace: "Olomouc",
    marriageDate: null,
    gender: "M",
    fatherId: "@I302@",
    motherId: null,
    spouses: [],
  };

  return [
    ...persons,
    childA,
    childB,
    grandchildA,
    grandchildB,
    greatGrandchild,
  ];
}

export const mockPersons: GedcomPersonRecord[] =
  withDemoDescendants(buildEightGenerationPedigree());
