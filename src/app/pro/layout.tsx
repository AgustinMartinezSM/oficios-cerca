import { requireRoleOrRedirect } from "@/server/auth/guards";
import { Navbar } from "@/components/layout/navbar";
import { DashboardNav } from "@/components/layout/dashboard-nav";

const NAV = [
  { href: "/pro", label: "Inicio", icon: "house" },
  { href: "/pro/solicitudes", label: "Solicitudes", icon: "inbox" },
  { href: "/pro/perfil", label: "Mi perfil", icon: "id-card" },
];

export default async function ProLayout({ children }: { children: React.ReactNode }) {
  await requireRoleOrRedirect("PROFESIONAL");
  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar />
      <div className="mx-auto flex w-full max-w-5xl flex-1 gap-6 px-4 py-6 pb-20 sm:px-6 md:pb-6">
        <DashboardNav items={NAV} />
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
