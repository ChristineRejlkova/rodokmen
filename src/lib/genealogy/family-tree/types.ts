export type FamilyTreeGender = "M" | "F";

export type FamilyTreePerson = {
  id: string;
  name: string;
  birthDate?: string;
  deathDate?: string;
  marriedDate?: string;
  gender?: FamilyTreeGender;
  parents?: {
    fatherId?: string;
    motherId?: string;
  };
};

export type FamilyTreeSlot = {
  generation: number;
  slotIndex: number;
  person: FamilyTreePerson | null;
};

export type LayoutPoint = {
  x: number;
  y: number;
};

export type NodeLabelMode =
  | "full"
  | "nameAndYear"
  | "shortName"
  | "initialsYear";

export type LayoutNode = {
  key: string;
  generation: number;
  slotIndex: number;
  person: FamilyTreePerson | null;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
  showFullDates: boolean;
  labelMode: NodeLabelMode;
  showLeafAccent: boolean;
  anchorBottom: LayoutPoint;
  anchorTop: LayoutPoint;
};

export type LayoutEdge = {
  id: string;
  fromKey: string;
  toKey: string;
  child: LayoutPoint;
  parent: LayoutPoint;
  generation: number;
  path: string;
  strokeWidth: number;
  strokeOpacity: number;
  strokeColor: string;
};

export type LayoutFork = {
  id: string;
  childKey: string;
  generation: number;
  stemPath: string;
  leftEdge: LayoutEdge;
  rightEdge: LayoutEdge;
  strokeWidth: number;
  strokeOpacity: number;
  strokeColor: string;
};

export type CanvasMetrics = {
  width: number;
  height: number;
  centerX: number;
  centerY: number;
  leafCount: number;
  leafPitch: number;
  marginX: number;
  rootY: number;
  firstGenY: number;
  lastGenY: number;
  headerHeight: number;
  borderWidth: number;
  generationY: readonly number[];
  /** Gen 4 column count (16). */
  clusterCount: number;
};

export type TreeLayoutResult = {
  nodes: LayoutNode[];
  edges: LayoutEdge[];
  forks: LayoutFork[];
  maxGeneration: number;
  canvas: CanvasMetrics;
};

export const FAMILY_TREE_ASSETS = {
  canopy: "/assets/tree.png",
  template: "/assets/template.png",
  subjectFrame: "/assets/parchment-main.png",
  ancestorFrame: "/assets/frame-blank.png",
  parchmentSub: "/assets/parchment-sub.png",
} as const;

/**
 * Geneagram Root Cluster — A-series print canvas 2400×1600.
 * Gen 0–4: binary horizontal. Gen 5–8: vertical columns under Gen 4.
 */
export const FAMILY_TREE_LAYOUT = {
  canvasWidth: 2400,
  canvasHeight: 1600,
  sideMargin: 80,
  headerHeight: 280,
  borderWidth: 32,
  centerX: 1200,
  /** Base Y for gen 0–4 (binary). Gen 5+ use cluster stacking from these. */
  generationY: [200, 310, 420, 530, 640, 760, 860, 1000, 1160, 1320] as const,
  /** Vertical stack pitch inside a root cluster (gen 6–8 pairs). */
  clusterPairPitch: 35,
  clusterMotherExtraY: 18,
  clusterPairDx: 12,
  /** Generation where vertical clustering begins. */
  clusterFromGeneration: 5,
  /** Column roots = 2^4 = 16. */
  clusterRootGeneration: 4,
  branchColor: "#3a2312",
  deepStrokeWidth: 1.2,
  badgeBorder: "#7a5832",
  badgeFill: "#fbf6ec",
} as const;

export const FAMILY_TREE_CANVAS = {
  width: FAMILY_TREE_LAYOUT.canvasWidth,
  height: FAMILY_TREE_LAYOUT.canvasHeight,
  rootX: FAMILY_TREE_LAYOUT.centerX,
  rootY: FAMILY_TREE_LAYOUT.generationY[0],
  firstGenY: FAMILY_TREE_LAYOUT.generationY[1],
  lastGenY: FAMILY_TREE_LAYOUT.generationY[9],
  marginX: FAMILY_TREE_LAYOUT.sideMargin,
  usableWidth:
    FAMILY_TREE_LAYOUT.canvasWidth - FAMILY_TREE_LAYOUT.sideMargin * 2,
  minNodeGap: 2,
} as const;
