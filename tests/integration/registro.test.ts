import { describe, expect, it } from "vitest";
import { registrarUsuario } from "@/server/actions/auth";
import { db } from "@/server/db";
import { crearUsuario, esperarRedirect } from "./helpers";

function formDataDe(data: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(data)) fd.set(k, v);
  return fd;
}

const base = {
  name: "Carla Test",
  email: "carla@test.local",
  password: "segura123",
  role: "CLIENTE",
};

describe("registrarUsuario (AC 1 y 2)", () => {
  it("crea un CLIENTE: email en minúsculas, password hasheada con bcrypt, sin perfil pro", async () => {
    const destino = await esperarRedirect(
      registrarUsuario(null, formDataDe({ ...base, email: "CARLA@Test.Local" }))
    );
    expect(destino).toBe("/cliente");

    const user = await db.user.findUnique({
      where: { email: "carla@test.local" },
      include: { professionalProfile: true },
    });
    expect(user).not.toBeNull();
    expect(user!.role).toBe("CLIENTE");
    expect(user!.passwordHash).toMatch(/^\$2[aby]\$/); // bcrypt, jamás texto plano
    expect(user!.passwordHash).not.toContain("segura123");
    expect(user!.professionalProfile).toBeNull();
  });

  it("crea un PROFESIONAL con perfil esqueleto (PENDIENTE, onboarding incompleto) y redirige al onboarding", async () => {
    const destino = await esperarRedirect(
      registrarUsuario(null, formDataDe({ ...base, email: "pro@test.local", role: "PROFESIONAL" }))
    );
    expect(destino).toBe("/pro/onboarding");

    const user = await db.user.findUnique({
      where: { email: "pro@test.local" },
      include: { professionalProfile: true },
    });
    expect(user!.role).toBe("PROFESIONAL");
    expect(user!.professionalProfile).not.toBeNull();
    expect(user!.professionalProfile!.onboardingCompleted).toBe(false);
    expect(user!.professionalProfile!.verificationStatus).toBe("PENDIENTE");
    expect(user!.professionalProfile!.slug).toMatch(/^carla-test-/);
  });

  it("el cliente vuelve al pedido que estaba haciendo antes de crear la cuenta", async () => {
    const pedido = "/cliente/solicitudes/nueva?pro=electro-pro";
    const destino = await esperarRedirect(
      registrarUsuario(null, formDataDe({ ...base, callbackUrl: pedido }))
    );
    expect(destino).toBe(pedido);
  });

  it("el retorno no sirve para mandar a otro sitio, ni saltea el alta del profesional", async () => {
    expect(
      await esperarRedirect(registrarUsuario(null, formDataDe({ ...base, callbackUrl: "//evil.com" })))
    ).toBe("/cliente");
    expect(
      await esperarRedirect(
        registrarUsuario(
          null,
          formDataDe({ ...base, email: "pro2@test.local", role: "PROFESIONAL", callbackUrl: "/cliente" })
        )
      )
    ).toBe("/pro/onboarding");
  });

  it("email duplicado (case-insensitive) falla con mensaje claro y sin crear nada", async () => {
    await crearUsuario({ email: "carla@test.local" });
    const result = await registrarUsuario(null, formDataDe({ ...base, email: "CARLA@TEST.LOCAL" }));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.fieldErrors?.email?.[0]).toContain("Ya existe una cuenta");
    }
    expect(await db.user.count()).toBe(1);
  });

  it("role=ADMIN es rechazado por el schema (jamás registrable)", async () => {
    const result = await registrarUsuario(null, formDataDe({ ...base, role: "ADMIN" }));
    expect(result.ok).toBe(false);
    expect(await db.user.count()).toBe(0);
  });

  it("password débil → error de campo específico", async () => {
    const result = await registrarUsuario(null, formDataDe({ ...base, password: "soloLetras" }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors?.password?.[0]).toContain("número");
  });

  it("rate limit: el 6º registro seguido desde la misma IP devuelve error de intentos", async () => {
    for (let i = 0; i < 5; i++) {
      await esperarRedirect(
        registrarUsuario(null, formDataDe({ ...base, email: `u${i}@test.local` }))
      );
    }
    const result = await registrarUsuario(null, formDataDe({ ...base, email: "u6@test.local" }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("demasiados intentos");
  });
});
