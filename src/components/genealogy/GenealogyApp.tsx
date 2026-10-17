"use client";

import { Loader2, Upload } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { CompareAncestorsToolbar } from "@/components/genealogy/CompareAncestorsToolbar";
import { DateFormatSwitcher } from "@/components/genealogy/DateFormatSwitcher";
import { PersonEditDialog } from "@/components/genealogy/PersonEditDialog";
import { PrintTemplateManager } from "@/components/genealogy/PrintTemplateManager";
import { StructuralEditor } from "@/components/genealogy/StructuralEditor";
import { TemplateSwitcher } from "@/components/genealogy/TemplateSwitcher";
import { ZoomableCanvas, type ZoomableCanvasHandle } from "@/components/genealogy/ZoomableCanvas";
import {
  buildTreeGenerations,
  collectVisiblePersonIds,
} from "@/lib/genealogy/build-tree-generations";
import type { DateFormatMode } from "@/lib/genealogy/format-date";
import { importGedcomFile } from "@/lib/genealogy/import-gedcom";
import { computeSvgTreeLayout, findNearestCommonAncestors } from "@/lib/genealogy/svg-tree";
import {
  mockPersons,
  mockRootPersonId,
} from "@/lib/genealogy/mock-persons";
import {
  addRelativeToPerson,
  type RelativeKind,
  upsertPerson,
} from "@/lib/genealogy/person-mutations";
import { resolveEmptySlotRelative } from "@/lib/genealogy/resolve-empty-slot";
import {
  DEFAULT_TREE_TEMPLATE,
  type TreeTemplateId,
} from "@/lib/genealogy/tree-templates";
import type { AppView } from "@/types/rodokmen";
import type { GedcomPersonRecord } from "@/types/gedcom-frontend";

const tabs: Array<{ id: AppView; label: string }> = [
  { id: "editor", label: "Strukturální Editor" },
  { id: "preview", label: "Tiskový Náhled" },
];

type DialogState = {
  person: GedcomPersonRecord;
  isNew: boolean;
};

