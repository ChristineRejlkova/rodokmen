const GEDCOM_LINE_PATTERN = /^\d+\s+\S/;

export function validateGedcomContent(content: string): string[] {
  const errors: string[] = [];
  const trimmed = content.trim();

  if (!trimmed) {
    errors.push("Soubor je prázdný.");
    return errors;
  }

  const lines = trimmed.split(/\r?\n/);
  const nonEmptyLines = lines.filter((line) => line.trim().length > 0);

  if (nonEmptyLines.length === 0) {
    errors.push("Soubor neobsahuje žádná GEDCOM data.");
    return errors;
  }

  const invalidLines = nonEmptyLines.filter(
    (line) => !GEDCOM_LINE_PATTERN.test(line),
  );

  if (invalidLines.length === nonEmptyLines.length) {
    errors.push("Soubor neobsahuje platný GEDCOM formát.");
  }

  const hasHead = nonEmptyLines.some((line) => /\bHEAD\b/.test(line));
  const hasTrailer = nonEmptyLines.some((line) => /\bTRLR\b/.test(line));

  if (!hasHead) {
    errors.push("Chybí povinný záznam HEAD.");
  }

  if (!hasTrailer) {
    errors.push("Chybí ukončovací záznam TRLR.");
  }

  return errors;
}
