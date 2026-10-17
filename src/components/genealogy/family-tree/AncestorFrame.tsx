import {
  FAMILY_TREE_ASSETS,
  FAMILY_TREE_LAYOUT,
} from "@/lib/genealogy/family-tree/types";
import type { LayoutNode } from "@/lib/genealogy/family-tree/types";

type AncestorFrameProps = {
  node: LayoutNode;
};

function extractYear(date?: string): string | null {
  if (!date) {
    return null;
  }

  const match = date.match(/(\d{3,4})\s*$/);
  return match?.[1] ?? null;
}

function splitName(fullName: string): { first: string; last: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) {
    return { first: "?", last: "" };
  }

  if (parts.length === 1) {
    return { first: parts[0]!, last: "" };
  }

  return { first: parts[0]!, last: parts[parts.length - 1]! };
}

function initials(name: string): string {
  const { first, last } = splitName(name);
  const a = first[0]?.toUpperCase() ?? "?";
  const b = last[0]?.toUpperCase();
  return b ? `${a}${b}` : a;
}

function shortDisplayName(name: string): string {
  const { first, last } = splitName(name);
  const shortFirst = first.length > 5 ? `${first.slice(0, 4)}…` : first;
  const initial = last ? `${last[0]?.toUpperCase()}.` : "";
  return initial ? `${shortFirst} ${initial}` : shortFirst;
}

function formatDisplayName(node: LayoutNode): string {
  const name = node.person?.name?.trim() || "?";

  switch (node.labelMode) {
    case "initialsYear": {
      const year = extractYear(node.person?.birthDate);
      const ini = initials(name);
      return year ? `${ini} ${year}` : ini;
    }
    case "shortName":
      return shortDisplayName(name);
    default:
      return name;
  }
}

function formatLifeMeta(node: LayoutNode): string {
  const person = node.person;

  if (!person || node.generation >= 5) {
    return "";
  }

  if (node.labelMode === "nameAndYear" || !node.showFullDates) {
    const birth = extractYear(person.birthDate);
    const death = extractYear(person.deathDate);
    const parts: string[] = [];

    if (birth) {
      parts.push(`*${birth}`);
    }

    if (death) {
      parts.push(`†${death}`);
    }

    return parts.join(" ");
  }

  const parts: string[] = [];

  if (person.birthDate) {
    parts.push(`* ${person.birthDate}`);
  }

  if (person.deathDate) {
    parts.push(`† ${person.deathDate}`);
  }

  return parts.join("  ");
}

function fullTooltip(node: LayoutNode): string {
  const name = node.person?.name?.trim() || "Neznámá osoba";
  const lines = [name];

  if (node.person?.birthDate) {
    lines.push(`* ${node.person.birthDate}`);
  }

  if (node.person?.marriedDate) {
    lines.push(`∞ ${node.person.marriedDate}`);
  }

  if (node.person?.deathDate) {
    lines.push(`† ${node.person.deathDate}`);
  }

  return lines.join("\n");
}

function fitTextLength(
  text: string,
  fontSize: number,
  maxWidth: number,
): number | undefined {
  const estimated = text.length * fontSize * 0.5;

  if (estimated <= maxWidth) {
    return undefined;
  }

  return maxWidth;
}

/**
 * Pergamenový badge — Gen 6–8: 28×16, font 6.5, initials + rok.
 */
export function AncestorFrame({ node }: AncestorFrameProps) {
  const {
    key,
    x,
    y,
    width,
    height,
    person,
    generation,
    fontSize,
    labelMode,
  } = node;
  const left = x - width / 2;
  const top = y - height / 2;
  const isEmpty = !person;
  const clipId = `clip-${key}`;
  const padX = Math.max(1.5, width * 0.06);
  const padY = Math.max(1, height * 0.08);
  const displayName = formatDisplayName(node);
  const meta = formatLifeMeta(node);
  const showMeta =
    !isEmpty &&
    Boolean(meta) &&
    (labelMode === "full" || labelMode === "nameAndYear");
  const textWidth = Math.max(2, width - padX * 2);
  const nameTextLength = fitTextLength(displayName, fontSize, textWidth);
  const metaSize = Math.max(5, fontSize - 2);
  const border = FAMILY_TREE_LAYOUT.badgeBorder;
  const fill = FAMILY_TREE_LAYOUT.badgeFill;
  const rx = Math.min(3.5, height * 0.35);

  return (
    <g className="ancestor-frame">
      <title>{fullTooltip(node)}</title>
      <defs>
        <clipPath id={clipId}>
          <rect
            x={left + padX * 0.25}
            y={top + padY * 0.25}
            width={width - padX * 0.5}
            height={height - padY * 0.5}
            rx={2}
            ry={2}
          />
        </clipPath>
      </defs>

      {generation === 0 ? (
        <image
          href={FAMILY_TREE_ASSETS.subjectFrame}
          x={left}
          y={top}
          width={width}
          height={height}
          preserveAspectRatio="none"
          opacity={isEmpty ? 0.4 : 1}
        />
      ) : (
        <rect
          x={left}
          y={top}
          width={width}
          height={height}
          rx={rx}
          ry={rx}
          fill={isEmpty ? "#efe6d6" : fill}
          stroke={border}
          strokeWidth={generation >= 6 ? 0.65 : 0.9}
          opacity={isEmpty ? 0.4 : 1}
        />
      )}

      <g clipPath={`url(#${clipId})`}>
        {isEmpty ? (
          <text
            x={x}
            y={y}
            textAnchor="middle"
            dominantBaseline="central"
            fill="#8a7355"
            fontFamily="Georgia, 'Times New Roman', serif"
            fontSize={Math.max(5, fontSize - 1)}
          >
            ·
          </text>
        ) : showMeta ? (
          <>
            <text
              x={x}
              y={y - fontSize * 0.28}
              textAnchor="middle"
              dominantBaseline="central"
              fill="#2c1a0f"
              fontFamily="Georgia, Cinzel, 'Times New Roman', serif"
              fontSize={fontSize}
              fontWeight={generation === 0 ? 700 : 700}
              lengthAdjust="spacingAndGlyphs"
              {...(nameTextLength != null ? { textLength: nameTextLength } : {})}
            >
              {displayName}
            </text>
            <text
              x={x}
              y={y + fontSize * 0.5}
              textAnchor="middle"
              dominantBaseline="central"
              fill="#5c4630"
              fontFamily="Georgia, 'Times New Roman', serif"
              fontSize={metaSize}
            >
              {meta}
            </text>
          </>
        ) : (
          <text
            x={x}
            y={y}
            textAnchor="middle"
            dominantBaseline="central"
            fill="#2c1a0f"
            fontFamily="Georgia, Cinzel, 'Times New Roman', serif"
            fontSize={fontSize}
            fontWeight={700}
            lengthAdjust="spacingAndGlyphs"
            {...(nameTextLength != null ? { textLength: nameTextLength } : {})}
          >
            {displayName}
          </text>
        )}
      </g>
    </g>
  );
}
