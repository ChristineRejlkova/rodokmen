"use client";

import {
  TransformComponent,
  TransformWrapper,
} from "react-zoom-pan-pinch";

import {
  OrganicRootFilter,
  RootPath,
} from "@/components/genealogy/family-tree/RootPath";
import { FamilyTreeNodeCard } from "@/components/genealogy/family-tree/FamilyTreeNodeCard";
import { useTreeLayout } from "@/lib/genealogy/family-tree/useTreeLayout";
import {
  FAMILY_TREE_CANVAS,
  type FamilyTreePerson,
} from "@/lib/genealogy/family-tree/types";

type FamilyTreeProps = {
  persons: FamilyTreePerson[];
  rootId: string;
  /** Max. hloubka pedigree (1–8). */
  maxGenerations?: number;
  className?: string;
  /** Vypne pan/zoom (např. pro PDF export). */
  disableInteraction?: boolean;
};

function TreeSvg({
  persons,
  rootId,
  maxGenerations = 8,
}: {
  persons: FamilyTreePerson[];
  rootId: string;
  maxGenerations?: number;
}) {
  const layout = useTreeLayout(persons, rootId, maxGenerations);

  return (
    <svg
      viewBox={`0 0 ${FAMILY_TREE_CANVAS.width} ${FAMILY_TREE_CANVAS.height}`}
      width="100%"
      height="100%"
      className="absolute inset-0 h-full w-full"
      role="img"
      aria-label="Rodokmen — vývod z předků"
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <OrganicRootFilter />
        <filter id="node-drop-shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow
            dx="0"
            dy="1.5"
            stdDeviation="1.6"
            floodColor="#3d2817"
            floodOpacity="0.28"
          />
        </filter>
      </defs>

      <image
        href={FAMILY_TREE_CANVAS.background}
        x={0}
        y={0}
        width={FAMILY_TREE_CANVAS.width}
        height={FAMILY_TREE_CANVAS.height}
        preserveAspectRatio="xMidYMid slice"
      />

      <g className="family-tree-roots" aria-hidden>
        {layout.edges.map((edge) => (
          <RootPath key={edge.id} edge={edge} />
        ))}
      </g>

      <g className="family-tree-nodes">
        {layout.nodes.map((node) => (
          <FamilyTreeNodeCard key={node.key} node={node} />
        ))}
      </g>
    </svg>
  );
}

/**
 * Dynamický pedigree chart — SVG overlay na statickém pozadí `/assets/template.png`
 * (viewBox 1500×1000, poměr 3:2).
 */
export function FamilyTree({
  persons,
  rootId,
  maxGenerations = 8,
  className,
  disableInteraction = false,
}: FamilyTreeProps) {
  const frame = (
    <div
      className={[
        "relative overflow-hidden bg-[#f4efe4]",
        className?.includes("h-full") ? "h-full w-full" : "w-full",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      style={className?.includes("h-full") ? undefined : { aspectRatio: "3 / 2" }}
    >
      <TreeSvg
        persons={persons}
        rootId={rootId}
        maxGenerations={maxGenerations}
      />
    </div>
  );

  if (disableInteraction) {
    return frame;
  }

  return (
    <div
      className={
        className?.includes("h-full") ? "h-full w-full" : "w-full"
      }
      style={className?.includes("h-full") ? undefined : { aspectRatio: "3 / 2" }}
    >
      <TransformWrapper
        initialScale={1}
        minScale={0.55}
        maxScale={4}
        wheel={{ step: 0.004 }}
        pinch={{ step: 2 }}
        doubleClick={{ disabled: true }}
        limitToBounds={false}
        centerOnInit
      >
        <TransformComponent
          wrapperClass="!h-full !w-full"
          contentClass="!h-full !w-full"
          wrapperStyle={{ width: "100%", height: "100%" }}
          contentStyle={{ width: "100%", height: "100%" }}
        >
          <div className="relative h-full w-full overflow-hidden bg-[#f4efe4]">
            <TreeSvg
              persons={persons}
              rootId={rootId}
              maxGenerations={maxGenerations}
            />
          </div>
        </TransformComponent>
      </TransformWrapper>
    </div>
  );
}
