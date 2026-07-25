"use client";

import type { TreeTemplateId } from "@/lib/genealogy/tree-templates";
import { TREE_TEMPLATE_LIST } from "@/lib/genealogy/tree-templates";

type TemplateSwitcherProps = {
  value: TreeTemplateId;
  onChange: (template: TreeTemplateId) => void;
};

export function TemplateSwitcher({ value, onChange }: TemplateSwitcherProps) {
  return (
    <div className="inline-flex w-full flex-col gap-1.5 sm:w-auto">
      <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
        Režim stromu
      </span>
      <div
        className="inline-flex flex-wrap rounded-lg border border-slate-200 bg-slate-100 p-1"
        role="group"
        aria-label="Režim vykreslení rodokmenu"
      >
        {TREE_TEMPLATE_LIST.map((template) => {
          const isActive = value === template.id;

          return (
            <button
              key={template.id}
              type="button"
              aria-pressed={isActive}
              title={template.description}
              onClick={() => onChange(template.id)}
              className={[
                "rounded-md px-2.5 py-2 text-sm font-medium transition sm:px-3",
                isActive
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900",
              ].join(" ")}
            >
              {template.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
