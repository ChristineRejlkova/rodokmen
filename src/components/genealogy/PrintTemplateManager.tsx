"use client";

import { Printer } from "lucide-react";
import { useCallback } from "react";

import { PrintPreview } from "@/components/genealogy/PrintPreview";
import type { GedcomPersonRecord } from "@/types/gedcom-frontend";

type PrintTemplateManagerProps = {
  persons: GedcomPersonRecord[];
  rootId: string;
};

export function PrintTemplateManager({ persons, rootId }: PrintTemplateManagerProps) {
  const handlePrint = useCallback(() => {
    document.body.dataset.printFormat = "a3-portrait";
    window.print();
    window.setTimeout(() => {
      delete document.body.dataset.printFormat;
    }, 500);
  }, []);

  return (
    <div className="flex h-full min-h-0 flex-col bg-slate-100">
      <div className="no-print shrink-0 border-b border-slate-200 bg-white px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Tiskový náhled</h2>
            <p className="text-sm text-slate-500">
              Širokoúhlý strom s pergamenovými štítky, automatickým rozložením generací a jemnými spojovacími křivkami.
            </p>
          </div>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-slate-800"
          >
            <Printer className="h-4 w-4" />
            Tisk A3
          </button>
        </div>
      </div>

      <PrintPreview persons={persons} rootId={rootId} />
    </div>
  );
}
