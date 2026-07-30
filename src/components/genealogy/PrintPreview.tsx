"use client";

import { useMemo } from "react";

import { AdaptiveArtTree } from "@/components/genealogy/AdaptiveArtTree";
import { FamilyTree } from "@/components/genealogy/family-tree/FamilyTree";
import type { DateFormatMode } from "@/lib/genealogy/format-date";
import { toFamilyTreePersons } from "@/lib/genealogy/family-tree/from-gedcom";
import type { TreeTemplateId } from "@/lib/genealogy/tree-templates";
import type { GedcomPersonRecord } from "@/types/gedcom-frontend";

type PrintPreviewProps = {
  persons: GedcomPersonRecord[];
  rootId: string;
  template: TreeTemplateId;
  dateFormat?: DateFormatMode;
};

export function PrintPreview({
  persons,
  rootId,
  template,
  dateFormat = "numeric",
}: PrintPreviewProps) {
  const familyTreePersons = useMemo(
    () => toFamilyTreePersons(persons, dateFormat),
    [persons, dateFormat],
  );

  const usePedigreeTemplate = template === "roots";

  return (
    <div className="flex flex-1 flex-col items-center overflow-auto bg-[#F5F3EF] p-4 sm:p-8">
      <div
        className={[
          "print-page w-full overflow-hidden rounded-xl bg-[#FBF9F5] shadow-sm ring-1 ring-[#E8E2D8]",
          usePedigreeTemplate
            ? "max-w-5xl aspect-[3/2]"
            : "max-w-6xl aspect-[420/297]",
        ].join(" ")}
      >
        {usePedigreeTemplate ? (
          <FamilyTree
            persons={familyTreePersons}
            rootId={rootId}
            className="h-full w-full"
          />
        ) : (
          <AdaptiveArtTree
            persons={persons}
            rootId={rootId}
            template={template}
            dateFormat={dateFormat}
            fillParent
            className="h-full w-full"
          />
        )}
      </div>
    </div>
  );
}
