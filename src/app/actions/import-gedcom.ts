"use server";

import { parseGedcomFile } from "@/lib/gedcom/parse";
import type { GedcomImportResult } from "@/lib/gedcom/types";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

export async function importGedcom(
  formData: FormData,
): Promise<GedcomImportResult> {
  const file = formData.get("file");

  if (!file || !(file instanceof File)) {
    return {
      success: false,
      error: "Soubor nebyl nahrán.",
    };
  }

  if (!file.name.toLowerCase().endsWith(".ged")) {
    return {
      success: false,
      error: "Povolený formát je pouze .ged.",
    };
  }

  if (file.size === 0) {
    return {
      success: false,
      error: "Soubor je prázdný.",
    };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      success: false,
      error: "Soubor překračuje maximální velikost 10 MB.",
    };
  }

  const content = await file.text();

  return parseGedcomFile(content);
}
