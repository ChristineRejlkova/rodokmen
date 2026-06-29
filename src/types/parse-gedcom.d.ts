declare module "parse-gedcom" {
  type GedcomNode = {
    type: string;
    data: Record<string, string | string[] | undefined>;
    children: GedcomNode[];
  };

  export function parse(input: string): GedcomNode;
  export function compact(input: GedcomNode): GedcomNode;
}
