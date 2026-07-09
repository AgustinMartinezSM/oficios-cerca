// scripts/db-reset.mjs — borra el cluster local COMPLETO (./.pgdata).
// Solo afecta a este proyecto. Se niega a correr si el cluster esta encendido.
import { existsSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import pgPkg from "pg";

const { Client } = pgPkg;

const PORT = Number(process.env.DB_PORT ?? 5433);
const DATA_DIR = resolve("./.pgdata");

const client = new Client({
  host: "localhost",
  port: PORT,
  user: "postgres",
  password: "postgres",
  database: "postgres",
  connectionTimeoutMillis: 1500,
});

try {
  await client.connect();
  await client.end();
  console.error(
    `[db:reset] Hay un cluster corriendo en el puerto ${PORT}. Apagalo primero (Ctrl+C en la terminal de db:start) y reintenta.`
  );
  process.exit(1);
} catch {
  /* nada corriendo: ok */
}

if (existsSync(DATA_DIR)) {
  rmSync(DATA_DIR, { recursive: true, force: true });
  console.log("[db:reset] .pgdata eliminado.");
} else {
  console.log("[db:reset] No habia .pgdata que borrar.");
}
console.log(
  "[db:reset] Siguiente paso: npm run db:start (en otra terminal) && npm run db:migrate && npm run db:seed"
);
