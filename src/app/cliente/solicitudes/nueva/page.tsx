import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/server/db";
import { getAlternatives } from "@/server/data/professionals";
import { Avatar } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { MAX_PROS_PER_REQUEST } from "@/lib/job-request-group";
import { SolicitudForm } from "./solicitud-form";

export const metadata: Metadata = { title: "Pedir presupuesto" };

export default async function NuevaSolicitudPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  // Desde la búsqueda pueden venir varios: el primero encabeza y los demás quedan ya marcados.
  const proSlugs = [params.pro ?? []].flat().slice(0, MAX_PROS_PER_REQUEST);

  // La solicitud SIEMPRE va dirigida a un profesional elegido (SPEC §2.2).
  if (proSlugs.length === 0) redirect("/buscar?aviso=elegi-profesional");

  const found = await db.professionalProfile.findMany({
    where: { slug: { in: proSlugs }, onboardingCompleted: true, user: { isActive: true } },
    select: {
      slug: true,
      businessName: true,
      user: { select: { avatarUrl: true } },
      categories: { select: { category: { select: { slug: true, name: true } } } },
      serviceAreas: {
        select: { city: { select: { slug: true, name: true, province: true } } },
        orderBy: { city: { name: "asc" } },
      },
    },
  });
  const professional = proSlugs.map((slug) => found.find((p) => p.slug === slug)).find(Boolean);
  if (!professional) redirect("/buscar?aviso=elegi-profesional");

  const proCategories = professional.categories.map((c) => c.category);
  const proCities = professional.serviceAreas.map((a) => a.city);
  const alternatives = await getAlternatives(
    professional.slug,
    proCategories.map((c) => c.slug),
    proCities.map((c) => c.slug)
  );

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-2xl font-bold text-ink-900">Contanos qué necesitás</h1>
      <p className="mt-1 text-sm text-ink-500">
        No hace falta que sea perfecto: el profesional puede pedirte más detalles por mensajes.
      </p>

      {/* Destinatario concreto: le estás escribiendo a alguien real */}
      <Card className="mt-4 flex items-center gap-3 p-3.5">
        <Avatar name={professional.businessName} imageUrl={professional.user.avatarUrl} size="md" />
        <div>
          <p className="text-sm text-ink-500">Le vas a pedir presupuesto a</p>
          <p className="font-semibold text-ink-900">{professional.businessName}</p>
        </div>
      </Card>

      <div className="mt-5">
        <SolicitudForm
          proSlug={professional.slug}
          proName={professional.businessName}
          categories={proCategories}
          cities={proCities}
          alternatives={alternatives}
          defaults={{
            category: proCategories.find((c) => c.slug === params.categoria)?.slug,
            city: proCities.find((c) => c.slug === params.ciudad)?.slug,
            others: proSlugs.filter((slug) => slug !== professional.slug),
          }}
        />
      </div>
    </div>
  );
}
