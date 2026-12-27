import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft, MessageCircle } from "lucide-react";
import { requireProProfile } from "@/server/auth/guards";
import { getOwnProfile } from "@/server/data/pro-profile";
import { getSiteUrl } from "@/server/site-url";
import { whatsappShareUrl } from "@/lib/share";
import { Cartel } from "@/components/feature/cartel/cartel";
import { CodigoQR } from "@/components/feature/cartel/codigo-qr";
import { PortonHeader } from "@/components/layout/porton-header";
import { buttonStyles } from "@/components/ui/button";
import { PrintButton } from "@/components/ui/print-button";

export const metadata: Metadata = { title: "Mi cartel para imprimir" };

export default async function CartelPage() {
  const ctx = await requireProProfile();
  if (!ctx.onboardingCompleted) redirect("/pro/onboarding");
  const [profile, siteUrl] = await Promise.all([getOwnProfile(ctx.profileId), getSiteUrl()]);
  const profileUrl = `${siteUrl}/profesionales/${profile.slug}`;

  return (
    <div className="space-y-6 print:space-y-0">
      <div className="print:hidden">
        <PortonHeader>
          <Link href="/pro/perfil" className="-ml-1 inline-flex min-h-11 items-center gap-1 font-semibold">
            <ChevronLeft aria-hidden className="size-5" /> Mi perfil
          </Link>
          <h1 className="mt-1 font-display text-3xl leading-[1.1] sm:text-4xl">Tu cartel, para colgar</h1>
          <p className="mt-2 max-w-[48ch] text-lg">
            Pegalo en tu local, en la camioneta o en el almacén. Quien lo escanea con el celular llega a tu
            perfil y te pide precio.
          </p>
        </PortonHeader>
      </div>

      <div className="flex flex-wrap gap-3 print:hidden">
        <PrintButton>Imprimir</PrintButton>
        <a
          href={whatsappShareUrl(profile.businessName, profileUrl)}
          target="_blank"
          rel="noreferrer"
          className={buttonStyles({ variant: "secondary", size: "lg" })}
          data-testid="compartir-whatsapp"
        >
          <MessageCircle aria-hidden className="size-5" /> Mandar por WhatsApp
        </a>
      </div>

      {/* La hoja: es lo único que sale impreso */}
      <section
        aria-label="Vista previa de la hoja"
        className="mx-auto max-w-lg rounded-sm bg-white p-6 text-center text-ink-900 shadow-raised sm:mx-0 sm:p-10 print:mx-auto print:max-w-none print:p-0 print:shadow-none"
        data-testid="hoja"
      >
        <Cartel pro={profile.sign} className="block h-auto w-full" />
        <p className="mt-4 font-display text-2xl leading-tight sm:text-3xl print:mt-8 print:text-5xl">
          Escaneá y pedime precio
        </p>
        <CodigoQR
          value={profileUrl}
          label={`Código QR del perfil de ${profile.businessName}`}
          className="mx-auto mt-2 block w-52 print:mt-4 print:w-[85mm]"
        />
        <p className="text-sm break-all text-ink-600 print:text-lg">
          {profileUrl.replace(/^https?:\/\//, "")}
        </p>
      </section>
    </div>
  );
}
