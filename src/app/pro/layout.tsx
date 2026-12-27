import { requireRoleOrRedirect } from "@/server/auth/guards";
import { Navbar } from "@/components/layout/navbar";
import { DashboardNav } from "@/components/layout/dashboard-nav";

const NAV = [
  { href: "/pro", label: "Inicio", icon: "house" },
  { href: "/pro/solicitudes", label: "Pedidos", icon: "inbox" },
  { href: "/pro/perfil", label: "Mi perfil", icon: "id-card" },
];

export default async function ProLayout({ children }: { children: React.ReactNode }) {
  await requireRoleOrRedirect("PROFESIONAL");
  return (
    <div className="flex min-h-dvh flex-col print:block print:min-h-0">
      <Navbar />
      <div className="mx-auto flex w-full max-w-6xl flex-1 gap-8 px-4 py-6 pb-20 sm:px-6 md:pb-6 print:p-0">
        <DashboardNav items={NAV} />
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
