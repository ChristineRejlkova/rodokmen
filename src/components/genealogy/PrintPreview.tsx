"use client";

import { AdaptiveArtTree } from "@/components/genealogy/AdaptiveArtTree";
import { RodokmenSvgPreviewView } from "@/components/genealogy/RodokmenSvgPreview";
import { useRodokmenFilledImage } from "@/lib/genealogy/family-tree/use-rodokmen-filled-image";
import type { DateFormatMode } from "@/lib/genealogy/format-date";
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
  const useRodokmenSvg = template === "roots";
  const filled = useRodokmenFilledImage(
    persons,
    rootId,
    dateFormat,
    useRodokmenSvg,
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[#E8E4DE]">
      <div
        className={[
          "print-page relative w-full min-h-0 flex-1 overflow-hidden",
          useRodokmenSvg
            ? ""
            : "mx-auto my-4 max-w-6xl aspect-[420/297] self-center rounded-xl bg-[#FBF9F5] shadow-sm ring-1 ring-[#E8E2D8] sm:my-8",
        ].join(" ")}
      >
        {useRodokmenSvg ? (
          <RodokmenSvgPreviewView
            svgMarkup={filled.svgMarkup}
            isLoading={filled.isLoading}
            error={filled.error}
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
