import { compact as compactGedcom, parse as parseGedcom } from "parse-gedcom";

import type { Gender, Person, Relationship } from "@/types/database";

import type {
  GedcomCompactNode,
  GedcomCompactRoot,
  GedcomImportResult,
} from "./types";
import { validateGedcomContent } from "./validate";

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function collectPointerValues(
  data: Record<string, string | string[] | undefined>,
  key: string,
): string[] {
  const values: string[] = [];
  const primary = asString(data[key]);

  if (primary) {
    values.push(primary);
  }

  const additionalKey = `+${key}`;
  const additional = data[additionalKey];

  if (Array.isArray(additional)) {
    for (const item of additional) {
      const parsed = asString(item);
      if (parsed) {
        values.push(parsed);
      }
    }
  }

  return values;
}

function parseName(rawName: string | null): {
  firstName: string | null;
  lastName: string | null;
} {
  if (!rawName) {
    return { firstName: null, lastName: null };
  }

  const match = rawName.match(/^([^/]*)\s*\/([^/]*)\//);
  if (!match) {
    return { firstName: rawName.trim() || null, lastName: null };
  }

  const firstName = match[1]?.trim() || null;
  const lastName = match[2]?.trim() || null;

  return { firstName, lastName };
}

function parseGender(rawSex: string | null): Gender {
  switch (rawSex?.toUpperCase()) {
    case "M":
      return "male";
    case "F":
      return "female";
    default:
      return "unknown";
  }
}

function mapIndividual(node: GedcomCompactNode): Person {
  const data = node.data;
  const { firstName, lastName } = parseName(asString(data.NAME));

  return {
    gedcomId: asString(data.xref_id) ?? "",
    firstName,
    lastName,
    maidenName: asString(data["_MARNM"]),
    gender: parseGender(asString(data.SEX)),
    birthDate: asString(data["BIRTH/DATE"]),
    birthPlace: asString(data["BIRTH/PLACE"]),
    deathDate: asString(data["DEATH/DATE"]),
    deathPlace: asString(data["DEATH/PLACE"]),
    notes: asString(data.NOTE),
  };
}

function mapFamily(
  node: GedcomCompactNode,
  relationships: Relationship[],
): void {
  const data = node.data;
  const familyId = asString(data.xref_id);
  const husbandId = asString(data["@HUSBAND"]);
  const wifeId = asString(data["@WIFE"]);
  const marriageDate = asString(data["MARRIAGE/DATE"]);
  const marriagePlace = asString(data["MARRIAGE/PLACE"]);
  const children = collectPointerValues(data, "@CHILD");

  if (husbandId && wifeId) {
    relationships.push({
      gedcomFamilyId: familyId,
      type: "spouse",
      fromGedcomId: husbandId,
      toGedcomId: wifeId,
      startDate: marriageDate,
      startPlace: marriagePlace,
    });
  }

  const parents = [husbandId, wifeId].filter(
    (id): id is string => Boolean(id),
  );

  for (const childId of children) {
    for (const parentId of parents) {
      relationships.push({
        gedcomFamilyId: familyId,
        type: "parent_child",
        fromGedcomId: parentId,
        toGedcomId: childId,
        startDate: null,
        startPlace: null,
      });
    }
  }
}

function dedupeRelationships(
  relationships: Relationship[],
): Relationship[] {
  const seen = new Set<string>();

  return relationships.filter((relationship) => {
    const key = [
      relationship.type,
      relationship.fromGedcomId,
      relationship.toGedcomId,
      relationship.gedcomFamilyId ?? "",
    ].join("|");

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
}

function mapCompactTree(root: GedcomCompactRoot): {
  persons: Person[];
  relationships: Relationship[];
} {
  const persons: Person[] = [];
  const relationships: Relationship[] = [];

  for (const node of root.children) {
    if (node.type === "INDI") {
      const person = mapIndividual(node);
      if (person.gedcomId) {
        persons.push(person);
      }
      continue;
    }

    if (node.type === "FAM") {
      mapFamily(node, relationships);
    }
  }

  return {
    persons,
    relationships: dedupeRelationships(relationships),
  };
}

export function parseGedcomFile(content: string): GedcomImportResult {
  const validationErrors = validateGedcomContent(content);

  if (validationErrors.length > 0) {
    return {
      success: false,
      error: "GEDCOM soubor neprošel validací.",
      details: validationErrors,
    };
  }

  let compact: GedcomCompactRoot;

  try {
    compact = compactGedcom(parseGedcom(content)) as GedcomCompactRoot;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Neznámá chyba parseru.";

    return {
      success: false,
      error: "GEDCOM soubor je poškozený nebo nelze parsovat.",
      details: [message],
    };
  }

  const individuals = compact.children.filter((node) => node.type === "INDI");

  if (individuals.length === 0) {
    return {
      success: false,
      error: "Soubor neobsahuje žádné osoby (INDI záznamy).",
    };
  }

  const { persons, relationships } = mapCompactTree(compact);

  return {
    success: true,
    persons,
    relationships,
  };
}
