import type { EditorGeneration } from "@/types/rodokmen";
import type { TreeTemplateId } from "@/lib/genealogy/tree-templates";
import { buildChildrenMap } from "@/lib/genealogy/build-descendant-generations";
import type { SvgTreeLayout, TreeEdge, TreeNode } from "@/lib/genealogy/svg-tree/types";

/** Širokoúhlé plátno (logické pixely). */
export const POSTER_CANVAS = {
  background: "/assets/tree-background.jpg",
  width: 1536,
  height: 1024,
} as const;

export const PARCHMENT_ASSETS = {
  main: "/assets/parchment-main.png",
  sub: "/assets/vedlejsi.png",
} as const;

/** Vertikální střed kmene — rozhraní kmene a kořenů. */
export const TRUNK_CENTER_Y = POSTER_CANVAS.height * 0.46;

/** Spodní kořenová zóna malovaného stromu — sem se rozdělí všechny generace pod JÁ. */
export const ROOT_ZONE = {
  top: POSTER_CANVAS.height * 0.51,
  bottom: POSTER_CANVAS.height * 0.975,
} as const;

/** Horní korunová zóna — sem se rozdělí všechny generace potomků nad JÁ. */
export const CROWN_ZONE = {
  top: POSTER_CANVAS.height * 0.025,
  bottom: POSTER_CANVAS.height * 0.41,
} as const;

function getRootBandHeight(generationCount: number): number {
  const ancestorRows = Math.max(generationCount - 1, 1);
  return (ROOT_ZONE.bottom - ROOT_ZONE.top) / ancestorRows;
}

/** Referenční výška pásma (~8 generací) pro škálování písma. */
const REFERENCE_BAND_HEIGHT = 68;

function getBandFontScale(generationCount: number): number {
  return Math.sqrt(getRootBandHeight(generationCount) / REFERENCE_BAND_HEIGHT);
}

