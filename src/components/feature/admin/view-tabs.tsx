import Link from "next/link";
import { clsx } from "clsx";

export interface ViewTab {
  value: string;
  label: string;
}

/** Pestañas por link (?ver=): la primera es la vista por defecto. */
export function ViewTabs({ tabs, active, basePath }: { tabs: ViewTab[]; active: string; basePath: string }) {
  return (
    <nav aria-label="Qué mostrar" className="flex gap-1 border-b border-ink-200">
      {tabs.map((tab, i) => (
        <Link
          key={tab.value}
          href={i === 0 ? basePath : `${basePath}?ver=${tab.value}`}
          aria-current={active === tab.value ? "page" : undefined}
          className={clsx(
            "whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition-colors",
            active === tab.value
              ? "border-brand-600 text-brand-700"
              : "border-transparent text-ink-500 hover:text-ink-800"
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
