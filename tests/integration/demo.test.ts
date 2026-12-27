import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/server/db";
import { demoUser } from "@/server/demo/accounts";
import { registrarUsuario } from "@/server/actions/auth";
import { DEMO_TABLES, IDLE_MINUTES, renewDemo, savedVersion, saveSnapshot } from "../../prisma/demo";
import { crearSolicitudDb, crearUsuario, fixtureMarketplace } from "./helpers";

const DAY = 86_400_000;

afterEach(() => vi.unstubAllEnvs());
afterAll(async () => {
  await db.$executeRaw`DROP SCHEMA IF EXISTS demo CASCADE`;
});

describe("renovar la demo", () => {
  let requestId: string;
  const createdAt = new Date(Date.now() - 3 * DAY);

  beforeEach(async () => {
    const f = await fixtureMarketplace();
    const request = await crearSolicitudDb({
      clientId: f.cliente.id,
      professionalId: f.pro.profile.id,
      categoryId: f.category.id,
      cityId: f.city.id,
      title: "Pedido original",
    });
    requestId = request.id;
    await db.jobRequest.update({ where: { id: requestId }, data: { createdAt } });
    await saveSnapshot(db, "v1");
  });

  /** Alguien usó la demo hace tantos minutos y cambió cosas; la copia tiene tantos días. */
  async function usedAgo(minutes: number, snapshotDays = 0) {
    await db.jobRequest.update({ where: { id: requestId }, data: { title: "Cambiado por una visita" } });
    await crearUsuario({ email: "visita@demo.local" });
    await db.$executeRaw`UPDATE demo.estado SET ultimo_ingreso = now() - make_interval(mins => ${minutes}::int),
      guardada = guardada - make_interval(days => ${snapshotDays}::int)`;
  }

  it("la copia incluye todas las tablas de la base", async () => {
    const tables = await db.$queryRaw<Array<{ tablename: string }>>`
      SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
    expect(tables.map((t) => t.tablename).sort()).toEqual([...DEMO_TABLES].sort());
    expect(await savedVersion(db)).toBe("v1");
  });

  it("vuelve al punto de partida y corre las fechas hasta hoy", async () => {
    await usedAgo(IDLE_MINUTES + 5, 10);
    expect(await renewDemo(db, { entering: true })).toBe(true);

    const request = await db.jobRequest.findUniqueOrThrow({ where: { id: requestId } });
    expect(request.title).toBe("Pedido original");
    // La copia tenía 10 días: el pedido de hace 3 días sigue siendo de hace 3 días, contado desde la copia
    expect(Math.abs(request.createdAt.getTime() - (createdAt.getTime() + 10 * DAY))).toBeLessThan(60_000);
    expect(await db.user.count({ where: { email: "visita@demo.local" } })).toBe(0);
  });

  it("no le borra el recorrido a quien la está usando", async () => {
    await usedAgo(IDLE_MINUTES - 5);
    expect(await renewDemo(db, { entering: true })).toBe(false);
    expect((await db.jobRequest.findUniqueOrThrow({ where: { id: requestId } })).title).toBe(
      "Cambiado por una visita"
    );
  });

  it("dos ingresos a la vez la renuevan una sola vez", async () => {
    await usedAgo(IDLE_MINUTES + 5);
    const results = await Promise.all([renewDemo(db, { entering: true }), renewDemo(db, { entering: true })]);
    expect(results.filter(Boolean)).toHaveLength(1);
  });
});

describe("cuentas de la demo", () => {
  it("con la demo apagada no se entra sin contraseña", async () => {
    vi.stubEnv("DEMO_MODE", "0");
    await crearUsuario({ email: "admin@oficios.local", role: "ADMIN" });
    expect(await demoUser("dueno", "")).toBeNull();
    expect(await demoUser("nuevo", "Medina")).toBeNull();
    expect(await db.user.count()).toBe(1);
  });

  it("entra con las cuentas de ejemplo y nada más", async () => {
    vi.stubEnv("DEMO_MODE", "1");
    await crearUsuario({ email: "admin@oficios.local", role: "ADMIN" });
    expect((await demoUser("dueno", ""))?.role).toBe("ADMIN");
    expect(await demoUser("otra", "")).toBeNull();
    expect(await demoUser("toString", "")).toBeNull();
  });

  it("el profesional nuevo arranca con su apellido y sin publicar", async () => {
    vi.stubEnv("DEMO_MODE", "1");
    const user = await demoUser("nuevo", " Medina ");
    const profile = await db.professionalProfile.findUniqueOrThrow({ where: { userId: user!.id } });
    expect(profile).toMatchObject({ businessName: "Taller Medina", onboardingCompleted: false });
  });

  it("no guarda cuentas de personas", async () => {
    vi.stubEnv("DEMO_MODE", "1");
    const form = new FormData();
    for (const [k, v] of Object.entries({
      name: "Ana",
      email: "ana@test.local",
      password: "segura123",
      role: "CLIENTE",
    }))
      form.set(k, v);
    expect(await registrarUsuario(null, form)).toMatchObject({ ok: false });
    expect(await db.user.count()).toBe(0);
  });
});
