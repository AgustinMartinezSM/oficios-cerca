import { describe, expect, it } from "vitest";
import { db } from "@/server/db";
import {
  guardarPasoOficio,
  guardarPasoPresentacion,
  guardarPasoZonas,
  publicarPerfil,
  reenviarVerificacion,
} from "@/server/actions/professional-profile";
import { getCityShowcase, getHomeSigns, searchProfessionals } from "@/server/data/professionals";
import { homeSignKey } from "@/lib/cartel";
import { parseSearchParams } from "@/lib/search";
import { actuarComo, crearProfesional, crearUsuario, esperarRedirect } from "./helpers";

async function fixtures() {
  await db.category.createMany({
    data: [
      { name: "Electricidad", slug: "electricidad", isActive: true },
      { name: "Plomería", slug: "plomeria", isActive: true },
      { name: "Inactiva", slug: "inactiva", isActive: false },
    ],
  });
  await db.city.createMany({
    data: [
      { name: "Buenos Aires", province: "CABA", slug: "buenos-aires", lat: -34.6, lng: -58.38 },
      { name: "La Plata", province: "Buenos Aires", slug: "la-plata", lat: -34.92, lng: -57.95 },
    ],
  });
}

function fd(data: Record<string, string | string[]>) {
  const form = new FormData();
  for (const [k, v] of Object.entries(data)) {
    if (Array.isArray(v)) v.forEach((item) => form.append(k, item));
    else form.set(k, v);
  }
  return form;
}

async function completarOnboarding() {
  await esperarRedirect(
    guardarPasoOficio(null, fd({ businessName: "Electro Test", categorySlugs: ["electricidad"], yearsExperience: "5" }))
  );
  await esperarRedirect(
    guardarPasoZonas(
      null,
      fd({
        baseCitySlug: "buenos-aires",
        citySlugs: ["buenos-aires", "la-plata"],
        availabilityDays: ["lun", "mar"],
        availabilityWindows: ["MANANA"],
      })
    )
  );
  await esperarRedirect(
    guardarPasoPresentacion(
      null,
      fd({ bio: "Electricista con cinco años de experiencia en instalaciones domiciliarias y comerciales.", signPhrase: " Tableros y térmicas ", phone: "+54 11 5555-1234", phoneVisible: "1" })
    )
  );
}

describe("zonas de trabajo", () => {
  it("la ciudad principal alcanza: queda como zona sin marcarla de nuevo", async () => {
    await fixtures();
    const { user, profile } = await crearProfesional({ email: "zona@test.local", slug: "zona" });
    actuarComo({ id: user.id, role: "PROFESIONAL" });
    await esperarRedirect(
      guardarPasoZonas(
        null,
        fd({ baseCitySlug: "la-plata", availabilityDays: ["lun"], availabilityWindows: ["TARDE"] })
      )
    );
    const areas = await db.serviceArea.findMany({
      where: { professionalId: profile.id },
      select: { city: { select: { slug: true } } },
    });
    expect(areas.map((a) => a.city.slug)).toEqual(["la-plata"]);
  });
});

