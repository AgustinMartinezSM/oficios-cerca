import { requireRoleOrRedirect } from "@/server/auth/guards";
import { Navbar } from "@/components/layout/navbar";

export default async function ClienteLayout({ children }: { children: React.ReactNode }) {
  // Capa 2 de defensa (además del middleware): guard real con DB.
  await requireRoleOrRedirect("CLIENTE");
  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}