export function GenealogyApp() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<ZoomableCanvasHandle>(null);
  const [view, setView] = useState<AppView>("editor");
  const [persons, setPersons] = useState<GedcomPersonRecord[]>(mockPersons);
  const [rootId, setRootId] = useState(mockRootPersonId);
  const [highlightedPersonId, setHighlightedPersonId] = useState<string | null>(
    mockRootPersonId,
  );
  const [pendingFocusId, setPendingFocusId] = useState<string | null>(null);
  const [dialogState, setDialogState] = useState<DialogState | null>(null);
  const [template, setTemplate] = useState<TreeTemplateId>(DEFAULT_TREE_TEMPLATE);
  const [dateFormat, setDateFormat] = useState<DateFormatMode>("numeric");
  const [compareMode, setCompareMode] = useState(false);
  const [comparePersonAId, setComparePersonAId] = useState<string | null>(null);
  const [comparePersonBId, setComparePersonBId] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  const generations = useMemo(
    () => buildTreeGenerations(persons, rootId, template),
    [persons, rootId, template],
  );

  const visiblePersonIds = useMemo(
    () => collectVisiblePersonIds(generations),
    [generations],
  );

  const compareAncestorCount = useMemo(() => {
    if (!comparePersonAId || !comparePersonBId) {
      return 0;
    }

    return findNearestCommonAncestors(
      comparePersonAId,
      comparePersonBId,
      persons,
    ).length;
  }, [comparePersonAId, comparePersonBId, persons]);

  const clearCompareSelection = useCallback(() => {
    setCompareMode(false);
    setComparePersonAId(null);
    setComparePersonBId(null);
  }, []);

  const handleSelectForCompare = useCallback((person: GedcomPersonRecord) => {
    setComparePersonAId((currentA) => {
      if (!currentA) {
        setComparePersonBId(null);
        return person.id;
      }

      if (currentA === person.id) {
        setComparePersonBId(null);
        return null;
      }

      setComparePersonBId((currentB) => {
        if (currentB === person.id) {
          return null;
        }

        return person.id;
      });

      return currentA;
    });
  }, []);

  const handleSetRootPerson = useCallback((personId: string) => {
    setRootId(personId);
    setHighlightedPersonId(personId);
    setPendingFocusId(personId);
    clearCompareSelection();
  }, [clearCompareSelection]);

  useEffect(() => {
    if (!pendingFocusId) {
      return;
    }

    const timer = window.setTimeout(() => {
      canvasRef.current?.focusPerson(pendingFocusId);
      setPendingFocusId(null);
    }, 200);

    return () => window.clearTimeout(timer);
  }, [pendingFocusId, generations]);

  const treeContentSize = useMemo(() => {
    const layout = computeSvgTreeLayout(generations, template, false);
    return { width: layout.width, height: layout.height };
  }, [generations, template]);

  const openEditDialog = useCallback((person: GedcomPersonRecord) => {
    setDialogState({ person, isNew: false });
  }, []);

  const handleAddRelative = useCallback(
    (anchorPerson: GedcomPersonRecord, kind: RelativeKind) => {
      setPersons((current) => {
        if (kind === "father" && anchorPerson.fatherId) {
          const existing = current.find(
            (person) => person.id === anchorPerson.fatherId,
          );
          if (existing) {
            setDialogState({ person: existing, isNew: false });
          }
          return current;
        }

        if (kind === "mother" && anchorPerson.motherId) {
          const existing = current.find(
            (person) => person.id === anchorPerson.motherId,
          );
          if (existing) {
            setDialogState({ person: existing, isNew: false });
          }
          return current;
        }

        const { persons: nextPersons, newPerson } = addRelativeToPerson(
          current,
          anchorPerson.id,
          kind,
        );

        setDialogState({ person: newPerson, isNew: true });
        return nextPersons;
      });
    },
    [],
  );

  const handleFillEmptySlot = useCallback(
    (generationLevel: number, slotIndex: number) => {
      const target = resolveEmptySlotRelative(
        generations,
        template,
        generationLevel,
        slotIndex,
      );

      if (!target) {
        return;
      }

      const anchor = persons.find((person) => person.id === target.anchorId);
      if (!anchor) {
        return;
      }

      handleAddRelative(anchor, target.kind);
    },
    [generations, handleAddRelative, persons, template],
  );

  const handleSavePerson = useCallback(
    (updatedPerson: GedcomPersonRecord) => {
      setPersons((current) => upsertPerson(current, updatedPerson));
      setDialogState(null);
    },
    [],
  );

  const handleDialogAddRelative = useCallback(
    (kind: RelativeKind, draft: GedcomPersonRecord) => {
      setPersons((current) => {
        const withDraft = upsertPerson(current, draft);

        if (kind === "father" && draft.fatherId) {
          const existing = withDraft.find(
            (person) => person.id === draft.fatherId,
          );
          if (existing) {
            setDialogState({ person: existing, isNew: false });
            return withDraft;
          }
        }

        if (kind === "mother" && draft.motherId) {
          const existing = withDraft.find(
            (person) => person.id === draft.motherId,
          );
          if (existing) {
            setDialogState({ person: existing, isNew: false });
            return withDraft;
          }
        }

        const { persons: nextPersons, newPerson } = addRelativeToPerson(
          withDraft,
          draft.id,
          kind,
        );

        setDialogState({ person: newPerson, isNew: true });
        return nextPersons;
      });
    },
    [],
  );

  const handleImportClick = useCallback(() => {
    if (!isImporting) {
      fileInputRef.current?.click();
    }
  }, [isImporting]);

  const handleFileChange = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.item(0);
      event.target.value = "";

      if (!file) {
        return;
      }

      setIsImporting(true);
      setImportError(null);

      try {
        const imported = await importGedcomFile(file);
        // Nepředávat staré rootId (např. mock @I5@) — v GEDCOM často existuje
        // stejné ID u jiné osoby a vývod se ořízne na pár generací.
        setPersons(imported.persons);
        setRootId(imported.rootId);
        setHighlightedPersonId(imported.rootId);
        setPendingFocusId(imported.rootId);
        setDialogState(null);
        clearCompareSelection();
        setView("editor");
      } catch (error) {
        setImportError(
          error instanceof Error
            ? error.message
            : "Neočekávaná chyba při importu.",
        );
      } finally {
        setIsImporting(false);
      }
    },
    [clearCompareSelection],
  );

  const activePerson = dialogState?.person ?? null;

  return (
    <div className="flex min-h-screen flex-col overflow-hidden bg-slate-50 font-sans antialiased">
      <header className="no-print sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-3 sm:px-6">
          <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:items-center">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleImportClick}
                disabled={isImporting}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isImporting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                Importovat GEDCOM
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".ged"
                className="hidden"
                onChange={handleFileChange}
              />

              <TemplateSwitcher value={template} onChange={setTemplate} />
              <DateFormatSwitcher value={dateFormat} onChange={setDateFormat} />
            </div>

            <nav className="flex justify-center">
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1">
                {tabs.map((tab) => {
                  const isActive = view === tab.id;

                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setView(tab.id)}
                      className={[
                        "rounded-md px-4 py-2 text-sm font-medium transition",
                        isActive
                          ? "bg-white text-slate-900 shadow-sm"
                          : "text-slate-600 hover:text-slate-900",
                      ].join(" ")}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </nav>

            <p className="text-center text-xs text-slate-500 lg:text-right">
              {persons.length} osob · jemný zoom kolečkem · pinch/drag
            </p>
          </div>

          {view === "editor" ? (
            <CompareAncestorsToolbar
              isActive={compareMode}
              personAId={comparePersonAId}
              personBId={comparePersonBId}
              ancestorCount={compareAncestorCount}
              onToggle={() => {
                setCompareMode((current) => {
                  if (current) {
                    setComparePersonAId(null);
                    setComparePersonBId(null);
                    return false;
                  }

                  return true;
                });
              }}
              onClear={clearCompareSelection}
            />
          ) : null}
        </div>

        {importError ? (
          <p className="border-t border-red-100 bg-red-50 px-4 py-2 text-sm text-red-700 sm:px-6">
            {importError}
          </p>
        ) : null}
      </header>

      <main className="flex-1 overflow-hidden">
        {view === "editor" ? (
          <ZoomableCanvas
            ref={canvasRef}
            persons={persons}
            rootPersonId={rootId}
            visiblePersonIds={visiblePersonIds}
            onSetRootPerson={handleSetRootPerson}
            onHighlightPerson={setHighlightedPersonId}
            contentSize={treeContentSize}
            initialFocusPersonId={rootId}
            recenterKey={`${template}:${rootId}`}
          >
            <StructuralEditor
              individuals={persons}
              generations={generations}
              template={template}
              rootPersonId={rootId}
              highlightedPersonId={highlightedPersonId}
              dateFormat={dateFormat}
              compareMode={compareMode}
              comparePersonAId={comparePersonAId}
              comparePersonBId={comparePersonBId}
              onEditPerson={openEditDialog}
              onSelectForCompare={handleSelectForCompare}
              onAddRelative={handleAddRelative}
              onFillEmptySlot={handleFillEmptySlot}
            />
          </ZoomableCanvas>
        ) : (
          <PrintTemplateManager
            persons={persons}
            rootId={rootId}
            template={template}
            dateFormat={dateFormat}
          />
        )}
      </main>

      {activePerson ? (
        <PersonEditDialog
          person={activePerson}
          isOpen
          isNew={dialogState?.isNew}
          onClose={() => setDialogState(null)}
          onSave={handleSavePerson}
          onAddRelative={handleDialogAddRelative}
        />
      ) : null}
    </div>
  );
}
