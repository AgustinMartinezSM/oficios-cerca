"use server";

import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { z } from "zod";
import { signIn, signOut } from "@/server/auth";
import { db } from "@/server/db";
import { hashPassword } from "@/server/auth/password";
import { checkRateLimit, getClientIp, RATE_LIMIT_MESSAGE } from "@/server/rate-limit";
import { loginSchema, registerSchema } from "@/validators/auth";
import { isDemo } from "@/lib/demo";
import { HOME_BY_ROLE, safeCallbackPath, withCallback } from "@/lib/routes";
import { slugify, shortSuffix } from "@/lib/slugs";
import type { ActionResult } from "@/types/actions";

const CREDENTIALS_ERROR = "Email o contraseña incorrectos. Revisá los datos e intentá de nuevo.";
// Fallback para conflictos no atribuibles a un campo (p. ej. carrera de unicidad). Cuando sí
// sabemos que el email está tomado lo decimos explícito (fieldErrors.email, más abajo): sin eso
// la persona no sabe qué corregir. Compromiso deliberado — la no-enumeración (amenaza A6) se
// respeta estricta en el login; en el registro pesa más la usabilidad.
const REGISTER_CONFLICT =
  "No pudimos completar el registro con esos datos. Si ya tenés cuenta, iniciá sesión.";

export async function registrarUsuario(
  _prev: ActionResult<never> | null,
  formData: FormData
): Promise<ActionResult<never>> {
  // En la demo no se guardan datos de personas reales.
  if (isDemo()) return { ok: false, error: "En la demo no hace falta crear una cuenta." };

  const ip = await getClientIp();
  if (!checkRateLimit("registro", ip)) {
    return { ok: false, error: RATE_LIMIT_MESSAGE };
  }

  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    role: formData.get("role"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: "Revisá los datos marcados.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }
  const { name, email, password, role } = parsed.data;
  const callbackRaw = formData.get("callbackUrl");
  const callbackUrl = safeCallbackPath(typeof callbackRaw === "string" ? callbackRaw : null, "");

  const existing = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) {
    return {
      ok: false,
      error: REGISTER_CONFLICT,
      fieldErrors: { email: ["Ya existe una cuenta con ese email. ¿Querés ingresar?"] },
    };
  }

  const passwordHash = await hashPassword(password);
  try {
    await db.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { name, email, passwordHash, role },
        select: { id: true },
      });
      if (role === "PROFESIONAL") {
        // Perfil esqueleto (SPEC §2.7): el onboarding lo completa; no lista hasta entonces.
        await tx.professionalProfile.create({
          data: {
            userId: user.id,
            businessName: name,
            slug: `${slugify(name)}-${shortSuffix()}`,
          },
        });
      }
    });
  } catch {
    // Carrera de unicidad u otro fallo: mismo mensaje genérico.
    return { ok: false, error: REGISTER_CONFLICT };
  }

  try {
    await signIn("credentials", { email, password, redirect: false });
  } catch (err) {
    if (err instanceof AuthError) {
      // Muy raro (recién creado): que ingrese manualmente.
      redirect(withCallback("/auth/login", callbackUrl));
    }
    throw err; // NEXT_REDIRECT y otros se re-lanzan SIEMPRE
  }

  // El profesional siempre completa su perfil; el cliente vuelve a lo que estaba haciendo.
  redirect(role === "PROFESIONAL" ? "/pro/onboarding" : callbackUrl || "/cliente");
}

export async function iniciarSesion(
  _prev: ActionResult<never> | null,
  formData: FormData
): Promise<ActionResult<never>> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    callbackUrl: formData.get("callbackUrl") ?? undefined,
  });
  if (!parsed.success) {
    return { ok: false, error: CREDENTIALS_ERROR };
  }
  const { email, password, callbackUrl } = parsed.data;

  const ip = await getClientIp();
  if (!checkRateLimit("login", `${ip}:${email}`) || !checkRateLimit("login-ip", ip)) {
    return { ok: false, error: RATE_LIMIT_MESSAGE };
  }

  try {
    await signIn("credentials", { email, password, redirect: false });
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, error: CREDENTIALS_ERROR };
    }
    throw err;
  }

  // Redirect por rol; callbackUrl solo si es un path interno seguro (A8).
  const user = await db.user.findUnique({ where: { email }, select: { role: true } });
  const home = user ? (HOME_BY_ROLE[user.role] ?? "/") : "/";
  redirect(safeCallbackPath(callbackUrl, home));
}

export async function cerrarSesion(): Promise<void> {
  try {
    await signOut({ redirect: false });
  } catch (err) {
    if (!(err instanceof AuthError)) throw err;
  }
  redirect("/");
}
