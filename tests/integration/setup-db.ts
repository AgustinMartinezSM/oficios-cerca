// Se ejecuta antes de CADA archivo de integración: trunca todo y deja la DB limpia.
// Los fixtures los crea cada test/archivo según lo que necesita (tests/integration/helpers).
import { beforeEach, vi } from "vitest";

// next/cache no existe fuera del runtime de Next: mock global del proyecto integration.
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));

import { db } from "@/server/db";

beforeEach(async () => {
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
