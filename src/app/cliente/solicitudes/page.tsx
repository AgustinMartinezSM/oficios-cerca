import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardList, Search } from "lucide-react";
import { requireRoleOrRedirect } from "@/server/auth/guards";
import { getClientRequests } from "@/server/data/job-requests";
import { JobRequestCard } from "@/components/feature/requests/job-request-card";
import { RequestListTabs, parseListTab } from "@/components/feature/requests/list-tabs";
import { EmptyState } from "@/components/ui/empty-state";
import { FormAlert } from "@/components/ui/form-alert";
import { buttonStyles } from "@/components/ui/button";

export const metadata: Metadata = { title: "Mis solicitudes" };

export default async function ClienteSolicitudesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireRoleOrRedirect("CLIENTE");
  const params = await searchParams;
  const tab = parseListTab(params.tab);
  const requests = await getClientRequests(user.id, tab);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-ink-900">Mis solicitudes</h1>
        <p className="mt-1 text-sm text-ink-500">
          Acá están todos los presupuestos que pediste, con su estado y las respuestas.
        </p>
      </div>

      {params.cancelada === "1" && (
        <FormAlert kind="success">Solicitud cancelada. El profesional ya no la ve.</FormAlert>
      )}

      <RequestListTabs active={tab} basePath="/cliente/solicitudes" />

      {requests.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={tab === "todas" ? "Todavía no pediste ningún presupuesto." : "No tenés solicitudes acá."}
          description="Buscá un profesional en tu ciudad y pedile presupuesto gratis: llega directo a su panel."
          action={
            <Link href="/buscar" className={buttonStyles()}>
              <Search aria-hidden className="size-4" /> Buscar profesionales
            </Link>
          }
        />
      ) : (
        <ul className="space-y-3">
          {requests.map((r) => (
            <li key={r.id}>
              <JobRequestCard request={r} href={`/cliente/solicitudes/${r.id}`} viewer="cliente" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
