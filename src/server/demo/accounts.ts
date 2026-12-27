import "server-only";
import { db } from "@/server/db";
import { DEMO_ACCOUNTS, isDemo, isDemoAccount } from "@/lib/demo";
import { shortSuffix, slugify } from "@/lib/slugs";
import type { VerifiedUser } from "@/server/auth/verify-credentials";

const USER = { id: true, email: true, name: true, role: true } as const;

/** El usuario con el que se entra a la demo, sin contraseña. Fuera de la demo, nunca devuelve nada. */
export async function demoUser(account: unknown, surname: unknown): Promise<VerifiedUser | null> {
  if (!isDemo()) return null;
  if (isDemoAccount(account)) {
    return db.user.findUnique({ where: { email: DEMO_ACCOUNTS[account].email }, select: USER });
  }
  if (account !== "nuevo") return null;

  const last = typeof surname === "string" ? surname.trim().slice(0, 18) : "";
  const businessName = last ? `Taller ${last}` : "Taller nuevo";
  const suffix = `${shortSuffix()}${shortSuffix()}`;
  return db.user.create({
    data: {
      name: last || "Profesional nuevo",
      email: `nuevo-${suffix}@demo.local`,
      passwordHash: "sin-contraseña",
      role: "PROFESIONAL",
      professionalProfile: { create: { businessName, slug: `${slugify(businessName)}-${suffix}` } },
    },
    select: USER,
  });
}
