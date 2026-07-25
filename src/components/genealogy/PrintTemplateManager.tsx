"use client";

import { Download } from "lucide-react";
import { useState } from "react";

import { PrintDialog } from "@/components/genealogy/PrintDialog";
import { PrintPreview } from "@/components/genealogy/PrintPreview";
import type { DateFormatMode } from "@/lib/genealogy/format-date";
import type { TreeTemplateId } from "@/lib/genealogy/tree-templates";
import type { GedcomPersonRecord } from "@/types/gedcom-frontend";

type PrintTemplateManagerProps = {
  persons: GedcomPersonRecord[];
  rootId: string;
  template: TreeTemplateId;
  dateFormat?: DateFormatMode;
};

export function PrintTemplateManager({
  persons,
  rootId,
  template,
  dateFormat = "numeric",
}: PrintTemplateManagerProps) {
  const [isPrintDialogOpen, setIsPrintDialogOpen] = useState(false);

  return (
    <>
      <div className="flex h-full min-h-0 flex-col bg-slate-100">
        <div className="no-print shrink-0 border-b border-slate-200 bg-white px-4 py-4 sm:px-6">
          <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Tiskový náhled
              </h2>
              <p className="text-sm text-slate-500">
                Náhled rodokmenu a stažení PDF na A3 nebo A2 na šířku.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsPrintDialogOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-slate-800"
            >
              <Download className="h-4 w-4" />
              Stáhnout PDF…
            </button>
          </div>
        </div>

        <PrintPreview
          persons={persons}
          rootId={rootId}
          template={template}
          dateFormat={dateFormat}
        />
      </div>

      <PrintDialog
        isOpen={isPrintDialogOpen}
        persons={persons}
        rootId={rootId}
        template={template}
        dateFormat={dateFormat}
        onClose={() => setIsPrintDialogOpen(false)}
      />
    </>
  );
}
