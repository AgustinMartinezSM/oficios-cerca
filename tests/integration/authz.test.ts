import { describe, expect, it } from "vitest";
import { AuthzError, requireProProfile, requireRole } from "@/server/auth/guards";
import { verifyCredentials } from "@/server/auth/verify-credentials";
import { actuarComo, crearProfesional, crearUsuario } from "./helpers";

describe("guards (AC 11 — autorización real, no solo middleware)", () => {
  it("sin sesión → UNAUTHENTICATED", async () => {
    actuarComo(null);
    await expect(requireRole("CLIENTE")).rejects.toThrowError(AuthzError);
    await expect(requireRole("CLIENTE")).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
  });

  it("rol equivocado → FORBIDDEN (un CLIENTE no pasa un guard de PROFESIONAL ni de ADMIN)", async () => {
    const user = await crearUsuario({ email: "cli@test.local", role: "CLIENTE" });
    actuarComo({ id: user.id, role: "CLIENTE" });
    await expect(requireRole("PROFESIONAL")).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(requireRole("ADMIN")).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("el guard recarga el usuario de DB: rol del token adulterado no alcanza (A10)", async () => {
    const user = await crearUsuario({ email: "cli2@test.local", role: "CLIENTE" });
    // El token dice ADMIN pero la DB dice CLIENTE → manda la DB.
    actuarComo({ id: user.id, role: "ADMIN" });
    await expect(requireRole("ADMIN")).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("usuario suspendido → rechazado aunque tenga JWT vigente", async () => {
    const user = await crearUsuario({ email: "susp@test.local", role: "CLIENTE", isActive: false });
    actuarComo({ id: user.id, role: "CLIENTE" });
    await expect(requireRole("CLIENTE")).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
  });

  it("JWT vigente de un usuario BORRADO → sesión nula (evita loops de redirect)", async () => {
    actuarComo({ id: "usuario-que-ya-no-existe", role: "PROFESIONAL" });
    const { getSessionUser } = await import("@/server/auth/guards");
    expect(await getSessionUser()).toBeNull();
    await expect(requireRole("PROFESIONAL")).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
  });

  it("usuario válido → pasa y devuelve datos frescos de DB", async () => {
    const user = await crearUsuario({ email: "ok@test.local", role: "CLIENTE", name: "Carla Ok" });
    actuarComo({ id: user.id, role: "CLIENTE" });
    const result = await requireRole("CLIENTE");
    expect(result).toEqual({ id: user.id, role: "CLIENTE", name: "Carla Ok" });
  });

  it("requireProProfile devuelve el perfil PROPIO del profesional logueado", async () => {
    const { user, profile } = await crearProfesional({ email: "pro@test.local", slug: "pro-test" });
    actuarComo({ id: user.id, role: "PROFESIONAL" });
    const ctx = await requireProProfile();
    expect(ctx.profileId).toBe(profile.id);
  });
});

describe("verifyCredentials (login)", () => {
  it("credenciales correctas → usuario (sin passwordHash en el retorno)", async () => {
    const user = await crearUsuario({ email: "login@test.local", password: "segura123" });
    const result = await verifyCredentials("login@test.local", "segura123");
    expect(result).toEqual({ id: user.id, email: "login@test.local", name: "Usuario Test", role: "CLIENTE" });
    expect(JSON.stringify(result)).not.toContain("$2");
  });

  it("password errónea → null; email inexistente → null (mismo resultado, anti-enumeración)", async () => {
    await crearUsuario({ email: "login2@test.local", password: "segura123" });
    expect(await verifyCredentials("login2@test.local", "incorrecta1")).toBeNull();
    expect(await verifyCredentials("no-existe@test.local", "segura123")).toBeNull();
  });

  it("cuenta suspendida → null aunque la password sea correcta", async () => {
    await crearUsuario({ email: "susp2@test.local", password: "segura123", isActive: false });
    expect(await verifyCredentials("susp2@test.local", "segura123")).toBeNull();
  });

  it("es case-insensitive en el email", async () => {
    await crearUsuario({ email: "case@test.local", password: "segura123" });
    expect(await verifyCredentials("CASE@Test.Local", "segura123")).not.toBeNull();
  });
});
