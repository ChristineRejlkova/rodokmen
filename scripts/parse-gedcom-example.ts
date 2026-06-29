#!/usr/bin/env node
/**
 * Příklad spuštění:
 *   npx tsx scripts/parse-gedcom-example.ts cesta/k/souboru.ged
 */

import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { decodeGedcomContent } from "../src/lib/gedcom/decode-content";
import { parseGedcomToPersons } from "../src/lib/gedcom/parse-to-persons";

const filePath = resolve(process.argv[2] ?? "test/fixtures/sample.ged");

try {
  const buffer = readFileSync(filePath);
  const { encoding } = decodeGedcomContent(buffer);
  const result = parseGedcomToPersons(buffer);

  if (!result.success) {
    console.error("Chyba:", result.error);
    if (result.details?.length) {
      console.error("Detaily:", result.details.join(" | "));
    }
    process.exit(1);
  }

  console.log(`Kódování: ${encoding}`);
  console.log(`Počet osob: ${result.persons.length}`);

  if (result.warnings.length > 0) {
    console.warn("Varování:");
    for (const warning of result.warnings) {
      console.warn(`  - ${warning}`);
    }
  }

  console.log(JSON.stringify(result.persons, null, 2));
} catch (error) {
  console.error(
    "Nepodařilo se načíst soubor:",
    error instanceof Error ? error.message : error,
  );
  process.exit(1);
}
