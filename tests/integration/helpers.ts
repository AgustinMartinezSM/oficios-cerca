// Helpers compartidos de integración: fixtures mínimos y sesión simulada.
import { vi } from "vitest";
import { db } from "@/server/db";
import { hashPassword } from "@/server/auth/password";
import { auth } from "@/server/auth";

type Role = "CLIENTE" | "PROFESIONAL" | "ADMIN";

/** Simula la sesión que devolvería auth() — ÚNICO punto de mock de identidad. */
export function actuarComo(user: { id: string; role: Role; name?: string } | null) {
  // auth() de NextAuth tiene overloads de middleware: casteamos al mock plano.
  const authMock = auth as unknown as ReturnType<typeof vi.fn>;
  authMock.mockResolvedValue(
    user ? { user: { id: user.id, role: user.role, name: user.name ?? "Test" }, expires: "" } : null
  );
}

export async function crearUsuario(opts: {
  email: string;
  role?: Role;
  password?: string;
  isActive?: boolean;
  name?: string;
}) {
  return db.user.create({
    data: {
      email: opts.email.toLowerCase(),
      name: opts.name ?? "Usuario Test",
      role: opts.role ?? "CLIENTE",
      isActive: opts.isActive ?? true,
      passwordHash: await hashPassword(opts.password ?? "segura123"),
    },
  });
}

export async function crearProfesional(opts: {
  email: string;
  slug: string;
  onboardingCompleted?: boolean;
  isActive?: boolean;
}) {
  const user = await crearUsuario({ email: opts.email, role: "PROFESIONAL", isActive: opts.isActive });
  const profile = await db.professionalProfile.create({
    data: {
      userId: user.id,
      businessName: `Negocio ${opts.slug}`,
      slug: opts.slug,
      onboardingCompleted: opts.onboardingCompleted ?? true,
    },
  });
  return { user, profile };
}

/** Catálogo mínimo + par cliente/pro listos para el flujo de solicitudes. */
export async function fixtureMarketplace() {
  const category = await db.category.create({
    data: { name: "Electricidad", slug: "electricidad", isActive: true },
  });
  const city = await db.city.create({
    data: { name: "Buenos Aires", province: "CABA", slug: "buenos-aires", lat: -34.6, lng: -58.38 },
  });
  const cliente = await crearUsuario({ email: "cliente@test.local", role: "CLIENTE", name: "Carla Cliente" });
  const pro = await crearProfesional({ email: "pro@test.local", slug: "electro-pro" });
  await db.professionalProfile.update({
    where: { id: pro.profile.id },
    data: { baseCityId: city.id },
  });
  await db.professionalCategory.create({
    data: { professionalId: pro.profile.id, categoryId: category.id },
  });
  await db.serviceArea.create({ data: { professionalId: pro.profile.id, cityId: city.id } });
  return { category, city, cliente, pro };
}

/** Crea una solicitud directamente en DB (para armar escenarios). */
export async function crearSolicitudDb(opts: {
  clientId: string;
  professionalId: string;
  categoryId: string;
  cityId: string;
  status?: "ABIERTA" | "COTIZADA" | "ACEPTADA" | "EN_PROGRESO" | "FINALIZADA" | "CANCELADA";
  title?: string;
  approxAddress?: string;
}) {
  return db.jobRequest.create({
    data: {
      clientId: opts.clientId,
      professionalId: opts.professionalId,
      categoryId: opts.categoryId,
      cityId: opts.cityId,
      title: opts.title ?? "Arreglo de prueba",
      description: "Descripción de prueba con suficiente detalle para el mínimo.",
      status: opts.status ?? "ABIERTA",
      approxAddress: opts.approxAddress,
    },
  });
}

/** Ejecuta una action que debería terminar en redirect() y devuelve el destino. */
export async function esperarRedirect(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (err) {
    const digest = (err as { digest?: string }).digest ?? "";
    if (digest.startsWith("NEXT_REDIRECT")) {
      // formato: NEXT_REDIRECT;replace|push;URL;STATUS;
      return digest.split(";")[2] ?? "";
    }
    throw err;
  }
  throw new Error("La action terminó sin redirect (se esperaba NEXT_REDIRECT).");
}
