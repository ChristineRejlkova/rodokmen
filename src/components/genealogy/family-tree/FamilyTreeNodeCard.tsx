import type { LayoutNode } from "@/lib/genealogy/family-tree/types";

type FamilyTreeNodeCardProps = {
  node: LayoutNode;
};

function lifeLines(node: LayoutNode): string[] {
  const person = node.person;

  if (!person) {
    return [];
  }

  const lines: string[] = [];

  if (person.birthDate) {
    lines.push(`* ${person.birthDate}`);
  }

  if (person.marriedDate) {
    lines.push(`∞ ${person.marriedDate}`);
  }

  if (person.deathDate) {
    lines.push(`† ${person.deathDate}`);
  }

  return lines;
}

function fontSizes(node: LayoutNode): { name: number; meta: number } {
  if (node.generation === 0) {
    return { name: 15, meta: 11 };
  }

  if (node.width >= 120) {
    return { name: 12, meta: 9 };
  }

  if (node.width >= 80) {
    return { name: 10, meta: 8 };
  }

  return { name: 8, meta: 6.5 };
}

/** SVG karta / rámeček předka (nebo prázdný placeholder). */
export function FamilyTreeNodeCard({ node }: FamilyTreeNodeCardProps) {
  const { x, y, width, height, person } = node;
  const left = x - width / 2;
  const top = y - height / 2;
  const fonts = fontSizes(node);
  const lines = lifeLines(node);
  const isEmpty = !person;
  const name = person?.name?.trim() || "Neznámá osoba";
  const paddingX = Math.max(4, width * 0.06);
  const nameY = top + height * (lines.length > 0 ? 0.38 : 0.55);

  return (
    <g
      className="family-tree-node"
      data-generation={node.generation}
      data-slot={node.slotIndex}
      data-person-id={person?.id ?? undefined}
    >
      <rect
        x={left}
        y={top}
        width={width}
        height={height}
        rx={4}
        ry={4}
        fill={isEmpty ? "rgba(244, 239, 228, 0.35)" : "#f4efe4"}
        stroke={isEmpty ? "#a89070" : "#7a5c3e"}
        strokeWidth={isEmpty ? 1.2 : 1.5}
        strokeDasharray={isEmpty ? "4 3" : undefined}
        opacity={isEmpty ? 0.7 : 1}
        filter={isEmpty ? undefined : "url(#node-drop-shadow)"}
      />

      {isEmpty ? (
        <text
          x={x}
          y={y + fonts.meta / 3}
          textAnchor="middle"
          fill="#8a7355"
          fontFamily="Georgia, 'Times New Roman', serif"
          fontSize={fonts.meta}
          fontStyle="italic"
        >
          —
        </text>
      ) : (
        <>
          <text
            x={x}
            y={nameY}
            textAnchor="middle"
            fill="#2c1a0f"
            fontFamily="Georgia, Cinzel, 'Times New Roman', serif"
            fontSize={fonts.name}
            fontWeight={node.generation === 0 ? 700 : 600}
          >
            <title>{name}</title>
            {truncateToWidth(name, width - paddingX * 2, fonts.name)}
          </text>

          {lines.map((line, index) => (
            <text
              key={`${node.key}-line-${index}`}
              x={x}
              y={nameY + fonts.name * 0.95 + index * (fonts.meta + 1)}
              textAnchor="middle"
              fill="#5c4630"
              fontFamily="Georgia, 'Times New Roman', serif"
              fontSize={fonts.meta}
            >
              {truncateToWidth(line, width - paddingX * 2, fonts.meta)}
            </text>
          ))}
        </>
      )}
    </g>
  );
}

function truncateToWidth(text: string, maxWidth: number, fontSize: number): string {
  // Přibližná šířka serif znaku ≈ 0.52 × fontSize
  const avgChar = fontSize * 0.52;
  const maxChars = Math.max(3, Math.floor(maxWidth / avgChar));

  if (text.length <= maxChars) {
    return text;
  }

  return `${text.slice(0, Math.max(1, maxChars - 1)).trim()}…`;
}
