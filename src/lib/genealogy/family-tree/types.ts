export type FamilyTreeGender = "M" | "F";

/** Vstupní uzel pedigree (Generace 0 = Já). */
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
  /** Index generace: 0 = Já, 1 = rodiče, … */
  generation: number;
  /** Slot v generaci 0 … 2^generation − 1 */
  slotIndex: number;
  person: FamilyTreePerson | null;
};

export type LayoutPoint = {
  x: number;
  y: number;
};

export type LayoutNode = {
  key: string;
  generation: number;
  slotIndex: number;
  person: FamilyTreePerson | null;
  x: number;
  y: number;
  width: number;
  height: number;
  /** Kotva pro kořenové linie (spodek karty). */
  anchorBottom: LayoutPoint;
  /** Kotva pro kořenové linie (vršek karty). */
  anchorTop: LayoutPoint;
};

export type LayoutEdge = {
  id: string;
  fromKey: string;
  toKey: string;
  /** Dítě → rodič */
  child: LayoutPoint;
  parent: LayoutPoint;
  generation: number;
  path: string;
  strokeWidth: number;
};

export type TreeLayoutResult = {
  nodes: LayoutNode[];
  edges: LayoutEdge[];
  maxGeneration: number;
  cardWidth: number;
  cardHeight: number;
};

export const FAMILY_TREE_CANVAS = {
  width: 1500,
  height: 1000,
  /** Pozadí — v repu je PNG (template.jpg není); viewBox zůstává 1500×1000. */
  background: "/assets/template.png",
  rootX: 750,
  rootY: 220,
  firstGenY: 290,
  lastGenY: 920,
  marginX: 80,
  usableWidth: 1340,
} as const;
