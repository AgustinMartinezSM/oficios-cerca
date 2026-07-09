import Link from "next/link";
import { UserX } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonStyles } from "@/components/ui/button";

export default function PerfilNotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <EmptyState
        icon={UserX}
        title="Este perfil no existe o ya no está disponible."
        description="Puede que el profesional haya dado de baja su cuenta. Hay muchos otros listos para ayudarte."
        action={
          <Link href="/buscar" className={buttonStyles()}>
            Buscar profesionales
          </Link>
        }
      />
    </div>
  );
}
