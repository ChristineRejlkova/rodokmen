export const CANVAS_PADDING_PX = 5000;

export function personCardDomId(personId: string): string {
  return `person-card-${personId.replace(/[^a-zA-Z0-9_-]/g, "_")}`;
}
