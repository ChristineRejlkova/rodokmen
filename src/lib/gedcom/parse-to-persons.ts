import { compact as compactGedcom, parse as parseGedcom } from "parse-gedcom";

import type { GedcomPersonsParseResult } from "@/types/gedcom-frontend";

import { decodeGedcomContent } from "./decode-content";
import { extractRecords } from "./mapper";
import { linkFamilies } from "./link-families";
import type { GedcomCompactRoot } from "./types";
import { validateGedcomContent } from "./validate";

export function parseGedcomToPersons(
  input: string | Buffer,
): GedcomPersonsParseResult {
  const { content, encoding } = decodeGedcomContent(input);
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

  const { individuals, families } = extractRecords(compact);

  if (individuals.length === 0) {
    return {
      success: false,
      error: "Soubor neobsahuje žádné osoby (INDI záznamy).",
    };
  }

  const { persons, warnings } = linkFamilies(individuals, families);

  if (encoding === "UNKNOWN") {
    warnings.unshift(
      "Kódování nebylo rozpoznáno z HEAD/CHAR — použit automatický výběr (UTF-8 / Windows-1250).",
    );
  }

  return {
    success: true,
    persons,
    warnings,
  };
}
