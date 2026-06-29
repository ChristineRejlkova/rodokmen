import type { EditorGeneration } from "@/types/rodokmen";
import type { GedcomPersonRecord } from "@/types/gedcom-frontend";

import { buildGenerationsFromPersons } from "./build-generations";
import type { TreeTemplateId } from "./tree-templates";

/**
 * Obě šablony používají stejná data (vývod z předků).
 * Liší se pouze směr vykreslení: dolů (kořeny) vs. nahoru (koruna).
 */
export function buildTreeGenerations(
  persons: GedcomPersonRecord[],
  rootId: string,
  _template: TreeTemplateId,
): EditorGeneration[] {
  return buildGenerationsFromPersons(persons, rootId);
}
