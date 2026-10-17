"use client";

import { useEffect, useMemo, useState } from "react";

import type { DateFormatMode } from "@/lib/genealogy/format-date";
import type { GedcomPersonRecord } from "@/types/gedcom-frontend";

function personsCacheKey(
  persons: GedcomPersonRecord[],
  rootId: string,
  dateFormat: DateFormatMode,
): string {
  const compact = persons.map((person) => [
    person.id,
    person.firstName,
    person.lastName,
    person.birthDate,
    person.deathDate,
    person.fatherId,
    person.motherId,
    person.gender,
  ]);
  return `${rootId}|${dateFormat}|${JSON.stringify(compact)}`;
}

export function useRodokmenFilledImage(
  persons: GedcomPersonRecord[],
  rootId: string,
  dateFormat: DateFormatMode = "numeric",
  enabled = true,
): {
  /** Vyplněný SVG markup (inline — pozadí šablony se načte jako <image>). */
  svgMarkup: string | null;
  isLoading: boolean;
  error: string | null;
} {
  const cacheKey = useMemo(
    () => personsCacheKey(persons, rootId, dateFormat),
    [persons, rootId, dateFormat],
  );

  const [svgMarkup, setSvgMarkup] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(enabled);

  useEffect(() => {
    if (!enabled) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;

    async function run() {
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch("/api/rodokmen/fill", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ persons, rootId, dateFormat }),
        });

        if (!response.ok) {
          let message = "Nepodařilo se vyplnit SVG šablonu rodokmenu.";
          try {
            const payload = (await response.json()) as { error?: string };
            if (payload.error) {
              message = payload.error;
            }
          } catch {
            // ignore
          }
          throw new Error(message);
        }

        const svgText = await response.text();
        if (cancelled) {
          return;
        }
        setSvgMarkup(svgText);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Chyba náhledu.");
          setSvgMarkup(null);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void run();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKey, enabled]);

  return { svgMarkup, isLoading, error };
}
