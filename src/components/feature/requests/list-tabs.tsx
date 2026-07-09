import Link from "next/link";
import { clsx } from "clsx";
import type { ListTab } from "@/lib/job-request-status";

const TABS: Array<{ value: ListTab; label: string }> = [
  { value: "todas", label: "Todas" },
  { value: "activas", label: "Activas" },
  { value: "finalizadas", label: "Finalizadas" },
  { value: "canceladas", label: "Canceladas" },
];

/** Tabs como links (?tab=): server-friendly, back-friendly, cero JS. */
export function RequestListTabs({
  active,
  basePath,
  hide = [],
}: {
  active: ListTab;
  basePath: string;
  hide?: ListTab[];
}) {
  return (
    <nav aria-label="Filtrar por estado" className="flex gap-1 overflow-x-auto border-b border-ink-200">
      {TABS.filter((t) => !hide.includes(t.value)).map((tab) => (
        <Link
          key={tab.value}
          href={tab.value === "todas" ? basePath : `${basePath}?tab=${tab.value}`}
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

export { parseListTab } from "@/lib/job-request-status";
