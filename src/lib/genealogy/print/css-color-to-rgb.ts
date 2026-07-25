const MODERN_COLOR_RE = /\b(?:lab|lch|oklab|oklch|color)\s*\(/i;

let colorCanvas: HTMLCanvasElement | null = null;

function getColorContext(): CanvasRenderingContext2D {
  if (!colorCanvas) {
    colorCanvas = document.createElement("canvas");
    colorCanvas.width = 1;
    colorCanvas.height = 1;
  }

  const context = colorCanvas.getContext("2d");

  if (!context) {
    throw new Error("Canvas 2D context is not available.");
  }

  return context;
}

function isRgbLike(color: string): boolean {
  return (
    color.startsWith("#") ||
    color.startsWith("rgb(") ||
    color.startsWith("rgba(")
  );
}

/**
 * Převede CSS barvu na rgb/rgba. Nikdy nevrátí lab/oklch — html2canvas je neumí.
 */
export function cssColorToRgb(color: string, fallback = "#000000"): string {
  const trimmed = color.trim();

  if (
    !trimmed ||
    trimmed === "transparent" ||
    trimmed === "currentcolor" ||
    trimmed === "inherit" ||
    trimmed === "initial" ||
    trimmed === "unset"
  ) {
    return trimmed;
  }

  if (isRgbLike(trimmed) && !MODERN_COLOR_RE.test(trimmed)) {
    return trimmed;
  }

  const context = getColorContext();

  try {
    context.fillStyle = "#000000";
    context.fillStyle = trimmed;
    const fromCanvas = context.fillStyle;

    if (
      typeof fromCanvas === "string" &&
      fromCanvas.length > 0 &&
      !MODERN_COLOR_RE.test(fromCanvas)
    ) {
      return fromCanvas;
    }
  } catch {
    // try element probe below
  }

  const probe = document.createElement("div");
  probe.style.setProperty("position", "absolute");
  probe.style.setProperty("visibility", "hidden");
  probe.style.setProperty("pointer-events", "none");
  probe.style.setProperty("color", trimmed);
  document.body.appendChild(probe);

  const fromComputed = getComputedStyle(probe).color;
  document.body.removeChild(probe);

  if (fromComputed && !MODERN_COLOR_RE.test(fromComputed)) {
    return fromComputed;
  }

  return fallback;
}

export function containsModernColor(value: string): boolean {
  return MODERN_COLOR_RE.test(value);
}