function clampFontSize(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Mírné zmenšení základního stropu ve svislých štítcích. */
const VERTICAL_FONT_FACTOR = 0.92;

function computeCardFontSize(params: {
  cardHeight: number;
  cardWidth: number;
  generationCount: number;
  vertical: boolean;
  showDates: boolean;
  isLastRow: boolean;
  slotCount: number;
  isMainPerson: boolean;
}): number {
  const {
    cardHeight,
    cardWidth,
    generationCount,
    vertical,
    showDates,
    isLastRow,
    slotCount,
    isMainPerson,
  } = params;
  const profile = getLayoutProfile(generationCount);
  const bandScale = getBandFontScale(generationCount);

  if (isMainPerson) {
    return clampFontSize(cardHeight * 0.12 * bandScale * profile.fontScale, 11, 18);
  }

  if (vertical) {
    const byWidth = cardWidth * 0.92;
    const byHeight = cardHeight * 0.14 * bandScale * profile.fontScale;
    const maxSize = Math.min(
      byWidth,
      (isLastRow ? 10 : 12) * bandScale * VERTICAL_FONT_FACTOR,
    );
    return clampFontSize(Math.min(byHeight, maxSize), 5.5, maxSize);
  }

  const lineStack = showDates ? 3.5 : 2.15;
  const byHeight = (cardHeight / lineStack) * bandScale * profile.fontScale;
  const charCap = slotCount >= 32 ? 6.5 : slotCount >= 16 ? 7 : 8;
  const byWidth = (cardWidth * 0.88) / charCap;

  return clampFontSize(Math.min(byHeight, byWidth), 6, cardHeight * 0.4);
}

/** Od 5. generace (index 4) — svislé otočené štítky. */
export const VERTICAL_GENERATION_START = 4;

export function isLastGenerationRow(generationIndex: number, generationCount: number): boolean {
  return generationIndex === generationCount - 1 && generationIndex > 0;
}

export function isPenultimateGenerationRow(
  generationIndex: number,
  generationCount: number,
): boolean {
  return generationIndex === generationCount - 2 && generationIndex > 0;
}

export function isVerticalGenerationRow(generationIndex: number, _generationCount: number): boolean {
  return generationIndex >= VERTICAL_GENERATION_START;
}

/** Svislé štítky podle hloubky větve (hourglass / předci). */
export function isVerticalDepthRow(depth: number): boolean {
  return depth >= VERTICAL_GENERATION_START;
}

/** @deprecated Použij VERTICAL_GENERATION_START */
export const DENSE_ROW_GENERATION_START = VERTICAL_GENERATION_START;

export type PosterCardSpec = {
  width: number;
  height: number;
  vertical: boolean;
  fontSize: number;
  showDates: boolean;
};

export type PosterNode = TreeNode & {
  isMainPerson: boolean;
  card: PosterCardSpec;
};

function nodeKey(generationLevel: number, slotIndex: number, personId: string | null): string {
  return `${generationLevel}:${slotIndex}:${personId ?? "empty"}`;
}

function bezierConnectorPath(
  from: { x: number; y: number },
  to: { x: number; y: number },
): string {
  const midY = (from.y + to.y) / 2;
  return `M ${from.x} ${from.y} C ${from.x} ${midY}, ${to.x} ${midY}, ${to.x} ${to.y}`;
}

type LayoutProfile = {
  generationCount: number;
  gapBelowMain: number;
  gapStep: number;
  bottomPad: number;
  cardScale: number;
  fontScale: number;
  pitchFactor: number;
};

function getLayoutProfile(generationCount: number): LayoutProfile {
  const depth = Math.max(generationCount, 2);
  const t = Math.min(1, (depth - 2) / 6);

  return {
    generationCount,
    gapBelowMain: Math.round(22 - t * 12),
    gapStep: Math.round(10 + t * 7),
    bottomPad: Math.round(14 - t * 4),
    cardScale: 1.14 - t * 0.36,
    fontScale: 1.1 - t * 0.24,
    pitchFactor: 0.9 - t * 0.04,
  };
}

function rowDepthScale(generationIndex: number, generationCount: number): number {
  if (generationCount <= 1) {
    return 1;
  }

  const depth = generationIndex / Math.max(generationCount - 1, 1);
  const t = Math.min(1, (generationCount - 2) / 6);

  return 1 - depth * (0.07 + t * 0.11);
}

function scaledSize(value: number, scale: number, min: number): number {
  return Math.max(min, Math.round(value * scale));
}

function getRowPitch(slotCount: number, generationCount: number): { marginX: number; pitch: number } {
  const t = Math.min(1, (Math.max(generationCount, 2) - 2) / 6);
  const marginX =
    slotCount >= 128
      ? Math.round(4 + t * 2)
      : slotCount >= 64
        ? Math.round(6 + t * 3)
        : slotCount >= 32
          ? Math.round(12 + t * 4)
          : slotCount >= 16
            ? Math.round(20 + t * 6)
            : Math.round(28 + t * 8);
  const pitch = (POSTER_CANVAS.width - marginX * 2) / Math.max(slotCount, 1);

  return { marginX, pitch };
}

function baseHorizontalSize(slotCount: number): { width: number; height: number } {
  if (slotCount <= 2) return { width: 148, height: 62 };
  if (slotCount <= 4) return { width: 132, height: 56 };
  if (slotCount <= 8) return { width: 112, height: 50 };
  if (slotCount <= 16) return { width: 88, height: 44 };
  if (slotCount <= 32) return { width: 64, height: 40 };
  return { width: 52, height: 36 };
}

function baseVerticalSize(slotCount: number, isLastRow: boolean): { widthFactor: number; height: number } {
  if (isLastRow) {
    return {
      widthFactor: 0.9,
      height: slotCount >= 128 ? 68 : slotCount >= 64 ? 62 : slotCount >= 32 ? 56 : 50,
    };
  }

  return {
    widthFactor: 0.94,
    height: slotCount >= 128 ? 102 : slotCount >= 64 ? 92 : slotCount >= 32 ? 84 : slotCount >= 16 ? 76 : 68,
  };
}

function getCardSpec(
  generationIndex: number,
  generationCount: number,
  slotCount: number,
  pitch: number,
  isMainPerson: boolean,
): PosterCardSpec {
  const profile = getLayoutProfile(generationCount);
  const bandHeight = getRootBandHeight(generationCount);
  const depthScale = rowDepthScale(generationIndex, generationCount);
  const crowdCap = pitch * profile.pitchFactor;

  if (isMainPerson) {
    const mainScale = Math.min(profile.cardScale, bandHeight / 130);
    const width = scaledSize(108, mainScale, 84);
    const height = scaledSize(130, mainScale, 100);
    return {
      width,
      height,
      vertical: false,
      fontSize: computeCardFontSize({
        cardHeight: height,
        cardWidth: width,
        generationCount,
        vertical: false,
        showDates: true,
        isLastRow: false,
        slotCount,
        isMainPerson: true,
      }),
      showDates: true,
    };
  }

  const vertical = isVerticalGenerationRow(generationIndex, generationCount);
  const isLastRow = isLastGenerationRow(generationIndex, generationCount);
  const fillRatio = vertical ? (isLastRow ? 0.82 : 0.9) : 0.66;
  const targetHeight = bandHeight * fillRatio * profile.cardScale;

  if (vertical) {
    const base = baseVerticalSize(slotCount, isLastRow);
    const width = Math.max(pitch * base.widthFactor, isLastRow ? 8 : 9);
    const height = Math.max(
      isLastRow ? 36 : 44,
      Math.min(scaledSize(base.height, profile.cardScale * depthScale, isLastRow ? 36 : 44), targetHeight),
    );
    const fontSize = computeCardFontSize({
      cardHeight: height,
      cardWidth: width,
      generationCount,
      vertical: true,
      showDates: true,
      isLastRow,
      slotCount,
      isMainPerson: false,
    });

    return {
      width,
      height,
      vertical: true,
      fontSize,
      showDates: true,
    };
  }

  const base = baseHorizontalSize(slotCount);
  const height = Math.max(
    26,
    Math.min(scaledSize(base.height, profile.cardScale * depthScale, 26), targetHeight),
  );
  const width = Math.max(
    Math.min(scaledSize(base.width, profile.cardScale * depthScale, 22), crowdCap),
    22,
  );
  const showDates = true;

  return {
    width,
    height,
    vertical: false,
    fontSize: computeCardFontSize({
      cardHeight: height,
      cardWidth: width,
      generationCount,
      vertical: false,
      showDates,
      isLastRow: false,
      slotCount,
      isMainPerson: false,
    }),
    showDates,
  };
}

function computeRowYByGeneration(
  generations: EditorGeneration[],
  template: TreeTemplateId,
): Map<number, number> {
  const rowY = new Map<number, number>();

  generations.forEach((generation, generationIndex) => {
    if (generation.branch === "root" || generation.depth === 0) {
      rowY.set(generationIndex, TRUNK_CENTER_Y);
    }
  });

  const ancestorRows = generations
    .map((generation, generationIndex) => ({ generation, generationIndex }))
    .filter(({ generation }) => generation.branch === "ancestors");
  const descendantRows = generations
    .map((generation, generationIndex) => ({ generation, generationIndex }))
    .filter(({ generation }) => generation.branch === "descendants");

  if (template === "roots" || template === "hourglass") {
    const extraRows = Math.max(ancestorRows.length, 1);
    const zoneHeight = ROOT_ZONE.bottom - ROOT_ZONE.top;

    ancestorRows.forEach(({ generation, generationIndex }, bandIndex) => {
      const centerY =
        ROOT_ZONE.top + ((bandIndex + 0.5) / extraRows) * zoneHeight;
      rowY.set(generationIndex, centerY);
      void generation;
    });
  }

  if (template === "crown") {
    // JÁ dole u kmene, potomci nahoru do koruny
    const rootIndex = generations.findIndex(
      (generation) => generation.branch === "root",
    );
    if (rootIndex >= 0) {
      rowY.set(rootIndex, TRUNK_CENTER_Y);
    }

    const extraRows = Math.max(descendantRows.length, 1);
    const zoneHeight = CROWN_ZONE.bottom - CROWN_ZONE.top;

    descendantRows
      .slice()
      .sort((left, right) => left.generation.depth - right.generation.depth)
      .forEach(({ generationIndex }, bandIndex) => {
        const centerY =
          CROWN_ZONE.bottom - ((bandIndex + 0.5) / extraRows) * zoneHeight;
        rowY.set(generationIndex, centerY);
      });

    return rowY;
  }

  if (template === "hourglass") {
    const extraRows = Math.max(descendantRows.length, 1);
    const zoneHeight = CROWN_ZONE.bottom - CROWN_ZONE.top;

    descendantRows
      .slice()
      .sort((left, right) => left.generation.depth - right.generation.depth)
      .forEach(({ generationIndex }, bandIndex) => {
        const centerY =
          CROWN_ZONE.bottom - ((bandIndex + 0.5) / extraRows) * zoneHeight;
        rowY.set(generationIndex, centerY);
      });
  }

  return rowY;
}

function rowCenterX(
  generationIndex: number,
  slotIndex: number,
  marginX: number,
  pitch: number,
): number {
  if (generationIndex === 0) {
    return POSTER_CANVAS.width / 2;
  }

  return marginX + (slotIndex + 0.5) * pitch;
}

export function computePosterDiagramLayout(
  generations: EditorGeneration[],
  template: TreeTemplateId,
  rootPersonId: string,
): SvgTreeLayout & { posterNodes: PosterNode[] } {
  const generationCount = generations.length;

  if (generationCount === 0) {
    return {
      nodes: [],
      edges: [],
      width: 0,
      height: 0,
      nodeByKey: new Map(),
      nodeByPersonId: new Map(),
      posterNodes: [],
    };
  }

  const rowY = computeRowYByGeneration(generations, template);
  const layoutSpan = Math.max(
    generations.filter((generation) => generation.branch !== "root").length + 1,
    generationCount,
  );

  const nodes: PosterNode[] = [];
  const nodeByKey = new Map<string, TreeNode>();
  const nodeByPersonId = new Map<string, TreeNode>();

  generations.forEach((generation, generationIndex) => {
    const slotCount = Math.max(generation.slots.length, 1);
    const { marginX, pitch } = getRowPitch(slotCount, layoutSpan);
    const y = rowY.get(generationIndex) ?? TRUNK_CENTER_Y;
    const cardGenerationIndex =
      generation.branch === "root" ? 0 : generation.depth;

    generation.slots.forEach((person, slotIndex) => {
      const isMainPerson = person?.id === rootPersonId;
      const card = getCardSpec(
        cardGenerationIndex,
        layoutSpan,
        slotCount,
        pitch,
        isMainPerson,
      );
      const halfHeight = card.height / 2;
      const x = rowCenterX(
        generation.branch === "root" ? 0 : generationIndex,
        slotIndex,
        marginX,
        pitch,
      );

      const key = nodeKey(generation.level, slotIndex, person?.id ?? null);
      const node: PosterNode = {
        key,
        personId: person?.id ?? null,
        person,
        generationLevel: generation.level,
        generationIndex,
        slotIndex,
        label: generation.label,
        branch: generation.branch,
        depth: generation.depth,
        x,
        y,
        anchorTop: { x, y: y - halfHeight },
        anchorBottom: { x, y: y + halfHeight },
        isMainPerson,
        card,
      };

      nodes.push(node);
      nodeByKey.set(key, node);

      if (person) {
        nodeByPersonId.set(person.id, node);
      }
    });
  });

  const edges: TreeEdge[] = [];
  const childrenOf = buildChildrenMap(
    generations.flatMap((generation) =>
      generation.slots.filter((person): person is NonNullable<typeof person> =>
        Boolean(person),
      ),
    ),
  );

  const byBranchDepth = (branch: EditorGeneration["branch"], depth: number) =>
    generations.find(
      (generation) => generation.branch === branch && generation.depth === depth,
    );

  const rootGeneration =
    byBranchDepth("root", 0) ??
    generations.find((generation) => generation.depth === 0);

  if (template === "roots" || template === "hourglass") {
    const ancestorDepths = generations
      .filter((generation) => generation.branch === "ancestors")
      .map((generation) => generation.depth)
      .sort((left, right) => left - right);

    for (const depth of ancestorDepths) {
      const parentGeneration = byBranchDepth("ancestors", depth);
      const childGeneration =
        depth === 1 ? rootGeneration : byBranchDepth("ancestors", depth - 1);

      if (!parentGeneration || !childGeneration) {
        continue;
      }

      childGeneration.slots.forEach((_childPerson, childSlotIndex) => {
        const childNode = nodes.find(
          (node) =>
            node.generationLevel === childGeneration.level &&
            node.slotIndex === childSlotIndex,
        );

        if (!childNode) {
          return;
        }

        for (const parentSlotIndex of [
          childSlotIndex * 2,
          childSlotIndex * 2 + 1,
        ]) {
          const parentNode = nodes.find(
            (node) =>
              node.generationLevel === parentGeneration.level &&
              node.slotIndex === parentSlotIndex,
          );

          if (!parentNode) {
            continue;
          }

          edges.push({
            id: `${childNode.key}->${parentNode.key}`,
            fromKey: childNode.key,
            toKey: parentNode.key,
            path: bezierConnectorPath(
              childNode.anchorBottom,
              parentNode.anchorTop,
            ),
            kind: "branch",
          });
        }
      });
    }
  }

  if (template === "crown" || template === "hourglass") {
    const descendantDepths = generations
      .filter((generation) => generation.branch === "descendants")
      .map((generation) => generation.depth)
      .sort((left, right) => left - right);

    for (const depth of descendantDepths) {
      const childGeneration = byBranchDepth("descendants", depth);
      const parentGeneration =
        depth === 1 ? rootGeneration : byBranchDepth("descendants", depth - 1);

      if (!parentGeneration || !childGeneration) {
        continue;
      }

      parentGeneration.slots.forEach((parentPerson) => {
        if (!parentPerson) {
          return;
        }

        const parentNode = nodes.find(
          (node) => node.personId === parentPerson.id,
        );

        if (!parentNode) {
          return;
        }

        for (const childId of childrenOf.get(parentPerson.id) ?? []) {
          if (
            !childGeneration.slots.some((person) => person?.id === childId)
          ) {
            continue;
          }

          const childNode = nodes.find((node) => node.personId === childId);

          if (!childNode) {
            continue;
          }

          edges.push({
            id: `${parentNode.key}->${childNode.key}`,
            fromKey: parentNode.key,
            toKey: childNode.key,
            path: bezierConnectorPath(
              parentNode.anchorTop,
              childNode.anchorBottom,
            ),
            kind: "branch",
          });
        }
      });
    }
  }

  return {
    nodes,
    posterNodes: nodes,
    edges,
    width: POSTER_CANVAS.width,
    height: POSTER_CANVAS.height,
    nodeByKey,
    nodeByPersonId,
  };
}

export function toPercent(value: number, total: number): string {
  return `${(value / total) * 100}%`;
}

/** Škálování layoutu podle šířky kontejneru vůči logickému plátnu. */
export function getPosterLayoutScale(containerWidth: number): number {
  if (containerWidth <= 0) {
    return 1;
  }

  return containerWidth / POSTER_CANVAS.width;
}

/** Dynamicky zmenší font, aby se jméno vešlo do vodorovného štítku. */
export function fitHorizontalFontSize(
  line1: string,
  line2: string | null,
  cardWidth: number,
  cardHeight: number,
  baseFontSize: number,
  showDates: boolean,
): number {
  const nameLines = line2 ? 2 : 1;
  const totalLines = nameLines + (showDates ? 1 : 0);
  const byHeight = cardHeight / (totalLines * 1.12 + 0.25);
  const longestLine = Math.max(line1.length, line2?.length ?? 0, 4);
  const byWidth = (cardWidth * 0.9) / (longestLine * 0.55);
  return Math.min(baseFontSize, Math.max(6, Math.min(byHeight, byWidth)));
}

/** Poměr velikosti data vůči jménu ve všech štítcích. */
const DATES_TO_NAME_RATIO = 0.45;

/** Zmenší písmo dat, aby se celý řádek vešel na jednu šířku štítku. */
export function fitDatesLineFontSize(
  datesText: string,
  lineWidth: number,
  ceiling: number,
  minFontSize = 4,
): number {
  if (!datesText) {
    return 0;
  }

  const charCount = Math.max(datesText.length, 1);
  const byWidth = (lineWidth * 0.9) / (charCount * 0.54);
  return Math.min(ceiling, Math.max(minFontSize, byWidth));
}

export type LabelFontSizes = {
  nameFontSize: number;
  datesFontSize: number;
};

function fitNameLineFontSize(
  line1: string,
  line2: string | null,
  cardWidth: number,
  cardHeight: number,
  baseFontSize: number,
  showDates: boolean,
  options: { lineHeightFactor: number; minFontSize: number; widthFactor: number },
): number {
  const nameLines = line2 ? 2 : 1;
  const totalLines = nameLines + (showDates ? 1 : 0);
  const byHeight = cardHeight / (totalLines * options.lineHeightFactor + 0.2);
  const longestLine = Math.max(line1.length, line2?.length ?? 0, 4);
  const byWidth = (cardWidth * options.widthFactor) / (longestLine * 0.55);
  return Math.min(baseFontSize, Math.max(options.minFontSize, Math.min(byHeight, byWidth)));
}

export function fitHorizontalLabelFonts(
  line1: string,
  line2: string | null,
  datesText: string,
  cardWidth: number,
  cardHeight: number,
  baseFontSize: number,
  showDates: boolean,
  isMainPerson = false,
): LabelFontSizes {
  const minNameFontSize = isMainPerson ? 10 : 6;
  const minDatesFontSize = isMainPerson ? 5 : 3;

  const nameFontSize = fitNameLineFontSize(line1, line2, cardWidth, cardHeight, baseFontSize, showDates, {
    lineHeightFactor: 1.12,
    minFontSize: minNameFontSize,
    widthFactor: 0.9,
  });

  let datesFontSize = showDates
    ? fitDatesLineFontSize(datesText, cardWidth, nameFontSize * DATES_TO_NAME_RATIO, minDatesFontSize)
    : 0;

  if (showDates && datesFontSize > 0) {
    const nameLines = line2 ? 2 : 1;
    const totalHeight = nameLines * 1.12 * nameFontSize + 1.1 * datesFontSize;
    if (totalHeight > cardHeight) {
      const scale = cardHeight / totalHeight;
      const scaledName = Math.max(minNameFontSize, nameFontSize * scale);
      datesFontSize = fitDatesLineFontSize(
        datesText,
        cardWidth,
        Math.max(minDatesFontSize, datesFontSize * scale),
        minDatesFontSize,
      );
      return { nameFontSize: scaledName, datesFontSize };
    }
  }

  return { nameFontSize, datesFontSize };
}

/** Celkové zmenšení písma ve svislých štítcích (vodorovné beze změny). */
const VERTICAL_LABEL_FONT_SCALE = 0.6;

function scaleVerticalLabelFonts(fonts: LabelFontSizes): LabelFontSizes {
  return {
    nameFontSize: Math.max(3, fonts.nameFontSize * VERTICAL_LABEL_FONT_SCALE),
    datesFontSize:
      fonts.datesFontSize > 0
        ? Math.max(2.8, fonts.datesFontSize * VERTICAL_LABEL_FONT_SCALE)
        : 0,
  };
}

/** Přísnější přizpůsobení písma pro svislé štítky s otočeným textem. */
export function fitVerticalStickerFontSize(
  line1: string,
  line2: string | null,
  datesText: string,
  cardWidth: number,
  cardHeight: number,
  baseFontSize: number,
  showDates: boolean,
): LabelFontSizes {
  const nameFontSize = fitNameLineFontSize(line1, line2, cardWidth, cardHeight, baseFontSize, showDates, {
    lineHeightFactor: 1.16,
    minFontSize: 4.5,
    widthFactor: 0.86,
  });

  let datesFontSize = showDates
    ? fitDatesLineFontSize(datesText, cardWidth, nameFontSize * DATES_TO_NAME_RATIO, 3)
    : 0;

  if (showDates && datesFontSize > 0) {
    const nameLines = line2 ? 2 : 1;
    const totalHeight = nameLines * 1.16 * nameFontSize + 1.1 * datesFontSize;
    if (totalHeight > cardHeight) {
      const scale = cardHeight / totalHeight;
      const scaledName = Math.max(4.5, nameFontSize * scale);
      datesFontSize = fitDatesLineFontSize(datesText, cardWidth, Math.max(3, datesFontSize * scale), 3);
      return scaleVerticalLabelFonts({ nameFontSize: scaledName, datesFontSize });
    }
  }

  return scaleVerticalLabelFonts({ nameFontSize, datesFontSize });
}
