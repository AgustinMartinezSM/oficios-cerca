// Datos de la demo en línea: una copia de los datos de ejemplo, guardada en el esquema "demo"
// de la misma base, y la vuelta a esa copia. Lo usan scripts/demo-preparar.ts y la app.
import type { PrismaClient } from "@prisma/client";

/** Todas las tablas, de las que no dependen de nadie a las que dependen de otras. */
export const DEMO_TABLES = [
  "User",
  "Account",
  "Session",
  "Category",
  "City",
  "ProfessionalProfile",
  "ProfessionalCategory",
  "ServiceArea",
  "PortfolioItem",
  "JobRequest",
  "JobRequestImage",
  "Quote",
  "Conversation",
  "Message",
  "Review",
  "Favorite",
  "VerificationRequest",
  "Report",
  "AdminActionLog",
] as const;

/** Se renueva cuando nadie entró en este rato: así no se le borra el recorrido a quien la está usando. */
export const IDLE_MINUTES = 45;

const ALL_TABLES = DEMO_TABLES.map((t) => `public."${t}"`).join(", ");

export async function emptyTables(db: PrismaClient): Promise<void> {
  await db.$executeRawUnsafe(`TRUNCATE ${ALL_TABLES}`);
}

/** Versión de los datos guardados, o null si la base todavía no tiene la copia. */
export async function savedVersion(db: PrismaClient): Promise<string | null> {
  const [found] = await db.$queryRaw<
    Array<{ ok: boolean }>
  >`SELECT to_regclass('demo.estado') IS NOT NULL AS ok`;
  if (!found?.ok) return null;
  const [state] = await db.$queryRaw<Array<{ version: string }>>`SELECT version FROM demo.estado`;
  return state?.version ?? null;
}

/** Guarda los datos actuales como punto de partida de la demo. */
export async function saveSnapshot(db: PrismaClient, version: string): Promise<void> {
  await db.$transaction(
    [
      `DROP SCHEMA IF EXISTS demo CASCADE`,
      `CREATE SCHEMA demo`,
      ...DEMO_TABLES.map((t) => `CREATE TABLE demo."${t}" AS TABLE public."${t}"`),
      `CREATE TABLE demo.estado (version text NOT NULL, guardada timestamptz NOT NULL, ultimo_ingreso timestamptz)`,
      `INSERT INTO demo.estado (version, guardada) VALUES ('${version.replace(/[^\w-]/g, "")}', now())`,
    ].map((sql) => db.$executeRawUnsafe(sql))
  );
}

interface Column {
  table_name: string;
  column_name: string;
  data_type: string;
}

/**
 * Vuelve a los datos guardados y corre todas las fechas hasta hoy, para que "ayer" siga siendo ayer.
 * No hace nada si alguien entró hace poco o si nadie entró desde la última vez.
 * `entering`: quien llama está por entrar; cuenta como ingreso.
 */
export async function renewDemo(db: PrismaClient, { entering }: { entering: boolean }): Promise<boolean> {
  return db.$transaction(
    async (tx) => {
      // La fila queda tomada: dos ingresos a la vez no renuevan dos veces.
      const [state] = await tx.$queryRaw<Array<{ libre: boolean; vieja: boolean }>>`
        SELECT ultimo_ingreso IS NULL OR ultimo_ingreso < now() - make_interval(mins => ${IDLE_MINUTES}::int) AS libre,
               ultimo_ingreso IS NOT NULL OR guardada < now() - interval '1 hour' AS vieja
        FROM demo.estado FOR UPDATE`;
      if (!state) return false;

      const renew = state.libre && state.vieja;
      if (renew) {
        const columns = await tx.$queryRaw<Column[]>`
          SELECT table_name::text, column_name::text, data_type::text FROM information_schema.columns
          WHERE table_schema = 'demo' AND table_name <> 'estado' ORDER BY ordinal_position`;
        await tx.$executeRawUnsafe(`TRUNCATE ${ALL_TABLES}`);
        for (const table of DEMO_TABLES) {
          const own = columns.filter((c) => c.table_name === table);
          const names = own.map((c) => `"${c.column_name}"`).join(", ");
          const values = own
            .map((c) =>
              c.data_type.startsWith("timestamp")
                ? `"${c.column_name}" + (SELECT now() - guardada FROM demo.estado)`
                : `"${c.column_name}"`
            )
            .join(", ");
          await tx.$executeRawUnsafe(
            `INSERT INTO public."${table}" (${names}) SELECT ${values} FROM demo."${table}"`
          );
        }
        await tx.$executeRaw`UPDATE demo.estado SET ultimo_ingreso = NULL`;
      }
      if (entering) await tx.$executeRaw`UPDATE demo.estado SET ultimo_ingreso = now()`;
      return renew;
    },
    { timeout: 20_000, maxWait: 10_000 }
  );
}
