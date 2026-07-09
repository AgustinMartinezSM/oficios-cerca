// Se ejecuta antes de CADA archivo de integración: trunca todo y deja la DB limpia.
// Los fixtures los crea cada test/archivo según lo que necesita (tests/integration/helpers).
import { beforeEach, vi } from "vitest";

// next/cache y next/headers no existen fuera del runtime de Next: mock global.
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));
vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({ get: () => undefined, getAll: () => [] }),
}));
// Identidad: se mockea SOLO el módulo @/server/auth (patrón de testing acordado).
vi.mock("@/server/auth", () => ({
  auth: vi.fn().mockResolvedValue(null),
  signIn: vi.fn(),
  signOut: vi.fn(),
  handlers: {},
}));
// El paquete next-auth importa "next/server" (inexistente fuera de Next):
// las actions solo necesitan la clase AuthError para el instanceof.
vi.mock("next-auth", () => ({
  AuthError: class AuthError extends Error {},
  default: () => ({ handlers: {}, auth: vi.fn(), signIn: vi.fn(), signOut: vi.fn() }),
}));

import { db } from "@/server/db";
import { _resetRateLimits } from "@/server/rate-limit";

beforeEach(async () => {
  _resetRateLimits();
  const url = process.env.DATABASE_URL ?? "";
  if (!url.includes("_test")) {
    throw new Error(`Se intentó truncar una DB que no es de test: ${url}`);
  }
  const tables = await db.$queryRaw<Array<{ tablename: string }>>`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  if (tables.length > 0) {
    await db.$executeRawUnsafe(
      `TRUNCATE TABLE ${tables.map((t) => `"${t.tablename}"`).join(", ")} RESTART IDENTITY CASCADE`
    );
  }
});
