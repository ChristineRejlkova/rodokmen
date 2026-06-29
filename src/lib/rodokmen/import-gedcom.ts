import type { GedcomPersonsParseResult } from "@/types/gedcom-frontend";
import type { FamilyData } from "@/types/rodokmen";

import { personsToFamilyData } from "@/lib/rodokmen/persons-to-family-data";

export async function importGedcomFile(file: File): Promise<FamilyData> {
  if (!file.name.toLowerCase().endsWith(".ged")) {
    throw new Error("Povolený formát je pouze .ged.");
  }

  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch("/api/gedcom/parse", {
    method: "POST",
    body: formData,
  });

  const result = (await response.json()) as GedcomPersonsParseResult & {
    encoding?: string;
  };

  if (!response.ok || !result.success) {
    const details =
      !result.success && result.details?.length
        ? `: ${result.details.join(" ")}`
        : "";

    throw new Error(
      !result.success
        ? `${result.error}${details}`
        : "Import GEDCOM souboru selhal.",
    );
  }

  return personsToFamilyData(result.persons);
}
