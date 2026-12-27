import Link from "next/link";
import { AvisoCartel } from "@/components/layout/aviso-cartel";
import { buttonStyles } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main>
      <AvisoCartel
        className="min-h-dvh"
        detail="Acá no hay nadie"
        title="No encontramos esta página"
        action={
          <Link href="/" className={buttonStyles({ variant: "light", size: "lg" })}>
            Ir al inicio
          </Link>
        }
      >
        Puede que el enlace esté vencido o mal escrito.
      </AvisoCartel>
    </main>
  );
}
