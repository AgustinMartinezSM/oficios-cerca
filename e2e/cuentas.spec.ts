import { expect, test } from "@playwright/test";
import { ADMIN, CLIENTE, loggedIn, newVisitor, PROFESIONAL } from "./helpers";

test("quien crea la cuenta para pedir precio vuelve al profesional que había elegido", async ({
  browser,
}) => {
  const page = await newVisitor(browser);
  await page.goto("/profesionales/clima-sur");
  await page.locator('a[href*="/cliente/solicitudes/nueva"]:visible').first().click();
  await page.getByRole("link", { name: "Registrate" }).click();
  await page.locator("#registro-nombre").fill("Rosa Medina");
  await page.locator("#registro-email").fill(`rosa-${Date.now()}@ejemplo.local`);
  await page.locator("#registro-password").fill("Prueba1234");
  await page.getByTestId("registro-submit").click();
  await expect(page).toHaveURL(/\/cliente\/solicitudes\/nueva\?pro=clima-sur/);
});

test("un profesional nuevo arma su perfil y cuelga su cartel", async ({ browser }) => {
  const page = await newVisitor(browser);
  await page.goto("/auth/registro?rol=profesional");
  await page.locator("#registro-nombre").fill("Rosa Medina");
  await page.locator("#registro-email").fill(`pinturas-${Date.now()}@ejemplo.local`);
  await page.locator("#registro-password").fill("Prueba1234");
  await page.getByTestId("registro-submit").click();

  await page.getByTestId("ob-business-name").fill("Pinturas Medina");
  await page.getByText("Pintura", { exact: true }).click();
  await page.getByTestId("ob-years").selectOption("5");
  await page.getByTestId("ob-paso1-submit").click();
  await page.getByTestId("ob-base-city").selectOption("mar-del-plata");
  await page.getByText("Lunes", { exact: true }).click();
  await page.getByText(/^Mañana/).click();
  await page.getByTestId("ob-paso2-submit").click();
  await page
    .getByTestId("ob-bio")
    .fill("Pinto casas y departamentos hace años. Cuido los muebles y dejo todo limpio.");
  await page.getByTestId("ob-frase").fill("Sin olor y sin manchas");
  await expect(page.getByTestId("cartel-previa")).toContainText("Sin olor y sin manchas");
  await page.getByTestId("ob-paso3-submit").click();
  await page.getByTestId("ob-publicar").click();
  await expect(page).toHaveURL(/publicado=1/);

  // Ya aparece para cualquiera que busque pintores en su ciudad
  const visitor = await newVisitor(browser);
  await visitor.goto("/buscar?categoria=pintura&ciudad=mar-del-plata");
  await expect(
    visitor
      .locator('a[href^="/profesionales/pinturas-medina"], a[href^="/profesionales/rosa-medina"]')
      .first()
  ).toBeAttached();
});

test("cada rol entra solo a su panel", async ({ browser }) => {
  const client = await loggedIn(browser, CLIENTE);
  for (const path of ["/admin", "/pro"]) {
    await client.goto(path);
    await expect(client).toHaveURL(/\/cliente$/);
  }
  const visitor = await newVisitor(browser);
  await visitor.goto("/admin/reportes");
  await expect(visitor).toHaveURL(/\/auth\/login/);
});

test("al cerrar sesión, una página precargada que llega tarde no la vuelve a abrir", async ({ browser }) => {
  const page = await loggedIn(browser, CLIENTE);
  // La respuesta sale del servidor con la sesión abierta y llega después de cerrarla
  await page.route("**/*_rsc=*", async (route) => {
    const response = await route.fetch().catch(() => null);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await (response ? route.fulfill({ response }) : route.abort()).catch(() => {});
  });
  await page.goto("/cliente");
  await page.waitForTimeout(500);
  await page.getByTestId("user-menu").click();
  await page.getByTestId("menu-cerrar-sesion").click();
  await expect(page).toHaveURL(/\/$/);
  await page.waitForTimeout(2500);
  await page.goto("/cliente");
  await expect(page).toHaveURL(/\/auth\/login/);
});

test("la hoja para imprimir lleva el cartel y el código al perfil", async ({ browser }) => {
  const page = await loggedIn(browser, PROFESIONAL);
  await page.goto("/pro/perfil");
  await page.getByTestId("ir-a-cartel").click();
  await expect(page.getByTestId("hoja")).toContainText("/profesionales/electricidad-perez");
  await expect(page.getByRole("img", { name: /Código QR/ })).toBeVisible();
  const share = new URL((await page.getByTestId("compartir-whatsapp").getAttribute("href"))!);
  expect(share.searchParams.get("text")).toContain("/profesionales/electricidad-perez");
});

test("el dueño verifica a un profesional y le aparece la chapita", async ({ browser }) => {
  const admin = await loggedIn(browser, ADMIN);
  await admin.goto("/admin/verificaciones");
  const item = admin.getByTestId("verificacion").filter({ hasText: "Jardinería Atlántica" });
  const profile = await item.locator('a[href^="/profesionales/"]').first().getAttribute("href");
  const visitor = await newVisitor(browser);
  const badge = visitor.getByText("Verificado", { exact: true });
  await visitor.goto(profile!);
  await expect(badge).toHaveCount(0);

  await item.getByTestId("verificar").click();
  await admin.locator("dialog[open]").getByTestId("verificar-confirmar").click();
  await expect(admin.getByText("Listo: el perfil")).toBeVisible();

  await visitor.reload();
  await expect(badge.first()).toBeVisible();
});
