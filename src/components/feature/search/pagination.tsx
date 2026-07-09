import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { buildSearchQuery, type SearchFilters } from "@/lib/search";

export function SearchPagination({ filters, totalPages }: { filters: SearchFilters; totalPages: number }) {
  if (totalPages <= 1) return null;
  const page = Math.min(filters.pagina, totalPages);
  return (
    <nav aria-label="Paginación" className="flex items-center justify-center gap-3 pt-2">
      {page > 1 ? (
        <Link
          href={`/buscar${buildSearchQuery(filters, { pagina: page - 1 })}`}
          className={buttonStyles({ variant: "secondary", size: "sm" })}
        >
          <ChevronLeft aria-hidden className="size-4" /> Anterior
        </Link>
      ) : (
        <span aria-hidden className={buttonStyles({ variant: "secondary", size: "sm", className: "invisible" })}>
          Anterior
        </span>
      )}
      <span className="text-sm text-ink-600">
        Página {page} de {totalPages}
      </span>
      {page < totalPages ? (
        <Link
          href={`/buscar${buildSearchQuery(filters, { pagina: page + 1 })}`}
          className={buttonStyles({ variant: "secondary", size: "sm" })}
        >
          Siguiente <ChevronRight aria-hidden className="size-4" />
        </Link>
      ) : (
        <span aria-hidden className={buttonStyles({ variant: "secondary", size: "sm", className: "invisible" })}>
          Siguiente
        </span>
      )}
    </nav>
  );
}
