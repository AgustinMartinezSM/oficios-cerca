import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardList, Search } from "lucide-react";
import { requireRoleOrRedirect } from "@/server/auth/guards";
import { getClientRequests } from "@/server/data/job-requests";
import { ClientRequestEntryCard } from "@/components/feature/requests/client-request-entry-card";
import { groupClientRequests } from "@/lib/job-request-group";
import { RequestListTabs, parseListTab } from "@/components/feature/requests/list-tabs";
import { EmptyState } from "@/components/ui/empty-state";
import { Flash } from "@/components/ui/flash";
import { buttonStyles } from "@/components/ui/button";

export const metadata: Metadata = { title: "Mis pedidos" };

export default async function ClienteSolicitudesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireRoleOrRedirect("CLIENTE");
  const params = await searchParams;
  const tab = parseListTab(params.tab);
  const entries = groupClientRequests(await getClientRequests(user.id, tab));

  return (
    <div className="max-w-3xl space-y-4">
      <div>
        <h1 className="font-display text-3xl text-ink-900">Mis pedidos</h1>
        <p className="mt-1 text-ink-600">
          Todo lo que pediste, quién te respondió y cuánto sale.
        </p>
      </div>

      {params.cancelada === "1" && (
        <Flash>Pedido cancelado. El profesional ya no lo ve.</Flash>
      )}

      <RequestListTabs active={tab} basePath="/cliente/solicitudes" />

      {entries.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={tab === "todas" ? "Todavía no pediste ningún presupuesto." : "No tenés pedidos acá."}
          description="Buscá un profesional en tu ciudad y pedile presupuesto gratis: llega directo a su panel."
          action={
            <Link href="/buscar" className={buttonStyles()}>
              <Search aria-hidden className="size-4" /> Buscar profesionales
            </Link>
          }
        />
      ) : (
        <ul className="space-y-3">
          {entries.map((entry) => (
            <li key={entry.kind === "group" ? entry.groupId : entry.request.id}>
              <ClientRequestEntryCard entry={entry} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
