import { expect, type Browser, type Page } from "@playwright/test";

export const CLIENTE = { email: "cliente@oficios.local", password: "Cliente123!" };
export const PROFESIONAL = { email: "profesional@oficios.local", password: "Pro12345!" };
export const ADMIN = { email: "admin@oficios.local", password: "Admin123!" };
export const seedUser = (email: string) => ({ email, password: "Seed1234!" });

let visits = 0;

/** Una persona nueva con su propio navegador. Cada una llega desde otra IP, por el límite de intentos. */
export async function newVisitor(browser: Browser): Promise<Page> {
  visits += 1;
  const context = await browser.newContext({
    extraHTTPHeaders: { "x-forwarded-for": `10.20.${process.pid % 250}.${visits}` },
  });
  return context.newPage();
}

export async function login(page: Page, user: { email: string; password: string }) {
  await page.goto("/auth/login");
  await page.getByTestId("login-email").fill(user.email);
  await page.getByTestId("login-password").fill(user.password);
  await page.getByTestId("login-submit").click();
  await expect(page).toHaveURL(/\/(cliente|pro|admin)$/);
}

export async function loggedIn(browser: Browser, user: { email: string; password: string }) {
  const page = await newVisitor(browser);
  await login(page, user);
  return page;
}
