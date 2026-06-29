export type TreeTemplateId = "roots" | "crown";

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
  layoutDirection: "down" | "up";
  palette: TreeTemplatePalette;
};

export const TREE_TEMPLATES: Record<TreeTemplateId, TreeTemplateConfig> = {
  roots: {
    id: "roots",
    label: "Do kořenů",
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
    label: "Do koruny",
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
};

export const DEFAULT_TREE_TEMPLATE: TreeTemplateId = "roots";

export const TREE_TEMPLATE_LIST = Object.values(TREE_TEMPLATES);
