import Link from "next/link";
import { redirect } from "next/navigation";
import { Wordmark } from "@/components/layout/navbar";
import { getSessionUser } from "@/server/auth/guards";
import { HOME_BY_ROLE } from "@/lib/routes";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  // Guard inverso: con sesión activa, login/registro redirigen al panel propio.
  const user = await getSessionUser();
  if (user) redirect(HOME_BY_ROLE[user.role] ?? "/");

  return (
    <div className="flex min-h-dvh flex-col bg-cal">
      <header className="flex h-14 items-center justify-center bg-porton-800 text-cal sobre-color">
        <Link href="/" aria-label="OficiosCerca, ir al inicio">
          <Wordmark className="text-lg" />
        </Link>
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-8">
        {children}
      </main>
    </div>
  );
}
