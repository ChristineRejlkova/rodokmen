import type { EditorGeneration } from "@/types/rodokmen";
import type { GedcomPersonRecord } from "@/types/gedcom-frontend";

import { buildDescendantGenerationsFromPersons } from "./build-descendant-generations";
import { buildGenerationsFromPersons } from "./build-generations";
import type { TreeTemplateId } from "./tree-templates";

/**
 * Sestaví generace podle režimu:
 * - roots: pouze předci (dolů do kořenů)
 * - crown: pouze potomci (nahoru do koruny)
 * - hourglass: JÁ uprostřed + předci dolů + potomci nahoru
 */
export function buildTreeGenerations(
  persons: GedcomPersonRecord[],
  rootId: string,
  template: TreeTemplateId,
): EditorGeneration[] {
  if (template === "crown") {
    return buildDescendantGenerationsFromPersons(persons, rootId);
  }

  if (template === "hourglass") {
    return buildHourglassGenerations(persons, rootId);
  }

  return buildGenerationsFromPersons(persons, rootId);
}

function buildHourglassGenerations(
  persons: GedcomPersonRecord[],
  rootId: string,
): EditorGeneration[] {
  const ancestors = buildGenerationsFromPersons(persons, rootId);
  const descendants = buildDescendantGenerationsFromPersons(persons, rootId);

  if (ancestors.length === 0) {
    return descendants;
  }

  const rootGeneration = ancestors[0]!;
  const ancestorRows = ancestors.slice(1);
  const descendantRows = descendants.slice(1);

  const merged: EditorGeneration[] = [
    {
      ...rootGeneration,
      branch: "root",
      depth: 0,
      level: 1,
    },
  ];

  let level = 2;

  for (const row of ancestorRows) {
    merged.push({
      ...row,
      branch: "ancestors",
      level: level++,
    });
  }

  for (const row of descendantRows) {
    merged.push({
      ...row,
      branch: "descendants",
      level: level++,
    });
  }

  return merged;
}

export function collectVisiblePersonIds(generations: EditorGeneration[]): Set<string> {
  const ids = new Set<string>();

  for (const generation of generations) {
    for (const person of generation.slots) {
      if (person) {
        ids.add(person.id);
      }
    }
  }

  return ids;
}
