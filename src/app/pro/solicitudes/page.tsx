import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Inbox } from "lucide-react";
import { requireProProfile } from "@/server/auth/guards";
import { getProRequests } from "@/server/data/job-requests";
import { JobRequestCard } from "@/components/feature/requests/job-request-card";
import { RequestListTabs, parseListTab } from "@/components/feature/requests/list-tabs";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonStyles } from "@/components/ui/button";

export const metadata: Metadata = { title: "Solicitudes recibidas" };

export default async function ProSolicitudesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireProProfile();
  if (!ctx.onboardingCompleted) redirect("/pro/onboarding");
  const params = await searchParams;
  const tab = parseListTab(params.tab);
  const requests = await getProRequests(ctx.profileId, ctx.user.id, tab);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-ink-900">Solicitudes recibidas</h1>
        <p className="mt-1 text-sm text-ink-500">
          Clientes que te pidieron presupuesto. Respondé rápido: mejora tu reputación.
        </p>
      </div>

      <RequestListTabs active={tab} basePath="/pro/solicitudes" hide={["canceladas"]} />

      {requests.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="Todavía no recibiste solicitudes."
          description="Cuando un cliente te contacte, las vas a ver acá. Un perfil completo y verificado aparece mejor en las búsquedas."
          action={
            <Link href="/pro/perfil" className={buttonStyles({ variant: "secondary" })}>
              Mejorar mi perfil
            </Link>
          }
        />
      ) : (
        <ul className="space-y-3">
          {requests.map((r) => (
            <li key={r.id}>
              <JobRequestCard request={r} href={`/pro/solicitudes/${r.id}`} viewer="pro" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
