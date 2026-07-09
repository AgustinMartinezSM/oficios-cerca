import Link from "next/link";
import { Compass } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonStyles } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md items-center px-4">
      <EmptyState
        icon={Compass}
        title="No encontramos esta página."
        description="Puede que el enlace esté vencido o mal escrito."
        action={
          <Link href="/" className={buttonStyles()}>
            Ir al inicio
          </Link>
        }
      />
    </div>
  );
}
