import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/server/auth";
import { db } from "@/server/db";
import { HOME_BY_ROLE } from "@/lib/routes";

export type Role = "CLIENTE" | "PROFESIONAL" | "ADMIN";

export interface SessionUser {
  id: string;
  role: Role;
  name: string;
}

/** Error de autorización para server actions (se mapea a ActionResult, nunca al cliente crudo). */
export class AuthzError extends Error {
  constructor(public code: "UNAUTHENTICATED" | "FORBIDDEN") {
    super(code);
    this.name = "AuthzError";
  }
}

/**
 * Sesión actual VERIFICADA contra la DB, o null. Un JWT vigente cuyo usuario fue
 * borrado o suspendido cuenta como "sin sesión" — si no, un token stale produce
 * loops de redirect entre el panel y el login (bug encontrado en smoke del Hito 6)
 * y usuarios suspendidos seguirían operando (amenaza A10).
 *
 * `cache()` deduplica por request: layout + página + cada requireRole de una action
 * comparten una sola consulta, sin perder la verificación contra la DB.
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const session = await auth();
  const u = session?.user;
  if (!u?.id || !u.role) return null;

  const dbUser = await db.user.findUnique({
    where: { id: u.id },
    select: { id: true, role: true, name: true, isActive: true },
  });
  if (!dbUser || !dbUser.isActive) return null;
  return { id: dbUser.id, role: dbUser.role, name: dbUser.name };
});

/**
 * Guard para SERVER ACTIONS: sesión verificada en DB + rol REAL de DB.
 * Lanza AuthzError; las actions la capturan y devuelven ActionResult.
 */
export async function requireRole(role: Role): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new AuthzError("UNAUTHENTICATED");
  if (user.role !== role) throw new AuthzError("FORBIDDEN");
  return user;
}

export interface ProContext {
  user: SessionUser;
  profileId: string;
  onboardingCompleted: boolean;
}

/** Guard de profesional: rol + su ProfessionalProfile (el perfil propio, jamás por input). */
export async function requireProProfile(): Promise<ProContext> {
  const user = await requireRole("PROFESIONAL");
  const profile = await db.professionalProfile.findUnique({
    where: { userId: user.id },
    select: { id: true, onboardingCompleted: true },
  });
  if (!profile) throw new AuthzError("FORBIDDEN");
  return { user, profileId: profile.id, onboardingCompleted: profile.onboardingCompleted };
}

/** Guard para LAYOUTS/PÁGINAS: igual que requireRole pero redirige en vez de lanzar. */
export async function requireRoleOrRedirect(role: Role): Promise<SessionUser> {
  try {
    return await requireRole(role);
  } catch (err) {
    if (err instanceof AuthzError) {
      if (err.code === "UNAUTHENTICATED") redirect("/auth/login");
      const current = await getSessionUser();
      redirect(current ? (HOME_BY_ROLE[current.role] ?? "/") : "/");
    }
    throw err;
  }
}

/** Mensajes de error de autorización para ActionResult (sin filtrar detalles). */
export function authzMessage(err: AuthzError): string {
  return err.code === "UNAUTHENTICATED"
    ? "Tu sesión expiró o no iniciaste sesión. Ingresá de nuevo."
    : "No tenés permiso para hacer esta acción.";
}
