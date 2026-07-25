import type { GenerationBranch } from "@/types/rodokmen";
import type { GedcomPersonRecord } from "@/types/gedcom-frontend";

export type TreeNode = {
  key: string;
  personId: string | null;
  person: GedcomPersonRecord | null;
  generationLevel: number;
  generationIndex: number;
  slotIndex: number;
  label: string;
  branch: GenerationBranch;
  depth: number;
  x: number;
  y: number;
  anchorTop: { x: number; y: number };
  anchorBottom: { x: number; y: number };
};

export type TreeEdge = {
  id: string;
  fromKey: string;
  toKey: string;
  path: string;
  kind: "branch" | "trunk";
};

export type SvgTreeLayout = {
  nodes: TreeNode[];
  edges: TreeEdge[];
  width: number;
  height: number;
  nodeByKey: Map<string, TreeNode>;
  nodeByPersonId: Map<string, TreeNode>;
};

export type LayoutMetrics = {
  cardWidth: number;
  cardHeight: number;
  slotGap: number;
  generationGap: number;
  labelHeight: number;
  paddingX: number;
  paddingY: number;
  trunkStroke: number;
  branchStroke: number;
};
