export type GenerationRowLayout = {
  top: number;
  left: number;
  width: number;
  height: number;
  vertical?: boolean;
};

/**
 * Procentuální pozice řádků generací vůči šabloně sablona-strom.jpg.
 * Souřadnice odpovídají bílým štítkům na obrázku (kořeny směrem dolů).
 */
export const GENERATION_ROW_LAYOUTS: GenerationRowLayout[] = [
  { top: 27.2, left: 37.5, width: 25, height: 7.2 },
  { top: 36.8, left: 17.5, width: 65, height: 4.6 },
  { top: 43.6, left: 11.5, width: 77, height: 4.1 },
  { top: 50.1, left: 7.5, width: 85, height: 3.7 },
  { top: 56.4, left: 4.5, width: 91, height: 3.3 },
  { top: 62.4, left: 2.8, width: 94.4, height: 2.9 },
  { top: 68.2, left: 1.8, width: 96.4, height: 2.5 },
  { top: 76.8, left: 2.2, width: 95.6, height: 8.2, vertical: true },
  { top: 87.5, left: 2.2, width: 95.6, height: 9.5, vertical: true },
];

export type SlotRect = {
  top: string;
  left: string;
  width: string;
  height: string;
  vertical: boolean;
};

export function getSlotRect(
  generationIndex: number,
  slotIndex: number,
  slotCount: number,
): SlotRect | null {
  const row = GENERATION_ROW_LAYOUTS[generationIndex];
  if (!row || slotCount <= 0) {
    return null;
  }

  const gap = generationIndex >= 5 ? 0.12 : generationIndex >= 3 ? 0.18 : 0.28;
  const totalGap = gap * Math.max(slotCount - 1, 0);
  const slotWidth = (row.width - totalGap) / slotCount;
  const left = row.left + slotIndex * (slotWidth + gap);

  return {
    top: `${row.top}%`,
    left: `${left}%`,
    width: `${slotWidth}%`,
    height: `${row.height}%`,
    vertical: row.vertical ?? false,
  };
}

export function getCellFontSizeClass(generationIndex: number): string {
  if (generationIndex === 0) {
    return "text-[11px] leading-tight sm:text-xs";
  }
  if (generationIndex <= 2) {
    return "text-[9px] leading-tight sm:text-[10px]";
  }
  if (generationIndex <= 4) {
    return "text-[7px] leading-none sm:text-[8px]";
  }
  if (generationIndex <= 6) {
    return "text-[5.5px] leading-none sm:text-[6.5px]";
  }
  return "text-[5px] leading-none sm:text-[5.5px]";
}

export function getNameMaxLength(generationIndex: number): number {
  if (generationIndex === 0) {
    return 26;
  }
  if (generationIndex <= 2) {
    return 18;
  }
  if (generationIndex <= 4) {
    return 14;
  }
  if (generationIndex <= 6) {
    return 10;
  }
  return 8;
}
