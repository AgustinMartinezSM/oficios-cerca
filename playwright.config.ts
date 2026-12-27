// Recorridos en un navegador real, contra la versión compilada (npm run build) y una base propia.
import { defineConfig, devices } from "@playwright/test";

try {
  process.loadEnvFile(".env");
} catch {
  // Sin .env (en CI): las variables ya vienen del entorno.
}

const PORT = 3100;
const databaseUrl = new URL(
  process.env.DATABASE_URL ?? "postgresql://postgres:postgres@localhost:5433/oficios_dev"
);
// La base se deduce de la de desarrollo, pero es otra: el seed borra y regenera los datos.
databaseUrl.pathname = "/oficios_e2e";

export default defineConfig({
  testDir: "e2e",
  // Los recorridos comparten la base y las cuentas de ejemplo: van de a uno.
  workers: 1,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: "es-AR",
    trace: "retain-on-failure",
    launchOptions: { executablePath: process.env.E2E_CHROMIUM || undefined },
  },
  projects: [
    { name: "celular", use: devices["Pixel 7"] },
    { name: "computadora", use: devices["Desktop Chrome"], testMatch: /pedido/ },
  ],
  webServer: {
    command: `npx prisma migrate deploy && npx prisma db seed && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    timeout: 120_000,
    reuseExistingServer: false,
    env: {
      DATABASE_URL: databaseUrl.toString(),
      AUTH_SECRET: process.env.AUTH_SECRET ?? "secreto-solo-para-los-recorridos",
      AUTH_TRUST_HOST: "true",
      DEMO_MODE: "0",
    },
  },
});
