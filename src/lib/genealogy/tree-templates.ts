export type TreeTemplateId = "roots" | "crown" | "hourglass";

export type TreeTemplatePalette = {
  trunk: string;
  trunkHighlight: string;
  branch: string;
  branchHighlight: string;
  node: string;
  nodeHighlight: string;
  canvas: string;
};

export type TreeTemplateConfig = {
  id: TreeTemplateId;
  label: string;
  shortLabel: string;
  description: string;
  layoutDirection: "down" | "up" | "both";
  palette: TreeTemplatePalette;
};

export const TREE_TEMPLATES: Record<TreeTemplateId, TreeTemplateConfig> = {
  roots: {
    id: "roots",
    label: "Předci",
    shortLabel: "Kořeny",
    description: "Pouze předci — rozrod do kořenů",
    layoutDirection: "down",
    palette: {
      trunk: "#78716c",
      trunkHighlight: "#57534e",
      branch: "#a8a29e",
      branchHighlight: "#92400e",
      node: "#d6d3d1",
      nodeHighlight: "#f59e0b",
      canvas: "#fafaf9",
    },
  },
  crown: {
    id: "crown",
    label: "Potomci",
    shortLabel: "Koruna",
    description: "Pouze potomci — vývod do koruny",
    layoutDirection: "up",
    palette: {
      trunk: "#65a30d",
      trunkHighlight: "#3f6212",
      branch: "#84cc16",
      branchHighlight: "#15803d",
      node: "#bbf7d0",
      nodeHighlight: "#22c55e",
      canvas: "#f7fee7",
    },
  },
  hourglass: {
    id: "hourglass",
    label: "Hodinové sklo",
    shortLabel: "Obousměrně",
    description: "Kompletní rodokmen — předci dolů i potomci nahoru",
    layoutDirection: "both",
    palette: {
      trunk: "#92400e",
      trunkHighlight: "#78350f",
      branch: "#b45309",
      branchHighlight: "#d97706",
      node: "#fde68a",
      nodeHighlight: "#f59e0b",
      canvas: "#fffbeb",
    },
  },
};

export const DEFAULT_TREE_TEMPLATE: TreeTemplateId = "hourglass";

export const TREE_TEMPLATE_LIST = Object.values(TREE_TEMPLATES);

export function isAncestorTemplate(template: TreeTemplateId): boolean {
  return template === "roots";
}

export function isDescendantTemplate(template: TreeTemplateId): boolean {
  return template === "crown";
}

export function isHourglassTemplate(template: TreeTemplateId): boolean {
  return template === "hourglass";
}
