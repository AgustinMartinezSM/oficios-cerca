// Global setup de integración: recrea la database oficios_test desde cero y
// aplica las MIGRACIONES reales (prisma migrate deploy — no destructivo).
//
// La URL se DERIVA de DATABASE_URL (nunca se hardcodea host/puerto) y el drop
// está acotado EXPLÍCITAMENTE a la database "oficios_test" del cluster local
// del proyecto (embedded-postgres en .pgdata/). Doble assert antes de tocar nada.
import { execSync } from "node:child_process";
import pg from "pg";

const TEST_DB = "oficios_test";

export default async function globalSetup() {
  const base = process.env.DATABASE_URL ?? "postgresql://postgres:postgres@localhost:5433/oficios_dev";
  const baseUrl = new URL(base);

  // Cinturón y tiradores: solo clusters locales (el embebido o docker local).
  if (!["localhost", "127.0.0.1"].includes(baseUrl.hostname)) {
    throw new Error(`La DB de test debe ser local; DATABASE_URL apunta a ${baseUrl.hostname}.`);
  }

  const testUrl = new URL(base);
  testUrl.pathname = `/${TEST_DB}`;
  if (!testUrl.pathname.includes("_test")) {
    throw new Error(`La URL de test no contiene "_test": ${testUrl} — abortando por seguridad.`);
  }

  // Recrear SOLO oficios_test (conectados a la DB administrativa "postgres").
  const adminUrl = new URL(base);
  adminUrl.pathname = "/postgres";
  const client = new pg.Client({ connectionString: adminUrl.toString(), connectionTimeoutMillis: 3000 });
  try {
    await client.connect();
  } catch {
    throw new Error("¿Está corriendo la base? Ejecutá primero: npm run db:start");
  }
  try {
    await client.query(
      `SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1 AND pid <> pg_backend_pid()`,
      [TEST_DB]
    );
    await client.query(`DROP DATABASE IF EXISTS "${TEST_DB}"`);
    await client.query(`CREATE DATABASE "${TEST_DB}"`);
  } finally {
    await client.end();
  }

  // Migraciones reales (mismas que dev) sobre la DB recién creada.
  process.env.DATABASE_URL = testUrl.toString();
  execSync("npx prisma migrate deploy", {
    env: { ...process.env, DATABASE_URL: testUrl.toString() },
    stdio: "pipe",
  });
}
