import type { GedcomPersonRecord } from "@/types/gedcom-frontend";
import { formatDate, type DateFormatMode } from "@/lib/genealogy/format-date";
import { displayPersonName, formatLifeDates } from "@/lib/genealogy/person-utils";

export function getPersonPrintName(person: GedcomPersonRecord | null): string {
  if (!person) {
    return "Neznámá osoba";
  }

  return displayPersonName(person);
}

export function getPersonPrintDates(
  person: GedcomPersonRecord | null,
  dateFormat: DateFormatMode = "numeric",
): string {
  if (!person) {
    return "";
  }

  return formatLifeDates(person, dateFormat);
}

/** Kratší formát pro tiskové štítky — pouze data narození a úmrtí. */
export function getPersonPrintLifeDatesOnly(
  person: GedcomPersonRecord | null,
  dateFormat: DateFormatMode = "numeric",
): string {
  if (!person) {
    return "";
  }

  const birth = formatDate(person.birthDate, dateFormat);
  const death = formatDate(person.deathDate, dateFormat);

  if (birth && death) {
    return `* ${birth} – † ${death}`.replace(/\s+/g, " ").trim();
  }

  if (birth) {
    return `* ${birth}`.replace(/\s+/g, " ").trim();
  }

  if (death) {
    return `† ${death}`.replace(/\s+/g, " ").trim();
  }

  return "";
}

export function hasKnownLifeDates(person: GedcomPersonRecord | null): boolean {
  if (!person) {
    return false;
  }

  return Boolean(person.birthDate?.trim() || person.deathDate?.trim());
}

export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) {
    return text;
  }

  return `${text.slice(0, maxLength - 1).trim()}…`;
}

export function splitNameLines(
  person: GedcomPersonRecord | null,
  maxLineLength = 14,
): { line1: string; line2: string } {
  const fullName = getPersonPrintName(person);
  const parts = fullName.split(/\s+/);

  if (parts.length <= 1) {
    return {
      line1: truncateText(fullName, maxLineLength),
      line2: "",
    };
  }

  const line2 = parts.pop() ?? "";
  const line1 = parts.join(" ");

  return {
    line1: truncateText(line1, maxLineLength),
    line2: truncateText(line2, maxLineLength),
  };
}
