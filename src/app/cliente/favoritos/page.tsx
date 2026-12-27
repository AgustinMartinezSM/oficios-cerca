import type { Metadata } from "next";
import Link from "next/link";
import { Heart } from "lucide-react";
import { requireRoleOrRedirect } from "@/server/auth/guards";
import { getFavorites } from "@/server/data/favorites";
import { ProfessionalCard } from "@/components/feature/professionals/professional-card";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonStyles } from "@/components/ui/button";

export const metadata: Metadata = { title: "Mis favoritos" };

export default async function FavoritosPage() {
  const user = await requireRoleOrRedirect("CLIENTE");
  const favorites = await getFavorites(user.id);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-3xl">Mis favoritos</h1>
        <p className="mt-1 text-sm text-ink-500">
          Los profesionales que guardaste para tener a mano.
        </p>
      </div>

      {favorites.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Todavía no guardaste favoritos."
          description="Tocá el corazón en el perfil de un profesional para tenerlo siempre a mano."
          action={
            <Link href="/buscar" className={buttonStyles()}>
              Explorar profesionales
            </Link>
          }
        />
      ) : (
        <ul className="grid gap-x-9 gap-y-10 sm:grid-cols-2">
          {favorites.map((pro) => (
            <li key={pro.slug}>
              <ProfessionalCard pro={pro} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
