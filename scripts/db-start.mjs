// scripts/db-start.mjs — PostgreSQL embebido para desarrollo, SIN Docker.
// Modelo mental: `docker compose up` (queda corriendo; Ctrl+C apaga).
// Aislamiento: los datos viven SIEMPRE dentro del proyecto (./.pgdata, gitignoreado)
// y jamás se mata un proceso ajeno — si el puerto está ocupado por otro Postgres,
// se informa cómo cambiar de puerto.
import EmbeddedPostgres from "embedded-postgres";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import pgPkg from "pg";

const { Client } = pgPkg;

const PORT = Number(process.env.DB_PORT ?? 5433);
const USER = "postgres";
const PASSWORD = "postgres";
const DATA_DIR = resolve("./.pgdata");
const DATABASES = ["oficios_dev", "oficios_test", "oficios_e2e"];

async function tryConnect() {
  const client = new Client({
    host: "localhost",
    port: PORT,
    user: USER,
    password: PASSWORD,
    database: "postgres",
    connectionTimeoutMillis: 2500,
  });
  try {
    await client.connect();
    return client;
  } catch {
    try {
      await client.end();
    } catch {
      /* noop */
    }
    return null;
  }
}

async function ensureDatabases(client) {
  for (const db of DATABASES) {
    const exists = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [db]);
    if (exists.rowCount === 0) {
      await client.query(`CREATE DATABASE "${db}"`);
      console.log(`  + database creada: ${db}`);
    }
  }
}

async function main() {
  console.log(`[db] OficiosCerca — PostgreSQL embebido (puerto ${PORT}, datos en .pgdata/)`);

  // ¿Ya hay algo escuchando en el puerto?
  const existing = await tryConnect();
  if (existing) {
    let dataDir = "";
    try {
      const r = await existing.query("SHOW data_directory");
      dataDir = r.rows[0]?.data_directory ?? "";
    } catch {
      /* sin permiso para SHOW: lo tratamos como ajeno */
    }
    const normalized = dataDir.replaceAll("\\", "/").toLowerCase();
    const isOurs = normalized.includes("oficios-cerca") && normalized.includes(".pgdata");
    if (isOurs) {
      console.log(`[db] Ya hay un cluster de ESTE proyecto corriendo en ${PORT}. Lo reuso.`);
      await ensureDatabases(existing);
      await existing.end();
      console.log("[db] Listo. El cluster sigue corriendo en su terminal original.");
      return;
    }
    await existing.end();
    console.error(
      [
        `[db] El puerto ${PORT} esta ocupado por OTRO PostgreSQL (data_directory: ${dataDir || "desconocido"}).`,
        "     Por regla de aislamiento NO se toca ese proceso. Opciones:",
        "     1) Usar otro puerto: DB_PORT=55433 npm run db:start (con cross-env en Windows)",
        "        y actualizar el puerto en DATABASE_URL dentro de .env.",
        "     2) Si ese Postgres es tuyo y no lo necesitas, apagalo vos y reintenta.",
      ].join("\n")
    );
    process.exit(1);
  }

  const pg = new EmbeddedPostgres({
    databaseDir: DATA_DIR,
    user: USER,
    password: PASSWORD,
    port: PORT,
    persistent: true,
    // CRITICO en Windows: sin esto initdb hereda el locale del sistema y crea el
    // cluster en WIN1252 — rompe con caracteres fuera de CP1252 (emoji, etc.) y
    // difiere del contenedor Docker (UTF8). Verificado empiricamente.
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
  });

  if (!existsSync(resolve(DATA_DIR, "PG_VERSION"))) {
    console.log("[db] Primera vez: inicializando cluster (initdb, ~10 s)...");
    await pg.initialise();
  }

  try {
    await pg.start();
  } catch (err) {
    console.error(
      [
        "[db] PostgreSQL no pudo arrancar. Causas tipicas en Windows:",
        "     - postmaster.pid huerfano (se cerro la terminal sin Ctrl+C): verifica con",
        "       'Get-Process postgres' si hay procesos; si pertenecen a ESTE proyecto",
        "       (ruta .pgdata de oficios-cerca) terminalos y borra .pgdata/postmaster.pid.",
        "       Si pertenecen a otro proyecto, NO los mates: usa DB_PORT=55433.",
        "     - Antivirus/Defender bloqueando postgres.exe dentro de node_modules:",
        "       agrega una exclusion para la carpeta del proyecto.",
      ].join("\n")
    );
    throw err;
  }

  const client = await tryConnect();
  if (!client) throw new Error("El cluster arranco pero no acepta conexiones.");
  const enc = await client.query("SHOW server_encoding");
  console.log(`[db] Corriendo. server_encoding=${enc.rows[0]?.server_encoding}`);
  await ensureDatabases(client);
  await client.end();

  console.log(`[db] DATABASE_URL: postgresql://postgres:postgres@localhost:${PORT}/oficios_dev`);
  console.log("[db] Deja esta terminal abierta. Ctrl+C para apagar la base.");

  let stopping = false;
  const stop = async () => {
    if (stopping) return;
    stopping = true;
    console.log("\n[db] Apagando PostgreSQL...");
    try {
      await pg.stop();
    } catch {
      /* noop */
    }
    process.exit(0);
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
  setInterval(() => {}, 1 << 30); // mantener vivo
}

main().catch((err) => {
  console.error("[db] Error fatal:", err);
  process.exit(1);
});
