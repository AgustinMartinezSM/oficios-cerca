"use client";

// Navegación de dashboards: bottom-nav en mobile (≥44px táctiles) + sidebar en desktop.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";
import {
  BadgeCheck,
  ClipboardList,
  Flag,
  Heart,
  House,
  IdCard,
  Inbox,
  Star,
  User,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: string;
  /** Pendientes por atender: se muestra solo si hay */
  count?: number;
}

const ICONS: Record<string, LucideIcon> = {
  house: House,
  "clipboard-list": ClipboardList,
  heart: Heart,
  user: User,
  inbox: Inbox,
  "id-card": IdCard,
  star: Star,
  "badge-check": BadgeCheck,
  flag: Flag,
};

function PendingCount({ count, className }: { count?: number; className?: string }) {
  if (!count) return null;
  return (
    <span
      className={clsx(
        "tabular min-w-5 rounded-full bg-brand-600 px-1.5 text-center text-[11px] font-bold leading-5 text-white",
        className
      )}
    >
      {count > 99 ? "99+" : count}
      <span className="sr-only"> sin revisar</span>
    </span>
  );
}

export function DashboardNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === pathname || (href.split("/").length > 2 && pathname.startsWith(`${href}/`));

  return (
    <>
      {/* Mobile: bottom-nav fija */}
      <nav
        aria-label="Secciones"
        className="print:hidden fixed inset-x-0 bottom-0 z-30 flex border-t border-ink-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm md:hidden"
      >
        {items.map((item) => {
          const Icon = ICONS[item.icon] ?? House;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={clsx(
                "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium",
                active ? "text-brand-600" : "text-ink-600"
              )}
            >
              <span className="relative">
                <Icon aria-hidden className={clsx("size-5", active && "fill-brand-50")} />
                <PendingCount count={item.count} className="absolute -right-3.5 -top-1.5" />
              </span>
              {item.label}
            </Link>
          );
        })}
      </nav>
      {/* Desktop: sidebar */}
      <nav aria-label="Secciones" className="hidden w-56 shrink-0 md:block print:hidden">
        <ul className="sticky top-20 space-y-1">
          {items.map((item) => {
            const Icon = ICONS[item.icon] ?? House;
            const active = isActive(item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={clsx(
                    "flex min-h-11 items-center gap-2.5 rounded-lg px-3 text-sm font-medium",
                    active ? "bg-brand-50 text-brand-700" : "text-ink-600 hover:bg-ink-100"
                  )}
                >
                  <Icon aria-hidden className="size-4.5" />
                  {item.label}
                  <PendingCount count={item.count} className="ml-auto" />
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
