import type { GedcomCompactNode, GedcomCompactRoot } from "./types";

export function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export function collectPointerValues(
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

export function parseName(rawName: string | null): {
  firstName: string;
  lastName: string;
} {
  if (!rawName) {
    return { firstName: "", lastName: "" };
  }

  const match = rawName.match(/^([^/]*)\s*\/([^/]*)\//);
  if (!match) {
    return { firstName: rawName.trim(), lastName: "" };
  }

  return {
    firstName: match[1]?.trim() ?? "",
    lastName: match[2]?.trim() ?? "",
  };
}

export function parseSexTag(rawSex: string | null): "M" | "F" | null {
  switch (rawSex?.toUpperCase()) {
    case "M":
      return "M";
    case "F":
      return "F";
    default:
      return null;
  }
}

export type ParsedIndividual = {
  id: string;
  firstName: string;
  lastName: string;
  birthDate: string | null;
  birthPlace: string | null;
  deathDate: string | null;
  deathPlace: string | null;
  gender: "M" | "F" | null;
};

export type ParsedFamily = {
  id: string;
  husbandId: string | null;
  wifeId: string | null;
  childIds: string[];
};

export function mapIndividualNode(node: GedcomCompactNode): ParsedIndividual | null {
  const data = node.data;
  const id = asString(data.xref_id);

  if (!id) {
    return null;
  }

  const { firstName, lastName } = parseName(asString(data.NAME));

  return {
    id,
    firstName,
    lastName,
    birthDate: asString(data["BIRTH/DATE"]),
    birthPlace: asString(data["BIRTH/PLACE"]),
    deathDate: asString(data["DEATH/DATE"]),
    deathPlace: asString(data["DEATH/PLACE"]),
    gender: parseSexTag(asString(data.SEX)),
  };
}

export function mapFamilyNode(node: GedcomCompactNode): ParsedFamily | null {
  const data = node.data;
  const id = asString(data.xref_id);

  if (!id) {
    return null;
  }

  return {
    id,
    husbandId: asString(data["@HUSBAND"]),
    wifeId: asString(data["@WIFE"]),
    childIds: collectPointerValues(data, "@CHILD"),
  };
}

export function extractRecords(root: GedcomCompactRoot): {
  individuals: ParsedIndividual[];
  families: ParsedFamily[];
} {
  const individuals: ParsedIndividual[] = [];
  const families: ParsedFamily[] = [];

  for (const node of root.children) {
    if (node.type === "INDI") {
      const individual = mapIndividualNode(node);
      if (individual) {
        individuals.push(individual);
      }
      continue;
    }

    if (node.type === "FAM") {
      const family = mapFamilyNode(node);
      if (family) {
        families.push(family);
      }
    }
  }

  return { individuals, families };
}
