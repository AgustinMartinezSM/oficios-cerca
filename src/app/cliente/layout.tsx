import { requireRoleOrRedirect } from "@/server/auth/guards";
import { Navbar } from "@/components/layout/navbar";
import { DashboardNav } from "@/components/layout/dashboard-nav";

const NAV = [
  { href: "/cliente", label: "Inicio", icon: "house" },
  { href: "/cliente/solicitudes", label: "Solicitudes", icon: "clipboard-list" },
  { href: "/cliente/favoritos", label: "Favoritos", icon: "heart" },
  { href: "/cliente/resenas", label: "Reseñas", icon: "star" },
  { href: "/cliente/perfil", label: "Perfil", icon: "user" },
];

export default async function ClienteLayout({ children }: { children: React.ReactNode }) {
  // Capa 2 de defensa (además del middleware): guard real con DB.
  await requireRoleOrRedirect("CLIENTE");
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
