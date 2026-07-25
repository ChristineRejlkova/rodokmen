"use client";

import { GitCompareArrows, X } from "lucide-react";

type CompareAncestorsToolbarProps = {
  isActive: boolean;
  personAId: string | null;
  personBId: string | null;
  ancestorCount: number;
  onToggle: () => void;
  onClear: () => void;
};

export function CompareAncestorsToolbar({
  isActive,
  personAId,
  personBId,
  ancestorCount,
  onToggle,
  onClear,
}: CompareAncestorsToolbarProps) {
  const selectionLabel = !personAId
    ? "Vyberte první osobu"
    : !personBId
      ? "Vyberte druhou osobu"
      : ancestorCount > 0
        ? `Společní předci: ${ancestorCount}`
        : "Bez společného předka";

  return (
    <div className="inline-flex w-full flex-col gap-1.5 sm:w-auto">
      <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
        Společní předci
      </span>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-pressed={isActive}
          onClick={onToggle}
          className={[
            "inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition",
            isActive
              ? "border-amber-300 bg-amber-50 text-amber-950 shadow-sm"
              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
          ].join(" ")}
        >
          <GitCompareArrows className="h-4 w-4" />
          {isActive ? "Režim výběru" : "Porovnat dvě osoby"}
        </button>

        {isActive || personAId || personBId ? (
          <>
            <span className="text-xs text-slate-500">{selectionLabel}</span>
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
            >
              <X className="h-3.5 w-3.5" />
              Zrušit výběr
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}
