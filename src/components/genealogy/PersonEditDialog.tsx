"use client";

import { UserPlus, X } from "lucide-react";
import { useEffect, useState } from "react";

import type { RelativeKind } from "@/lib/genealogy/person-mutations";
import { displayPersonName } from "@/lib/genealogy/person-utils";
import type { GedcomGender, GedcomPersonRecord } from "@/types/gedcom-frontend";

type PersonEditDialogProps = {
  person: GedcomPersonRecord;
  isOpen: boolean;
  isNew?: boolean;
  onClose: () => void;
  onSave: (person: GedcomPersonRecord) => void;
  onAddRelative: (kind: RelativeKind, draft: GedcomPersonRecord) => void;
};

const inputClassName =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200";

export function PersonEditDialog({
  person,
  isOpen,
  isNew = false,
  onClose,
  onSave,
  onAddRelative,
}: PersonEditDialogProps) {
  const [draft, setDraft] = useState<GedcomPersonRecord>(person);

  useEffect(() => {
    setDraft(person);
  }, [person]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const updateField = <K extends keyof GedcomPersonRecord>(
    key: K,
    value: GedcomPersonRecord[K],
  ) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    onSave(draft);
  };

  return (
    <div className="fixed inset-0 z-50 flex sm:items-center sm:justify-center sm:p-4">
      <button
        type="button"
        aria-label="Zavřít dialog"
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="person-edit-title"
        className="relative z-10 flex h-full w-full flex-col bg-white sm:h-auto sm:max-h-[min(90dvh,48rem)] sm:max-w-lg sm:rounded-xl sm:border sm:border-slate-200 sm:shadow-2xl"
      >
        <div className="flex shrink-0 items-start justify-between border-b border-slate-200 px-4 py-4 sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-400">
              {isNew ? "Nová osoba" : "Editace osoby"}
            </p>
            <h2
              id="person-edit-title"
              className="mt-1 text-lg font-semibold text-slate-900"
            >
              {isNew ? "Zadejte údaje" : displayPersonName(person)}
            </h2>
          </div>

          <button
            type="button"
            aria-label="Zavřít"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">Jméno</span>
              <input
                type="text"
                value={draft.firstName}
                onChange={(event) => updateField("firstName", event.target.value)}
                className={inputClassName}
                autoFocus
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">Příjmení</span>
              <input
                type="text"
                value={draft.lastName}
                onChange={(event) => updateField("lastName", event.target.value)}
                className={inputClassName}
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-slate-700">Pohlaví</span>
            <select
              value={draft.gender}
              onChange={(event) =>
                updateField("gender", event.target.value as GedcomGender)
              }
              className={inputClassName}
            >
              <option value="M">Muž</option>
              <option value="F">Žena</option>
            </select>
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">
                Datum narození
              </span>
              <input
                type="text"
                value={draft.birthDate ?? ""}
                onChange={(event) =>
                  updateField("birthDate", event.target.value || null)
                }
                placeholder="např. 15. 1. 1945"
                className={inputClassName}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">
                Místo narození
              </span>
              <input
                type="text"
                value={draft.birthPlace ?? ""}
                onChange={(event) =>
                  updateField("birthPlace", event.target.value || null)
                }
                placeholder="např. Praha"
                className={inputClassName}
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">
                Datum úmrtí
              </span>
              <input
                type="text"
                value={draft.deathDate ?? ""}
                onChange={(event) =>
                  updateField("deathDate", event.target.value || null)
                }
                placeholder="např. 3. 6. 2010"
                className={inputClassName}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">
                Místo úmrtí
              </span>
              <input
                type="text"
                value={draft.deathPlace ?? ""}
                onChange={(event) =>
                  updateField("deathPlace", event.target.value || null)
                }
                placeholder="např. Brno"
                className={inputClassName}
              />
            </label>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <p className="mb-3 flex items-center gap-2 text-sm font-medium text-slate-700">
              <UserPlus className="h-4 w-4" />
              Přidat příbuzného
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={Boolean(draft.fatherId)}
                onClick={() => onAddRelative("father", draft)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Přidat otce
              </button>
              <button
                type="button"
                disabled={Boolean(draft.motherId)}
                onClick={() => onAddRelative("mother", draft)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Přidat matku
              </button>
              <button
                type="button"
                onClick={() => onAddRelative("child", draft)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
              >
                Přidat dítě
              </button>
            </div>
          </div>
          </div>

          <div className="flex shrink-0 justify-end gap-3 border-t border-slate-200 px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
            >
              Zrušit
            </button>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 active:bg-slate-950"
            >
              Uložit
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
