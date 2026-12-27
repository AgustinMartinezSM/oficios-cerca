import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { clsx } from "clsx";
import { requireRoleOrRedirect } from "@/server/auth/guards";
import { getComparison } from "@/server/data/job-requests";
import { cancelarGrupo } from "@/server/actions/job-requests";
import { CompareCard } from "@/components/feature/quotes/compare-card";
import { PortonHeader } from "@/components/layout/porton-header";
import { ConfirmForm } from "@/components/ui/confirm-form";
import { Flash } from "@/components/ui/flash";
import { lowestPrice } from "@/lib/job-request-group";
import { formatMoney, formatRelativeDate } from "@/lib/format";
import type { ComparisonOptionDTO } from "@/types/dto";

export const metadata: Metadata = { title: "Comparar presupuestos" };

const isLive = (o: ComparisonOptionDTO) => o.status === "COTIZADA" && o.quote?.status === "ENVIADA";
const isOpen = (o: ComparisonOptionDTO) => o.status === "ABIERTA" || o.status === "COTIZADA";
const isChosen = (o: ComparisonOptionDTO) => !isOpen(o) && o.status !== "CANCELADA";

/** Primero el elegido, después los que se pueden aceptar (del más barato al más caro) y el resto. */
function sortOptions(options: ComparisonOptionDTO[]): ComparisonOptionDTO[] {
  const rank = (o: ComparisonOptionDTO) => (isChosen(o) ? 0 : isLive(o) ? 1 : o.quote ? 2 : 3);
  return [...options].sort((a, b) => rank(a) - rank(b) || (a.quote?.price ?? 0) - (b.quote?.price ?? 0));
}

export default async function CompararPage({
  params,
  searchParams,
}: {
  params: Promise<{ grupo: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireRoleOrRedirect("CLIENTE");
  const { grupo } = await params;
  const sp = await searchParams;
  const comparison = await getComparison(grupo, user.id);
  if (!comparison) notFound();

  const options = sortOptions(comparison.options);
  const chosen = options.find(isChosen);
  const live = options.filter(isLive);
  const lowest = lowestPrice(live.map((o) => o.quote!.price));
  const open = options.filter(isOpen);

  return (
    <div className="space-y-6">
      <PortonHeader>
        <Link href="/cliente/solicitudes" className="-ml-1 inline-flex min-h-11 items-center gap-1 font-semibold">
          <ChevronLeft aria-hidden className="size-5" /> Mis pedidos
        </Link>
        <h1 className="mt-1 font-display text-3xl leading-[1.1] text-balance">{comparison.title}</h1>
        <p className="mt-2">
          {comparison.categoryName} en {comparison.cityName}, pedido {formatRelativeDate(comparison.createdAt)}.{" "}
          <strong role="status" data-testid="comparar-resumen">
            {chosen
              ? `Elegiste a ${chosen.professional.businessName}. Coordiná los detalles por mensajes.`
              : open.length === 0
                ? "Este pedido ya está cerrado."
                : live.length === 0
                  ? "Todavía no hay presupuestos para comparar."
                  : live.length === options.length
                    ? `${options.length === 2 ? "Los dos" : "Los tres"} ya te pasaron su precio.`
                    : `${live.length} de ${options.length} ya te ${live.length === 1 ? "pasó" : "pasaron"} su precio.`}
          </strong>
        </p>
        <details className="mt-1">
          <summary className="inline-flex min-h-11 cursor-pointer items-center underline underline-offset-4">
            Ver lo que pediste
          </summary>
          <p className="max-w-2xl whitespace-pre-wrap leading-relaxed">{comparison.description}</p>
        </details>
      </PortonHeader>

      {sp.creada === "1" && live.length === 0 && open.length > 0 && (
        <Flash>
          ¡Listo! Tu pedido les llegó a {options.length} profesionales. Cuando respondan, los comparás acá.
        </Flash>
      )}

      {/* En el celular las tarjetas van una abajo de la otra: esto las pone lado a lado */}
      {!chosen && live.length > 1 && (
        <table className="w-full text-[15px] lg:hidden" data-testid="comparar-vistazo">
          <caption className="sr-only">Precio y fecha de cada presupuesto</caption>
          <thead>
            <tr className="border-b border-ink-300 text-left text-sm text-ink-600">
              <th scope="col" className="pb-1.5 font-medium">Profesional</th>
              <th scope="col" className="px-3 pb-1.5 text-right font-medium">Precio</th>
              <th scope="col" className="pb-1.5 font-medium">Puede ir</th>
            </tr>
          </thead>
          <tbody>
            {live.map((o) => (
              <tr key={o.requestId} className="border-b border-ink-200 align-top">
                <th scope="row" className="py-2.5 text-left font-semibold">
                  <a href={`#${o.requestId}`} className="text-brand-700 underline underline-offset-2">
                    {o.professional.businessName}
                  </a>
                </th>
                <td className="whitespace-nowrap px-3 py-2.5 text-right font-display text-ink-900">
                  {formatMoney(o.quote!.price)}
                </td>
                <td className="py-2.5 text-ink-600">{o.quote!.availability}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* Las filas de las tarjetas se alinean entre sí (subgrid) para comparar de un vistazo */}
      <ul
        className={clsx(
          "grid gap-x-7 gap-y-12 lg:gap-y-0",
          options.length === 2 ? "lg:max-w-2xl lg:grid-cols-2" : "lg:grid-cols-3"
        )}
      >
        {options.map((o) => (
          <CompareCard
            key={o.requestId}
            option={o}
            chosen={o === chosen}
            canAccept={!chosen && isLive(o)}
            lowest={isLive(o) && o.quote!.price === lowest}
            closesOthers={open.length > 1}
          />
        ))}
      </ul>

      {open.length > 0 && !chosen && (
        <div className="border-t border-ink-200 pt-4">
          <ConfirmForm
            action={cancelarGrupo}
            hidden={{ groupId: comparison.groupId }}
            trigger={{ label: "Ya no lo necesito", variant: "danger-ghost", testid: "cancelar-grupo" }}
            title="¿Cancelás todo el pedido?"
            description="Ninguno de los profesionales lo va a ver más y los presupuestos quedan sin efecto. Esto no se puede deshacer."
            confirmLabel="Sí, cancelar"
            confirmVariant="danger"
            loadingLabel="Cancelando…"
            field={{ name: "cancelReason", label: "¿Por qué? (opcional)", placeholder: "Ej.: Ya lo resolví de otra forma." }}
          />
        </div>
      )}
    </div>
  );
}
