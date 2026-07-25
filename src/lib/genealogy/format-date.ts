/**
 * Formátování dat narození / úmrtí pro karty a tisk.
 * Vstup typicky: "12. 5. 1948", "12.5.1948", "1948", případně už text.
 */

export type DateFormatMode = "numeric" | "czech";

const CZECH_MONTHS_GENITIVE = [
  "ledna",
  "února",
  "března",
  "dubna",
  "května",
  "června",
  "července",
  "srpna",
  "září",
  "října",
  "listopadu",
  "prosince",
] as const;

type ParsedDate = {
  day: number | null;
  month: number | null;
  year: number;
};

function parseLooseDate(dateString: string): ParsedDate | null {
  const trimmed = dateString.trim().replace(/\s+/g, " ");

  if (!trimmed) {
    return null;
  }

  const fullMatch = trimmed.match(
    /^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{3,4})$/,
  );

  if (fullMatch) {
    return {
      day: Number(fullMatch[1]),
      month: Number(fullMatch[2]),
      year: Number(fullMatch[3]),
    };
  }

  const yearOnly = trimmed.match(/^(\d{3,4})$/);

  if (yearOnly) {
    return {
      day: null,
      month: null,
      year: Number(yearOnly[1]),
    };
  }

  const monthYear = trimmed.match(/^(\d{1,2})\.\s*(\d{3,4})$/);

  if (monthYear) {
    return {
      day: null,
      month: Number(monthYear[1]),
      year: Number(monthYear[2]),
    };
  }

  return null;
}

function formatNumeric(parsed: ParsedDate): string {
  if (parsed.day != null && parsed.month != null) {
    return `${parsed.day}. ${parsed.month}. ${parsed.year}`;
  }

  if (parsed.month != null) {
    return `${parsed.month}. ${parsed.year}`;
  }

  return String(parsed.year);
}

function formatCzech(parsed: ParsedDate): string {
  if (parsed.day != null && parsed.month != null) {
    const monthName =
      CZECH_MONTHS_GENITIVE[parsed.month - 1] ?? String(parsed.month);

    return `${parsed.day}. ${monthName} ${parsed.year}`;
  }

  if (parsed.month != null) {
    const monthName =
      CZECH_MONTHS_GENITIVE[parsed.month - 1] ?? String(parsed.month);

    return `${monthName} ${parsed.year}`;
  }

  return String(parsed.year);
}

/** Globální formátovač data podle předvolby. */
export function formatDate(
  dateString: string | null | undefined,
  mode: DateFormatMode = "numeric",
): string {
  if (!dateString?.trim()) {
    return "";
  }

  const parsed = parseLooseDate(dateString);

  if (!parsed) {
    return dateString.trim().replace(/\s+/g, " ");
  }

  return mode === "czech" ? formatCzech(parsed) : formatNumeric(parsed);
}

export const DATE_FORMAT_OPTIONS: Array<{
  id: DateFormatMode;
  label: string;
  example: string;
}> = [
  { id: "numeric", label: "Číslicemi", example: "12. 5. 1948" },
  { id: "czech", label: "Česky slovně", example: "12. května 1948" },
];
