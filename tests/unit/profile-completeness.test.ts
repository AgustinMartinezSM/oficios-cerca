import { describe, expect, it } from "vitest";
import { profileCompleteness, type ProfileCompletenessInput } from "@/lib/profile-completeness";

function input(overrides: Partial<ProfileCompletenessInput> = {}): ProfileCompletenessInput {
  return {
    businessName: "Electricidad Pérez",
    categoriesCount: 2,
    baseCityId: "city1",
    serviceAreasCount: 2,
    bio: "Electricista matriculado con más de diez años de experiencia en instalaciones.",
    yearsExperience: 12,
    availability: { days: ["lun"] },
    phone: "+54 11 5555-0100",
    ...overrides,
  };
}

describe("profileCompleteness", () => {
  it("perfil completo → 100%, listo para publicar, paso 4", () => {
    const r = profileCompleteness(input());
    expect(r.pct).toBe(100);
    expect(r.readyToPublish).toBe(true);
    expect(r.firstIncompleteStep).toBe(4);
    expect(r.missing).toEqual([]);
  });

  it("perfil esqueleto (recién registrado) → arranca en paso 1", () => {
    const r = profileCompleteness(
      input({ categoriesCount: 0, baseCityId: null, serviceAreasCount: 0, bio: null, yearsExperience: 0, availability: null, phone: null })
    );
    expect(r.firstIncompleteStep).toBe(1);
    expect(r.readyToPublish).toBe(false);
  });

  it("sin zonas → paso 2; sin bio → paso 3 (el paso se deriva de los datos)", () => {
    expect(profileCompleteness(input({ serviceAreasCount: 0 })).firstIncompleteStep).toBe(2);
    expect(profileCompleteness(input({ bio: "corta" })).firstIncompleteStep).toBe(3);
  });

  it("los opcionales (teléfono, disponibilidad, años) bajan el % pero NO bloquean publicar", () => {
    const r = profileCompleteness(input({ phone: null, availability: null, yearsExperience: 0 }));
    expect(r.readyToPublish).toBe(true);
    expect(r.pct).toBeLessThan(100);
    expect(r.firstIncompleteStep).toBe(4);
  });

  it("bio menor a 50 caracteres no alcanza para publicar", () => {
    const r = profileCompleteness(input({ bio: "Hago instalaciones." }));
    expect(r.readyToPublish).toBe(false);
    expect(r.missing.join(",")).toContain("presentación");
  });
});