describe("onboarding profesional (AC 2)", () => {
  it("flujo completo: pasos → publicar → lista en búsqueda + VerificationRequest automática", async () => {
    await fixtures();
    const { user, profile } = await crearProfesional({
      email: "nuevo@test.local",
      slug: "nuevo-pro",
      onboardingCompleted: false,
    });
    actuarComo({ id: user.id, role: "PROFESIONAL" });

    // Antes de publicar: NO lista en búsqueda pública
    let result = await searchProfessionals(parseSearchParams({}));
    expect(result.total).toBe(0);

    await completarOnboarding();
    const destino = await esperarRedirect(publicarPerfil(null, new FormData()));
    expect(destino).toContain("/pro");

    const updated = await db.professionalProfile.findUniqueOrThrow({
      where: { id: profile.id },
      include: { verificationRequests: true, categories: true, serviceAreas: true },
    });
    expect(updated.onboardingCompleted).toBe(true);
    expect(updated.businessName).toBe("Electro Test");
    expect(updated.slug).toMatch(/^electro-test-/); // slug siguió al nombre antes de publicar
    expect(updated.signPhrase).toBe("Tableros y térmicas");
    expect(updated.categories).toHaveLength(1);
    expect(updated.serviceAreas).toHaveLength(2);
    expect(updated.verificationRequests).toHaveLength(1);
    expect(updated.verificationRequests[0]!.status).toBe("PENDIENTE");

    // Ahora SÍ lista (aunque no esté verificado — decisión ratificada #3)
    result = await searchProfessionals(parseSearchParams({}));
    expect(result.total).toBe(1);
    expect(result.items[0]!.verified).toBe(false);

    // Publicar de nuevo NO duplica la solicitud de verificación (idempotente)
    await esperarRedirect(publicarPerfil(null, new FormData()));
    expect(await db.verificationRequest.count()).toBe(1);
  });

  it("la portada muestra su cartel solo después de publicar, y en las ciudades donde trabaja", async () => {
    await fixtures();
    const { user } = await crearProfesional({ email: "cartel@test.local", slug: "cartel", onboardingCompleted: false });
    actuarComo({ id: user.id, role: "PROFESIONAL" });
    await completarOnboarding();
    expect(await getHomeSigns()).toEqual({ pros: [], best: {} });

    await esperarRedirect(publicarPerfil(null, new FormData()));
    const { pros, best } = await getHomeSigns();
    expect(pros).toHaveLength(1);
    // Solo lo que se pinta: nada de teléfono, correo ni dirección
    expect(Object.keys(pros[0]!).sort()).toEqual(["businessName", "categories", "phrase", "slug", "verified"]);
    expect(best[homeSignKey("electricidad", "la-plata")]?.slug).toBe(pros[0]!.slug);
    expect(best[homeSignKey("", "")]?.slug).toBe(pros[0]!.slug);
    expect(best[homeSignKey("plomeria", "la-plata")]).toBeUndefined();

    // La fila de carteles es solo para verificados
    expect(await getCityShowcase("la-plata")).toEqual([]);
    await db.professionalProfile.updateMany({ data: { verificationStatus: "VERIFICADO" } });
    expect((await getCityShowcase("la-plata")).map((p) => p.businessName)).toEqual(["Electro Test"]);
  });

  it("una frase de cartel larguísima se rechaza y explica por qué", async () => {
    await fixtures();
    const { user } = await crearProfesional({ email: "frase@test.local", slug: "frase" });
    actuarComo({ id: user.id, role: "PROFESIONAL" });
    const result = await guardarPasoPresentacion(
      null,
      fd({ bio: "Electricista con cinco años de experiencia en casas y comercios.", signPhrase: "x".repeat(29) })
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors?.signPhrase?.[0]).toContain("28");
  });

  it("publicar con datos incompletos → error con la lista de faltantes", async () => {
    await fixtures();
    const { user } = await crearProfesional({
      email: "incompleto@test.local",
      slug: "incompleto",
      onboardingCompleted: false,
    });
    actuarComo({ id: user.id, role: "PROFESIONAL" });

    const result = await publicarPerfil(null, new FormData());
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("Te falta completar");
  });

  it("categorías inactivas o inexistentes → rechazadas", async () => {
    await fixtures();
    const { user } = await crearProfesional({ email: "p2@test.local", slug: "p2", onboardingCompleted: false });
    actuarComo({ id: user.id, role: "PROFESIONAL" });

    const result = await guardarPasoOficio(
      null,
      fd({ businessName: "Test", categorySlugs: ["inactiva"], yearsExperience: "3" })
    );
    expect(result.ok).toBe(false);
  });

  it("un CLIENTE no puede ejecutar las actions de perfil profesional", async () => {
    await fixtures();
    const cliente = await crearUsuario({ email: "cli@test.local", role: "CLIENTE" });
    actuarComo({ id: cliente.id, role: "CLIENTE" });

    const result = await guardarPasoOficio(
      null,
      fd({ businessName: "Hack", categorySlugs: ["electricidad"], yearsExperience: "1" })
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("No tenés permiso");
  });

  it("mass-assignment: campos sensibles extra no alteran verificación ni rating", async () => {
    await fixtures();
    const { user, profile } = await crearProfesional({ email: "p3@test.local", slug: "p3", onboardingCompleted: false });
    actuarComo({ id: user.id, role: "PROFESIONAL" });

    await esperarRedirect(
      guardarPasoOficio(
        null,
        fd({
          businessName: "Legit",
          categorySlugs: ["electricidad"],
          yearsExperience: "2",
          // intentos de escalada: el schema strict los ignora porque la action solo
          // lee campos conocidos, y aunque llegaran, no están en ningún schema
          verificationStatus: "VERIFICADO",
          ratingAvg: "5",
          isFeatured: "true",
        })
      )
    );
    const after = await db.professionalProfile.findUniqueOrThrow({ where: { id: profile.id } });
    expect(after.verificationStatus).toBe("PENDIENTE");
    expect(Number(after.ratingAvg)).toBe(0);
    expect(after.isFeatured).toBe(false);
  });

  it("reenviarVerificacion: solo tras RECHAZADO; crea solicitud nueva y vuelve a PENDIENTE", async () => {
    await fixtures();
    const { user, profile } = await crearProfesional({ email: "rech@test.local", slug: "rech" });
    await db.professionalProfile.update({
      where: { id: profile.id },
      data: { verificationStatus: "RECHAZADO" },
    });
    actuarComo({ id: user.id, role: "PROFESIONAL" });

    const result = await reenviarVerificacion(null, fd({ message: "Corregí la matrícula" }));
    expect(result.ok).toBe(true);

    const after = await db.professionalProfile.findUniqueOrThrow({
      where: { id: profile.id },
      include: { verificationRequests: true },
    });
    expect(after.verificationStatus).toBe("PENDIENTE");
    expect(after.verificationRequests).toHaveLength(1);

    // Con estado PENDIENTE ya no se puede reenviar otra vez
    const again = await reenviarVerificacion(null, fd({}));
    expect(again.ok).toBe(false);
  });
});
