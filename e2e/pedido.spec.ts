import { expect, test, type Page } from "@playwright/test";
import { CLIENTE, loggedIn, seedUser } from "./helpers";

async function sendQuote(page: Page, title: string, price: string) {
  await page.goto("/pro/solicitudes");
  await page.getByTestId("request-card-link").filter({ hasText: title }).click();
  await expect(page.getByText("El cliente está comparando")).toBeVisible();
  await page.getByTestId("abrir-cotizar").click();
  await page.getByTestId("quote-price-input").fill(price);
  await page.getByTestId("quote-description-input").fill("Mano de obra y materiales menores incluidos.");
  await page.getByTestId("quote-availability-input").fill("El jueves a la mañana");
  await page.getByTestId("quote-submit").click();
  await expect(page.getByTestId("quote-price")).toHaveText(new RegExp(price.replace(".", "\\.")));
}

test("un pedido a tres profesionales, de principio a fin", async ({ browser }, info) => {
  test.setTimeout(90_000);
  const title = `Se corta la luz del comedor (${info.project.name})`;

  // El cliente escribe el pedido una vez y se lo manda a tres
  const client = await loggedIn(browser, CLIENTE);
  await client.goto("/cliente/solicitudes/nueva?pro=electricidad-del-puerto");
  await client.getByTestId("solicitud-titulo").fill(title);
  await client.getByTestId("solicitud-descripcion").fill("corto");
  await client.getByTestId("solicitud-ciudad").selectOption("mar-del-plata");
  const others = client.getByTestId("otros-profesionales").locator("label");
  await others.nth(0).click();
  await others.nth(1).click();
  await client.getByTestId("solicitud-submit").click();

  // Con un error, no se pierde nada de lo elegido
  await expect(client.locator("#sol-description-error")).toBeVisible();
  await expect(client.locator("input[name=otherProSlugs]:checked")).toHaveCount(2);
  await client
    .getByTestId("solicitud-descripcion")
    .fill("Salta la térmica cada vez que llueve. Casa de una planta.");
  await client.getByTestId("solicitud-submit").click();
  await expect(client).toHaveURL(/comparar/);
  const compareUrl = client.url().split("?")[0]!;

  // Dos responden; "58.500" son pesos, no cincuenta y ocho con cincuenta
  const [chosen, other] = await Promise.all([
    loggedIn(browser, seedUser("pro26@oficios.local")),
    loggedIn(browser, seedUser("pro25@oficios.local")),
  ]);
  await sendQuote(chosen, title, "58.500");
  await sendQuote(other, title, "74.000");

  // Compara y elige
  await client.goto(compareUrl);
  await client
    .getByTestId("comparar-opcion")
    .filter({ hasText: "58.500" })
    .getByTestId("aceptar-cotizacion")
    .click();
  await client.locator("dialog[open]").getByTestId("aceptar-cotizacion-confirmar").click();
  await expect(client.getByText(/Elegiste a/)).toBeVisible();

  // El que no fue elegido se entera y ya no puede hacer nada
  await other.reload();
  await expect(other.getByText("Esta vez el cliente eligió otro presupuesto").first()).toBeVisible();
  await expect(other.getByTestId("abrir-cotizar")).toHaveCount(0);

  // El elegido hace el trabajo
  await chosen.reload();
  for (const [step, next] of [
    ["empezar-trabajo", "finalizar-trabajo"],
    ["finalizar-trabajo", null],
  ] as const) {
    await chosen.getByTestId(step).click();
    await chosen.locator("dialog[open] button[type=submit]").click();
    await expect(chosen.getByTestId(step)).toHaveCount(0);
    if (next) await expect(chosen.getByTestId(next)).toBeVisible();
  }

  // Y recibe su reseña, que se ve en el perfil público
  await client.goto("/cliente/resenas");
  await client.locator("li").filter({ hasText: title }).getByTestId("dejar-resena-link").click();
  await client.getByTestId("estrella-5").check({ force: true });
  const comment = `Llegó puntual y dejó todo andando (${info.project.name}).`;
  await client.getByTestId("resena-comentario").fill(comment);
  await client.getByTestId("resena-publicar").click();
  await expect(client.getByTestId("resena-publicada")).toBeVisible();
  await client.locator('main a[href^="/profesionales/"]').first().click();
  await expect(client.getByText(comment)).toBeVisible();
});
