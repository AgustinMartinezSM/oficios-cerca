"use server";

import { redirect } from "next/navigation";
import { signIn } from "@/server/auth";
import { db } from "@/server/db";
import { checkRateLimit, getClientIp } from "@/server/rate-limit";
import { DEMO_ACCOUNTS, demoDestination, isDemo, isDemoAccount } from "@/lib/demo";
import { HOME_BY_ROLE, safeCallbackPath } from "@/lib/routes";
import { renewDemo } from "../../../prisma/demo";

/** Entra a la demo con la cuenta del botón que se tocó. */
export async function entrarDemo(formData: FormData): Promise<void> {
  if (!isDemo()) redirect("/auth/login");
  const account = formData.get("cuenta");
  const surname = formData.get("apellido");
  const callback = formData.get("callbackUrl");

  if (!checkRateLimit("demo", await getClientIp())) redirect("/auth/login?espera=1");
  await renewDemo(db, { entering: true });
  await signIn("demo", {
    cuenta: String(account),
    apellido: typeof surname === "string" ? surname : "",
    redirect: false,
  });

  if (!isDemoAccount(account)) redirect("/pro/onboarding");
  const { role } = DEMO_ACCOUNTS[account];
  redirect(
    demoDestination(
      role,
      safeCallbackPath(typeof callback === "string" ? callback : null, ""),
      HOME_BY_ROLE[role]!
    )
  );
}
