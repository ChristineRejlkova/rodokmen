"use client";

import {
  DATE_FORMAT_OPTIONS,
  type DateFormatMode,
} from "@/lib/genealogy/format-date";

type DateFormatSwitcherProps = {
  value: DateFormatMode;
  onChange: (mode: DateFormatMode) => void;
};

export function DateFormatSwitcher({
  value,
  onChange,
}: DateFormatSwitcherProps) {
  return (
    <div className="inline-flex w-full flex-col gap-1.5 sm:w-auto">
      <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
        Formát dat
      </span>
      <div
        className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1"
        role="group"
        aria-label="Formát zobrazení datumu"
      >
        {DATE_FORMAT_OPTIONS.map((option) => {
          const isActive = value === option.id;

          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={isActive}
              title={option.example}
              onClick={() => onChange(option.id)}
              className={[
                "rounded-md px-3 py-2 text-sm font-medium transition sm:px-4",
                isActive
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900",
              ].join(" ")}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
