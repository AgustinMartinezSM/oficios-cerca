// scripts/capturas.mjs — genera las capturas de pantalla del README.
// Uso: con la app corriendo (npm run dev) y la base con seed:
//   node scripts/capturas.mjs
// Las imágenes se guardan en docs/capturas/ (versionadas, se usan en el README).
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const BASE = process.env.CAPTURAS_URL ?? "http://localhost:3010";
const DEMO = "https://oficios-cerca.vercel.app";
const OUT = "docs/capturas";

const MOBILE = { width: 390, height: 844 };
const DESKTOP = { width: 1280, height: 900 };

const CLIENTE = { email: "cliente@oficios.local", password: "Cliente123!" };
const ADMIN = { email: "admin@oficios.local", password: "Admin123!" };
const PRO = { email: "profesional@oficios.local", password: "Pro12345!" };

async function login(page, { email, password }) {
  await page.goto(`${BASE}/auth/login`);
  await page.getByTestId("login-email").fill(email);
  await page.getByTestId("login-password").fill(password);
  await page.getByTestId("login-submit").click();
  await page.waitForURL(/\/(cliente|pro|admin)/, { timeout: 15000 });
}

// El indicador de desarrollo de Next.js no debe aparecer en las capturas del README.
const OCULTAR_DEV_OVERLAY = `
  nextjs-portal, [data-nextjs-dev-tools-button], #__next-dev-overlay { display: none !important; }
`;

async function shot(page, name, { fullPage = false } = {}) {
  await page.addStyleTag({ content: OCULTAR_DEV_OVERLAY });
  await page.waitForTimeout(600); // deja asentar fuentes e imágenes
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage });
  console.log(`  ✓ ${name}.png`);
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.E2E_CHROMIUM || undefined });

  const desktop = () => browser.newPage({ viewport: DESKTOP });
  const mobile = () => browser.newPage({ viewport: MOBILE, deviceScaleFactor: 2 });

  const landing = await desktop();
  await landing.goto(BASE);
  await shot(landing, "01-portada");

  const client = await mobile();
  await login(client, CLIENTE);
  await client.goto(`${BASE}/cliente/solicitudes/comparar/seed-tomas`);
  await client
    .getByTestId("comparar-opcion")
    .first()
    .evaluate((el) => {
      window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 72);
    });
  await shot(client, "02-comparar");

  const profile = await mobile();
  await profile.goto(`${BASE}/profesionales/electricidad-perez`);
  await shot(profile, "03-perfil");

  const pro = await desktop();
  await login(pro, PRO);
  await shot(pro, "05-profesional");
  // La hoja sale de la demo publicada, para que el QR del README abra un perfil que existe
  const sheet = await desktop();
  await sheet.goto(`${DEMO}/auth/login`);
  await sheet.getByTestId("demo-profesional").click();
  await sheet.waitForURL(/\/pro$/);
  await sheet.goto(`${DEMO}/pro/cartel`);
  await sheet.waitForTimeout(600);
  await sheet.getByTestId("hoja").screenshot({ path: `${OUT}/04-hoja-qr.png` });
  console.log("  ✓ 04-hoja-qr.png");

  const admin = await desktop();
  await login(admin, ADMIN);
  await shot(admin, "06-dueno");

  await browser.close();
  console.log(`[capturas] Listo: ${OUT}/`);
}

main().catch((err) => {
  console.error("[capturas] Error:", err.message);
  console.error("¿Está la app corriendo en", BASE, "y la base con seed?");
  process.exit(1);
});
