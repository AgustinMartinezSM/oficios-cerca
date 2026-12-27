import Link from "next/link";
import { AvisoCartel } from "@/components/layout/aviso-cartel";
import { buttonStyles } from "@/components/ui/button";

export default function PerfilNotFound() {
  return (
    <AvisoCartel
      detail="Acá no hay nadie"
      title="Este perfil no está disponible"
      action={
        <Link href="/buscar" className={buttonStyles({ variant: "light", size: "lg" })}>
          Buscar profesionales
        </Link>
      }
    >
      Puede que el enlace esté mal escrito o que el profesional haya dado de baja su cuenta.
    </AvisoCartel>
  );
}
