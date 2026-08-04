// scripts/capturas.mjs — genera las capturas de pantalla del README.
// Uso: con la app corriendo (npm run dev) y la base con seed:
//   node scripts/capturas.mjs
// Las imágenes se guardan en docs/capturas/ (versionadas, se usan en el README).
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const BASE = process.env.CAPTURAS_URL ?? "http://localhost:3010";
const OUT = "docs/capturas";

const MOBILE = { width: 390, height: 844 };
const DESKTOP = { width: 1280, height: 900 };

const CLIENTE = { email: "cliente@oficios.local", password: "Cliente123!" };
const PRO = { email: "profesional@oficios.local", password: "Pro12345!" };

async function login(page, { email, password }) {
  await page.goto(`${BASE}/auth/login`);
  await page.getByTestId("login-email").fill(email);
  await page.getByTestId("login-password").fill(password);
  await page.getByTestId("login-submit").click();
  await page.waitForURL(/\/(cliente|pro|admin)/, { timeout: 15000 });
}

async function logout(page) {
  await page.goto(`${BASE}/cliente`);
  await page.context().clearCookies();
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
  const browser = await chromium.launch();

  console.log("[capturas] Públicas (desktop)");
  const desktop = await browser.newContext({ viewport: DESKTOP });
  const d = await desktop.newPage();
  await d.goto(BASE);
  await shot(d, "01-landing");
  await d.goto(`${BASE}/buscar?categoria=electricidad`);
  await shot(d, "02-busqueda");
  await desktop.close();

  console.log("[capturas] Públicas y flujo cliente (mobile)");
  const mobile = await browser.newContext({ viewport: MOBILE, deviceScaleFactor: 2 });
  const m = await mobile.newPage();
  await m.goto(`${BASE}/profesionales/electricidad-perez`);
  await shot(m, "03-perfil-profesional");

  await login(m, CLIENTE);
  await shot(m, "04-dashboard-cliente");

  await m.goto(`${BASE}/cliente/solicitudes`);
  await m.getByTestId("request-card-link").filter({ hasText: "Instalar 4 tomas" }).first().click();
  await m.waitForURL(/\/cliente\/solicitudes\/.+/, { timeout: 15000 });
  // Capturas por sección: con fullPage la bottom-nav fija se superpone al contenido.
  await m.getByTestId("quote-price").scrollIntoViewIfNeeded();
  await shot(m, "05-cotizacion");
  await m.locator("#mensajes").scrollIntoViewIfNeeded();
  await shot(m, "06-mensajes");
  await logout(m);
  await mobile.close();

  console.log("[capturas] Panel profesional (desktop)");
  const proCtx = await browser.newContext({ viewport: DESKTOP });
  const p = await proCtx.newPage();
  await login(p, PRO);
  await shot(p, "07-dashboard-profesional");
  await proCtx.close();

  await browser.close();
  console.log(`[capturas] Listo: ${OUT}/`);
}

main().catch((err) => {
  console.error("[capturas] Error:", err.message);
  console.error("¿Está la app corriendo en", BASE, "y la base con seed?");
  process.exit(1);
});
