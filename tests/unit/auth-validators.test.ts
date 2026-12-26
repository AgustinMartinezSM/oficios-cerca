import { describe, expect, it } from "vitest";
import { loginSchema, passwordSchema, registerSchema } from "@/validators/auth";
import { safeCallbackPath } from "@/lib/routes";
import { slugify } from "@/lib/slugs";

const validRegister = {
  name: "Carla Gómez",
  email: "Carla@Test.LOCAL",
  password: "segura123",
  role: "CLIENTE",
};

describe("passwordSchema (política SPEC §2.9)", () => {
  it.each([
    ["corta1", false],
    ["soloLetrasAca", false],
    ["12345678", false],
    ["segura123", true],
    ["a1".repeat(36), true], // 72 chars exactos
    ["a1".repeat(37), false], // 74 chars: supera límite bcrypt
  ])("%s → %s", (password, valid) => {
    expect(passwordSchema.safeParse(password).success).toBe(valid);
  });
});

describe("registerSchema", () => {
  it("acepta CLIENTE y PROFESIONAL, normaliza el email a minúsculas", () => {
    const parsed = registerSchema.safeParse(validRegister);
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.email).toBe("carla@test.local");
  });

  it("el rol ADMIN NO existe como valor posible (amenaza A2)", () => {
    expect(registerSchema.safeParse({ ...validRegister, role: "ADMIN" }).success).toBe(false);
  });

  it("campos extra → rechazo (strict, anti mass-assignment)", () => {
    expect(
      registerSchema.safeParse({ ...validRegister, isActive: true }).success
    ).toBe(false);
    expect(
      registerSchema.safeParse({ ...validRegister, verificationStatus: "VERIFICADO" }).success
    ).toBe(false);
  });

  it("rechaza contraseña igual al email", () => {
    expect(
      registerSchema.safeParse({
        ...validRegister,
        email: "abc12345@test.com",
        password: "ABC12345@test.com",
      }).success
    ).toBe(false);
  });
});

describe("loginSchema", () => {
  it("requiere email válido y password no vacía", () => {
    expect(loginSchema.safeParse({ email: "no-es-email", password: "x" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "a@b.com", password: "" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "a@b.com", password: "x" }).success).toBe(true);
  });
});

describe("safeCallbackPath (anti open-redirect, A8)", () => {
  it.each([
    ["/cliente/solicitudes", "/cliente/solicitudes"],
    ["https://evil.com", "/"],
    ["//evil.com", "/"],
    ["/\\evil.com", "/"],
    ["/\t/evil.com", "/"],
    ["/\n/evil.com", "/"],
    ["javascript:alert(1)", "/"],
    [null, "/"],
    [undefined, "/"],
  ])("%s → %s", (input, expected) => {
    expect(safeCallbackPath(input)).toBe(expected);
  });

  it("respeta el fallback custom", () => {
    expect(safeCallbackPath(null, "/cliente")).toBe("/cliente");
  });
});

describe("slugify", () => {
  it("saca tildes y ñ, colapsa separadores", () => {
    expect(slugify("Ñandú  Gómez & Cía.")).toBe("nandu-gomez-cia");
  });
  it("nunca devuelve vacío", () => {
    expect(slugify("!!!")).toBe("perfil");
  });
});
