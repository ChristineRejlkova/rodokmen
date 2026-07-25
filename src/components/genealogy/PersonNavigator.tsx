"use client";

import { Crosshair, Search, X } from "lucide-react";
import { useMemo, useState } from "react";

import { filterPersonsForSearch } from "@/lib/genealogy/person-search";
import { displayPersonName } from "@/lib/genealogy/person-utils";
import type { GedcomPersonRecord } from "@/types/gedcom-frontend";

type PersonNavigatorProps = {
  persons: GedcomPersonRecord[];
  rootPersonId: string;
  visiblePersonIds: Set<string>;
  onSelectPerson: (personId: string) => void;
};

export function PersonNavigator({
  persons,
  rootPersonId,
  visiblePersonIds,
  onSelectPerson,
}: PersonNavigatorProps) {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  const rootPerson = persons.find((person) => person.id === rootPersonId);

  const filteredPersons = useMemo(() => {
    const limit = query.trim() ? 12 : 8;
    return filterPersonsForSearch(persons, query, limit);
  }, [persons, query]);

  const handleSelect = (personId: string) => {
    onSelectPerson(personId);
    setIsOpen(false);
    setQuery("");
  };

  return (
    <div className="person-navigator no-print pointer-events-auto absolute left-3 top-3 z-50 w-[min(100%,20rem)] sm:left-4 sm:top-4 sm:w-80">
      <div className="rounded-xl border border-slate-200 bg-white/95 shadow-lg backdrop-blur-sm">
        <div className="flex items-center gap-2 border-b border-slate-200 px-3 py-2">
          <Search className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            placeholder="Hledat osobu…"
            className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
            autoComplete="off"
            enterKeyHint="search"
          />
          {query ? (
            <button
              type="button"
              aria-label="Vymazat hledání"
              onClick={() => {
                setQuery("");
                setIsOpen(false);
              }}
              className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        {rootPerson ? (
          <button
            type="button"
            onClick={() => handleSelect(rootPerson.id)}
            className="flex w-full items-center gap-2 border-b border-slate-100 px-3 py-2.5 text-left text-sm font-medium text-slate-800 transition hover:bg-slate-50"
          >
            <Crosshair className="h-4 w-4 shrink-0 text-slate-500" />
            Vycenterovat na {displayPersonName(rootPerson)}
          </button>
        ) : null}

        {isOpen && filteredPersons.length > 0 ? (
          <ul className="max-h-56 overflow-y-auto overscroll-contain py-1 sm:max-h-64">
            {filteredPersons.map((person) => {
              const isVisible = visiblePersonIds.has(person.id);
              const isRoot = person.id === rootPersonId;

              return (
                <li key={person.id}>
                  <button
                    type="button"
                    onClick={() => handleSelect(person.id)}
                    className="flex w-full flex-col px-3 py-2 text-left transition hover:bg-slate-50"
                  >
                    <span className="flex items-center gap-2 text-sm font-medium text-slate-800">
                      {displayPersonName(person)}
                      {isRoot ? (
                        <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-sky-700">
                          JÁ
                        </span>
                      ) : null}
                    </span>
                    <span className="text-xs text-slate-500">
                      {person.birthDate ? `* ${person.birthDate}` : "Bez data narození"}
                      {!isVisible ? " · nastaví se jako hlavní" : ""}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}

        {isOpen && query && filteredPersons.length === 0 ? (
          <p className="px-3 py-3 text-sm text-slate-500">Žádná shoda.</p>
        ) : null}
      </div>
    </div>
  );
}
