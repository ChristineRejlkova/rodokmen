"use client";

import { useState } from "react";

import { AdaptiveArtTree } from "@/components/genealogy/AdaptiveArtTree";
import type { TreeTemplateId } from "@/lib/genealogy/tree-templates";
import { DEFAULT_TREE_TEMPLATE } from "@/lib/genealogy/tree-templates";
import type { GedcomPersonRecord } from "@/types/gedcom-frontend";

type PrintPreviewProps = {
  persons: GedcomPersonRecord[];
  rootId: string;
};

export function PrintPreview({ persons, rootId }: PrintPreviewProps) {
  const [template, setTemplate] = useState<TreeTemplateId>(DEFAULT_TREE_TEMPLATE);

  return (
    <div className="flex flex-1 flex-col items-center overflow-auto bg-[#F5F3EF] p-4 sm:p-8">
      <div className="no-print mb-4 flex gap-2">
        {(["roots", "crown"] as const).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTemplate(item)}
            className={[
              "rounded-full px-4 py-2 text-sm font-medium transition",
              template === item
                ? "bg-[#2C2C2C] text-white"
                : "bg-white text-[#5C5C5C] ring-1 ring-[#E8E2D8] hover:bg-[#FBF9F5]",
            ].join(" ")}
          >
            {item === "roots" ? "Do kořenů" : "Do koruny"}
          </button>
        ))}
      </div>

      <div className="print-page w-full max-w-6xl overflow-visible rounded-xl bg-[#FBF9F5] shadow-sm ring-1 ring-[#E8E2D8]">
        <AdaptiveArtTree
          persons={persons}
          rootId={rootId}
          template={template}
          className="h-auto w-full"
        />
      </div>
    </div>
  );
}
