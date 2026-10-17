"use client";

import { Loader2 } from "lucide-react";

type RodokmenSvgPreviewViewProps = {
  svgMarkup: string | null;
  isLoading?: boolean;
  error?: string | null;
  className?: string;
};

/**
 * Náhled SVG rodokmenu.
 * Markup se vkládá inline (ne přes <img>), aby se načetlo pozadí šablony.
 */
export function RodokmenSvgPreviewView({
  svgMarkup,
  isLoading = false,
  error = null,
  className = "",
}: RodokmenSvgPreviewViewProps) {
  return (
    <div
      className={[
        "relative flex h-full w-full items-center justify-center overflow-hidden bg-[#E8E4DE]",
        className,
      ].join(" ")}
    >
      {svgMarkup ? (
        <div
          className="flex h-full w-full items-center justify-center [&>svg]:max-h-full [&>svg]:max-w-full [&>svg]:h-auto [&>svg]:w-auto"
          dangerouslySetInnerHTML={{ __html: svgMarkup }}
        />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/assets/sablona_rodokmen_2.svg"
          alt="Šablona rodokmenu"
          className="max-h-full max-w-full object-contain opacity-70"
          draggable={false}
        />
      )}

      {isLoading ? (
        <div className="absolute inset-0 flex items-center justify-center bg-[#E8E4DE]/55">
          <div className="inline-flex items-center gap-2 rounded-lg bg-white/90 px-3 py-2 text-sm text-slate-700 shadow-sm ring-1 ring-slate-200">
            <Loader2 className="h-4 w-4 animate-spin" />
            Vyplňuji SVG šablonu…
          </div>
        </div>
      ) : null}

      {error ? (
        <div className="absolute bottom-3 left-3 right-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-100">
          {error}
        </div>
      ) : null}
    </div>
  );
}
