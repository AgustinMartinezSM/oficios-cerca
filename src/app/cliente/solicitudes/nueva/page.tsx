import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/server/db";
import { getAlternatives } from "@/server/data/professionals";
import { PortonHeader } from "@/components/layout/porton-header";
import { toSignDTO } from "@/lib/dto";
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
      signPhrase: true,
      verificationStatus: true,
      categories: {
        orderBy: { category: { sortOrder: "asc" } },
        select: { category: { select: { slug: true, name: true } } },
      },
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
    <div className="space-y-6">
      <PortonHeader>
        <h1 className="mt-1 font-display text-3xl leading-[1.1] text-balance sm:text-4xl">
          Contanos qué necesitás
        </h1>
        <p className="mt-2 max-w-[52ch] text-lg">
          No hace falta que sea perfecto: si algo no se entiende, te preguntan por mensajes.
        </p>
      </PortonHeader>

      <div className="max-w-2xl">
        <SolicitudForm
          pro={{
            slug: professional.slug,
            businessName: professional.businessName,
            sign: toSignDTO(professional),
          }}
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
