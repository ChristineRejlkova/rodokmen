import type { CanvasMetrics } from "@/lib/genealogy/family-tree/types";
import { FAMILY_TREE_ASSETS } from "@/lib/genealogy/family-tree/types";
import {
  generationBaseY,
  generationLabelShort,
} from "@/lib/genealogy/family-tree/useTreeLayout";

type TreeBackgroundProps = {
  canvas: CanvasMetrics;
  maxGeneration: number;
};

export function computeCanopySize(canvasWidth: number): {
  width: number;
  height: number;
  x: number;
} {
  const width = Math.min(canvasWidth * 0.65, 1400);
  const height = Math.min(320, width * 0.2);
  const x = canvasWidth / 2 - width / 2;
  return { width, height, x };
}

/**
 * Pergamen + koruna s lineárním alpha fade (bez ostrého obdélníku).
 */
export function TreeBackground({
  canvas,
  maxGeneration,
}: TreeBackgroundProps) {
  const { width, height, borderWidth } = canvas;
  const canopy = computeCanopySize(width);
  const uid = `cluster-bg-${width}`;
  const inset = Math.max(18, borderWidth * 0.5);

  return (
    <g className="family-tree-background" aria-hidden>
      <defs>
        <pattern
          id={`${uid}-paper`}
          patternUnits="userSpaceOnUse"
          width={240}
          height={240}
        >
          <rect width={240} height={240} fill="#f4eee1" />
          <path
            d="M8 55 Q80 48 150 58 T230 52"
            fill="none"
            stroke="#e2d4bc"
            strokeWidth={1}
            opacity={0.4}
          />
        </pattern>

        <radialGradient
          id={`${uid}-light`}
          cx="50%"
          cy="30%"
          r="75%"
          gradientUnits="objectBoundingBox"
        >
          <stop offset="0%" stopColor="#f7f2e8" stopOpacity={0.95} />
          <stop offset="100%" stopColor="#e2d3b8" stopOpacity={0.85} />
        </radialGradient>

        {/* linear-gradient(to bottom, rgba(0,0,0,1) 60%, transparent 100%) */}
        <linearGradient id={`${uid}-canopy-fade`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="white" stopOpacity={1} />
          <stop offset="60%" stopColor="white" stopOpacity={1} />
          <stop offset="100%" stopColor="white" stopOpacity={0} />
        </linearGradient>

        <mask
          id={`${uid}-canopy-mask`}
          maskUnits="userSpaceOnUse"
          x={canopy.x}
          y={0}
          width={canopy.width}
          height={canopy.height}
        >
          <rect
            x={canopy.x}
            y={0}
            width={canopy.width}
            height={canopy.height}
            fill={`url(#${uid}-canopy-fade)`}
          />
        </mask>
      </defs>

      <rect width={width} height={height} fill="#ebdcc4" />
      <rect width={width} height={height} fill={`url(#${uid}-paper)`} />
      <rect width={width} height={height} fill={`url(#${uid}-light)`} />

      <image
        href={FAMILY_TREE_ASSETS.canopy}
        x={canopy.x}
        y={0}
        width={canopy.width}
        height={canopy.height}
        preserveAspectRatio="xMidYMin slice"
        mask={`url(#${uid}-canopy-mask)`}
        opacity={0.9}
        style={{
          // CSS equivalent for any foreignObject/html overlays
          maskImage:
            "linear-gradient(to bottom, rgba(0,0,0,1) 60%, rgba(0,0,0,0) 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, rgba(0,0,0,1) 60%, rgba(0,0,0,0) 100%)",
        }}
      />

      <rect
        x={inset}
        y={inset}
        width={width - inset * 2}
        height={height - inset * 2}
        fill="none"
        stroke="#7a5832"
        strokeWidth={1.2}
        strokeOpacity={0.3}
        rx={4}
      />

      <g className="generation-labels-svg">
        {Array.from({ length: maxGeneration + 1 }, (_, generation) => (
          <text
            key={`gen-label-${generation}`}
            x={20}
            y={generationBaseY(generation)}
            textAnchor="start"
            dominantBaseline="central"
            fill="#6b5338"
            fillOpacity={0.72}
            fontFamily="Georgia, Cinzel, 'Times New Roman', serif"
            fontSize={generation === 0 ? 13 : 11}
            fontWeight={600}
            letterSpacing={1}
          >
            {generationLabelShort(generation)}
          </text>
        ))}
      </g>
    </g>
  );
}
