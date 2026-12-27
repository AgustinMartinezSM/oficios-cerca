import { requireRoleOrRedirect } from "@/server/auth/guards";
import { getAdminCounts } from "@/server/data/admin";
import { Navbar } from "@/components/layout/navbar";
import { DashboardNav } from "@/components/layout/dashboard-nav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireRoleOrRedirect("ADMIN");
  const counts = await getAdminCounts();
  const nav = [
    { href: "/admin", label: "Hoy", icon: "house" },
    { href: "/admin/verificaciones", label: "Verificar", icon: "badge-check", count: counts.verificaciones },
    { href: "/admin/reportes", label: "Reportes", icon: "flag", count: counts.reportes },
    { href: "/admin/resenas", label: "Reseñas", icon: "star" },
  ];
  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar />
      <div className="mx-auto flex w-full max-w-5xl flex-1 gap-6 px-4 py-6 pb-20 sm:px-6 md:pb-6">
        <DashboardNav items={nav} />
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
