"use client";

import { Baby, Plus, UserRound } from "lucide-react";
import { useState } from "react";

import type { DateFormatMode } from "@/lib/genealogy/format-date";
import type { RelativeKind } from "@/lib/genealogy/person-mutations";
import {
  displayPersonName,
  formatLifeDates,
} from "@/lib/genealogy/person-utils";
import type { GedcomPersonRecord } from "@/types/gedcom-frontend";

type PersonCardProps = {
  person: GedcomPersonRecord | null;
  isLineageHighlighted?: boolean;
  isCompareSelected?: boolean;
  isCompareDimmed?: boolean;
  dateFormat?: DateFormatMode;
  selectionMode?: boolean;
  onEdit?: (person: GedcomPersonRecord) => void;
  onSelectForCompare?: (person: GedcomPersonRecord) => void;
  onAddRelative?: (kind: RelativeKind) => void;
};

const relativeActions: Array<{
  kind: RelativeKind;
  label: string;
  icon: typeof UserRound;
}> = [
  { kind: "father", label: "Přidat otce", icon: UserRound },
  { kind: "mother", label: "Přidat matku", icon: UserRound },
  { kind: "child", label: "Přidat dítě", icon: Baby },
];

function RelativeMenu({
  onSelect,
}: {
  onSelect: (kind: RelativeKind) => void;
}) {
  return (
    <div className="absolute bottom-full left-1/2 z-20 mb-2 w-44 -translate-x-1/2 rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
      {relativeActions.map((action) => {
        const Icon = action.icon;

        return (
          <button
            key={action.kind}
            type="button"
            onClick={() => onSelect(action.kind)}
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-slate-50"
          >
            <Icon className="h-4 w-4 text-slate-500" />
            {action.label}
          </button>
        );
      })}
    </div>
  );
}

function EmptyCard({ onAddRelative }: { onAddRelative?: () => void }) {
  return (
    <div className="person-card relative flex w-full flex-col rounded-lg border border-dashed border-slate-300 bg-white/80 shadow-sm touch-manipulation">
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-8 text-center">
        <p className="text-sm font-medium text-slate-400">Prázdné místo</p>
      </div>
      <button
        type="button"
        aria-label="Přidat osobu"
        onClick={onAddRelative}
        className="flex h-8 w-full items-center justify-center rounded-b-lg border-t border-slate-200 bg-slate-50 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
      >
        <Plus className="h-4 w-4" strokeWidth={2} />
      </button>
    </div>
  );
}

export function PersonCard({
  person,
  isLineageHighlighted = false,
  isCompareSelected = false,
  isCompareDimmed = false,
  dateFormat = "numeric",
  selectionMode = false,
  onEdit,
  onSelectForCompare,
  onAddRelative,
}: PersonCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  if (!person) {
    return <EmptyCard onAddRelative={() => onAddRelative?.("father")} />;
  }

  return (
    <div
      className={[
        "person-card relative flex w-full flex-col rounded-lg border bg-white shadow-md transition touch-manipulation",
        isCompareSelected
          ? "border-amber-500 shadow-lg ring-2 ring-amber-400/80"
          : isLineageHighlighted
            ? "border-amber-400 shadow-lg ring-2 ring-amber-300/70"
            : "border-slate-200 hover:border-slate-300 hover:shadow-lg",
        isCompareDimmed ? "opacity-25" : "opacity-100",
      ].join(" ")}
    >
      <button
        type="button"
        onClick={() => {
          if (selectionMode) {
            onSelectForCompare?.(person);
            return;
          }

          onEdit?.(person);
        }}
        className="flex-1 px-3 py-3 text-left transition hover:bg-slate-50 active:bg-slate-100 sm:px-4 sm:py-4"
      >
        <p className="text-[15px] font-bold leading-snug text-slate-800">
          {displayPersonName(person)}
        </p>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
          {formatLifeDates(person, dateFormat)}
        </p>
      </button>

      <div className="relative">
        {menuOpen ? (
          <RelativeMenu
            onSelect={(kind) => {
              setMenuOpen(false);
              onAddRelative?.(kind);
            }}
          />
        ) : null}

        <button
          type="button"
          aria-label={`Přidat příbuzného k ${displayPersonName(person)}`}
          aria-expanded={menuOpen}
          disabled={selectionMode}
          onClick={(event) => {
            event.stopPropagation();
            setMenuOpen((open) => !open);
          }}
          className="flex h-9 w-full items-center justify-center rounded-b-lg border-t border-slate-200 bg-slate-50 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 active:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40 sm:h-8"
        >
          <Plus className="h-4 w-4" strokeWidth={2} />
        </button>
      </div>
    </div>
  );
}
