import type { LayoutEdge } from "@/lib/genealogy/family-tree/types";

type RootPathProps = {
  edge: LayoutEdge;
};

/** Bézier kořenová linie dítě → rodič s organickým stroke. */
export function RootPath({ edge }: RootPathProps) {
  return (
    <path
      d={edge.path}
      fill="none"
      stroke="#3d2817"
      strokeOpacity={0.85}
      strokeWidth={edge.strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      filter="url(#organic-root-filter)"
      vectorEffect="non-scaling-stroke"
    />
  );
}

/** SVG filtr pro mírně zvlněné, ručně kreslené kořeny. */
export function OrganicRootFilter() {
  return (
    <filter
      id="organic-root-filter"
      x="-8%"
      y="-8%"
      width="116%"
      height="116%"
      filterUnits="objectBoundingBox"
    >
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.04"
        numOctaves={2}
        seed={7}
        result="noise"
      />
      <feDisplacementMap
        in="SourceGraphic"
        in2="noise"
        scale={2.4}
        xChannelSelector="R"
        yChannelSelector="G"
      />
    </filter>
  );
}
