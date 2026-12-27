// Deja lista la base de la demo en línea: migraciones, datos de ejemplo y la copia a la que vuelve.
// La corre Vercel antes de compilar (npm run vercel-build). BORRA lo que haya en la base: solo
// funciona con DEMO_MODE=1, y no repite el trabajo si los datos de ejemplo no cambiaron.
import { execSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { emptyTables, savedVersion, saveSnapshot } from "../prisma/demo";

/** Cambia si cambian los datos de ejemplo o la estructura de la base. */
function currentVersion(): string {
  const hash = createHash("sha256");
  for (const file of ["prisma/seed.ts", "src/lib/data/cities.ts", "prisma/schema.prisma"]) {
    hash.update(readFileSync(file));
  }
  hash.update(readdirSync("prisma/migrations").sort().join());
  return hash.digest("hex").slice(0, 16);
}

async function main() {
  if (process.env.DEMO_MODE !== "1") {
    console.log("[demo] DEMO_MODE no está en 1: la base no se toca.");
    return;
  }
  if (process.env.VERCEL && process.env.VERCEL_ENV !== "production") {
    console.log("[demo] Vista previa: la base no se toca.");
    return;
  }
  // Las migraciones piden la conexión directa, sin el intermediario de Neon.
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) throw new Error("Falta DATABASE_URL: conectá la base al proyecto y volvé a publicar.");
  const env = { ...process.env, DATABASE_URL: url, SEED_CONFIRM: "1", NODE_ENV: "development" as const };

  execSync("npx prisma migrate deploy", { env, stdio: "inherit" });

  const db = new PrismaClient({ datasourceUrl: url });
  try {
    const version = currentVersion();
    if ((await savedVersion(db)) === version) {
      console.log("[demo] Los datos de ejemplo ya están al día.");
      return;
    }
    await emptyTables(db);
    execSync("npx prisma db seed", { env, stdio: "inherit" });
    // Los teléfonos de ejemplo podrían ser de alguien: en una página pública van números que no existen.
    await db.$executeRaw`UPDATE "ProfessionalProfile" SET phone = '+54 11 0000-' || right(phone, 4) WHERE phone IS NOT NULL`;
    await db.$executeRaw`UPDATE "User" SET phone = '+54 11 0000-' || right(phone, 4) WHERE phone IS NOT NULL`;
    await saveSnapshot(db, version);
    console.log("[demo] Lista.");
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error("[demo] ERROR:", e);
  process.exit(1);
});
