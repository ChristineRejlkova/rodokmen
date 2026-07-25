import { cssColorToRgb, containsModernColor } from "./css-color-to-rgb";

const LAYOUT_PROPS = [
  "position",
  "inset",
  "left",
  "top",
  "right",
  "bottom",
  "width",
  "height",
  "min-width",
  "min-height",
  "max-width",
  "max-height",
  "transform",
  "transform-origin",
  "display",
  "flex-direction",
  "align-items",
  "justify-content",
  "flex-wrap",
  "gap",
  "overflow",
  "overflow-wrap",
  "z-index",
  "opacity",
  "visibility",
  "text-align",
  "white-space",
  "padding",
  "padding-top",
  "padding-right",
  "padding-bottom",
  "padding-left",
  "margin",
  "border-width",
  "border-style",
  "border-top-width",
  "border-right-width",
  "border-bottom-width",
  "border-left-width",
  "border-top-style",
  "border-right-style",
  "border-bottom-style",
  "border-left-style",
  "border-radius",
  "border-top-left-radius",
  "border-top-right-radius",
  "border-bottom-right-radius",
  "border-bottom-left-radius",
  "box-sizing",
  "object-fit",
  "pointer-events",
  "writing-mode",
] as const;

const COLOR_PROPS = [
  "color",
  "background-color",
  "border-top-color",
  "border-right-color",
  "border-bottom-color",
  "border-left-color",
  "outline-color",
  "text-decoration-color",
  "-webkit-text-stroke-color",
  "caret-color",
] as const;

type StylableElement = HTMLElement | SVGElement;

type ElementBackup = {
  style: string;
  className: string;
};

function isStylableElement(element: Element): element is StylableElement {
  return element instanceof HTMLElement || element instanceof SVGElement;
}

export function collectStylableElements(root: Element): StylableElement[] {
  const elements: StylableElement[] = [];

  if (isStylableElement(root)) {
    elements.push(root);
  }

  root.querySelectorAll("*").forEach((element) => {
    if (isStylableElement(element)) {
      elements.push(element);
    }
  });

  return elements;
}

function readClassName(element: Element): string {
  return element.getAttribute("class") ?? "";
}

function writeClassName(element: Element, className: string): void {
  if (className) {
    element.setAttribute("class", className);
    return;
  }

  element.removeAttribute("class");
}

function readInlineStyle(element: StylableElement): string {
  return element.getAttribute("style") ?? "";
}

function writeInlineStyle(element: StylableElement, style: string): void {
  if (style) {
    element.setAttribute("style", style);
    return;
  }

  element.removeAttribute("style");
}

function sanitizeCSSValue(property: string, value: string): string {
  if (!value) {
    return value;
  }

  if ((COLOR_PROPS as readonly string[]).includes(property)) {
    return cssColorToRgb(value);
  }

  if (
    (property === "box-shadow" || property === "text-shadow") &&
    containsModernColor(value)
  ) {
    return value.replace(
      /(?:lab|lch|oklab|oklch|color)\([^)]*\)/gi,
      (match) => cssColorToRgb(match),
    );
  }

  return value;
}

/**
 * Zapíše layout + barvy jako inline rgb a odstraní třídy.
 * Volat v dokumentu, kde probíhá snímek (izolovaný iframe).
 */
export function prepareExportRootForHtml2Canvas(root: Element): () => void {
  const backups = new Map<StylableElement, ElementBackup>();

  for (const element of collectStylableElements(root)) {
    backups.set(element, {
      style: readInlineStyle(element),
      className: readClassName(element),
    });

    const computed = getComputedStyle(element);

    for (const property of LAYOUT_PROPS) {
      const value = computed.getPropertyValue(property);

      if (!value || value === "none" || value === "auto" || value === "normal") {
        continue;
      }

      element.style.setProperty(property, value);
    }

    for (const property of COLOR_PROPS) {
      const value = computed.getPropertyValue(property);

      if (!value) {
        continue;
      }

      element.style.setProperty(property, sanitizeCSSValue(property, value));
    }

    element.removeAttribute("class");
  }

  return () => {
    for (const [element, backup] of backups) {
      writeInlineStyle(element, backup.style);
      writeClassName(element, backup.className);
    }
  };
}

export function stripStylesheetsFromClone(clonedDocument: Document): void {
  clonedDocument
    .querySelectorAll('style, link[rel="stylesheet"]')
    .forEach((node) => node.remove());
}

export function stripClassesFromClone(root: Element): void {
  for (const element of collectStylableElements(root)) {
    element.removeAttribute("class");
  }
}

/** Poslední krok před parsováním html2canvas — vynutí rgb v klonu. */
export function sanitizeCloneForHtml2Canvas(
  clonedDocument: Document,
  clonedRoot: Element,
): void {
  stripStylesheetsFromClone(clonedDocument);
  stripClassesFromClone(clonedRoot);

  const view = clonedDocument.defaultView;

  if (!view) {
    return;
  }

  for (const element of collectStylableElements(clonedRoot)) {
    const computed = view.getComputedStyle(element);

    for (const property of COLOR_PROPS) {
      const value = computed.getPropertyValue(property);

      if (!value) {
        continue;
      }

      element.style.setProperty(property, cssColorToRgb(value));
    }
  }
}

export { cssColorToRgb } from "./css-color-to-rgb";
