import type {
  LayoutEdge,
  LayoutFork,
  LayoutNode,
} from "@/lib/genealogy/family-tree/types";

type RootPathProps = {
  edge: LayoutEdge;
};

type RootForkProps = {
  fork: LayoutFork;
};

type BranchLeavesProps = {
  nodes: LayoutNode[];
};

export function RootPath({ edge }: RootPathProps) {
  const useFilter = edge.strokeWidth >= 2;

  return (
    <path
      d={edge.path}
      fill="none"
      stroke={edge.strokeColor}
      strokeOpacity={edge.strokeOpacity}
      strokeWidth={edge.strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      filter={useFilter ? "url(#organic-root-filter)" : undefined}
    />
  );
}

export function RootFork({ fork }: RootForkProps) {
  return (
    <g className="root-fork" aria-hidden>
      <RootPath edge={fork.leftEdge} />
      <RootPath edge={fork.rightEdge} />
    </g>
  );
}

export function BranchLeaves(_props: BranchLeavesProps) {
  return null;
}

export function OrganicRootFilter() {
  return (
    <filter
      id="organic-root-filter"
      x="-12%"
      y="-12%"
      width="124%"
      height="124%"
      filterUnits="objectBoundingBox"
      colorInterpolationFilters="sRGB"
    >
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.03"
        numOctaves={2}
        seed={5}
        result="noise"
      />
      <feDisplacementMap
        in="SourceGraphic"
        in2="noise"
        scale={2}
        xChannelSelector="R"
        yChannelSelector="G"
      />
    </filter>
  );
}
