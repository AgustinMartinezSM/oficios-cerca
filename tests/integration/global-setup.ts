// Global setup de integración: prepara la database oficios_test.
// La URL se DERIVA de DATABASE_URL (nunca se hardcodea host/puerto) y se
// verifica que apunte a "_test" antes de cualquier reset destructivo.
import { execSync } from "node:child_process";

export default async function globalSetup() {
  const base = process.env.DATABASE_URL ?? "postgresql://postgres:postgres@localhost:5433/oficios_dev";
  const url = new URL(base);
  url.pathname = "/oficios_test";
  const testUrl = url.toString();

  if (!testUrl.includes("_test")) {
    throw new Error(`La URL de test no contiene "_test": ${testUrl} — abortando por seguridad.`);
  }
  process.env.DATABASE_URL = testUrl;

  try {
    execSync("npx prisma db push --force-reset --skip-generate", {
      env: { ...process.env, DATABASE_URL: testUrl },
      stdio: "pipe",
    });
  } catch (err) {
    throw new Error(
      `No se pudo preparar la DB de test (${testUrl}).\n¿Está corriendo la base? Ejecutá primero: npm run db:start\n${String(err)}`
    );
  }
}
