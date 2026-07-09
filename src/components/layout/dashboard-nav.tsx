"use client";

// Navegación de dashboards: bottom-nav en mobile (≥44px táctiles) + sidebar en desktop.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";
import {
  ClipboardList,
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
}

const ICONS: Record<string, LucideIcon> = {
  house: House,
  "clipboard-list": ClipboardList,
  heart: Heart,
  user: User,
  inbox: Inbox,
  "id-card": IdCard,
  star: Star,
};

export function DashboardNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === pathname || (href.split("/").length > 2 && pathname.startsWith(`${href}/`));

  return (
    <>
      {/* Mobile: bottom-nav fija */}
      <nav
        aria-label="Secciones"
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-ink-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm md:hidden"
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
                active ? "text-brand-600" : "text-ink-500"
              )}
            >
              <Icon aria-hidden className={clsx("size-5", active && "fill-brand-50")} />
              {item.label}
            </Link>
          );
        })}
      </nav>
      {/* Desktop: sidebar */}
      <nav aria-label="Secciones" className="hidden w-56 shrink-0 md:block">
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
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
