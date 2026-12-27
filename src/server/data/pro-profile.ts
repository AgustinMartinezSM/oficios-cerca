import "server-only";
import { db } from "@/server/db";
import { toSignDTO } from "@/lib/dto";
import { profileCompleteness, type CompletenessResult } from "@/lib/profile-completeness";

/** Perfil PROPIO del profesional (vista de dueño: incluye estado real y motivo de rechazo). */
export async function getOwnProfile(profileId: string) {
  const p = await db.professionalProfile.findUniqueOrThrow({
    where: { id: profileId },
    select: {
      id: true,
      businessName: true,
      slug: true,
      bio: true,
      signPhrase: true,
      yearsExperience: true,
      phone: true,
      phoneVisible: true,
      acceptsUrgent: true,
      availability: true,
      verificationStatus: true,
      onboardingCompleted: true,
      ratingAvg: true,
      ratingCount: true,
      baseCity: { select: { slug: true, name: true } },
      categories: {
        orderBy: { category: { sortOrder: "asc" } },
        select: { category: { select: { slug: true, name: true } } },
      },
      serviceAreas: { select: { city: { select: { slug: true, name: true } } } },
      verificationRequests: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { status: true, reviewNotes: true, createdAt: true },
      },
    },
  });

  const availability = p.availability as { days?: string[]; windows?: string[] } | null;

  return {
    id: p.id,
    businessName: p.businessName,
    sign: toSignDTO(p),
    slug: p.slug,
    bio: p.bio,
    signPhrase: p.signPhrase,
    yearsExperience: p.yearsExperience,
    phone: p.phone,
    phoneVisible: p.phoneVisible,
    acceptsUrgent: p.acceptsUrgent,
    availabilityDays: availability?.days ?? [],
    availabilityWindows: availability?.windows ?? [],
    verificationStatus: p.verificationStatus,
    onboardingCompleted: p.onboardingCompleted,
    ratingAvg: p.ratingCount === 0 ? null : Number(p.ratingAvg),
    ratingCount: p.ratingCount,
    baseCitySlug: p.baseCity?.slug ?? null,
    baseCityName: p.baseCity?.name ?? null,
    categorySlugs: p.categories.map((c) => c.category.slug),
    citySlugs: p.serviceAreas.map((a) => a.city.slug),
    lastVerification: p.verificationRequests[0] ?? null,
  };
}

export type OwnProfile = Awaited<ReturnType<typeof getOwnProfile>>;

export function completenessOf(profile: OwnProfile): CompletenessResult {
  return profileCompleteness({
    businessName: profile.businessName,
    categoriesCount: profile.categorySlugs.length,
    baseCityId: profile.baseCitySlug,
    serviceAreasCount: profile.citySlugs.length,
    bio: profile.bio,
    yearsExperience: profile.yearsExperience,
    availability: profile.availabilityDays.length > 0 ? { days: profile.availabilityDays } : null,
    phone: profile.phone,
  });
}
