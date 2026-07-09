import "server-only";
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

/** Sesión actual o null. Nunca leer cookies a mano fuera de acá. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await auth();
  const u = session?.user;
  if (!u?.id || !u.role) return null;
  return { id: u.id, role: u.role, name: u.name ?? "" };
}

/**
 * Guard para SERVER ACTIONS: sesión + rol + recarga del User desde la DB
 * (verifica isActive y rol REAL — mitiga JWT stale/baneo, amenaza A10).
 * Lanza AuthzError; las actions la capturan y devuelven ActionResult.
 */
export async function requireRole(role: Role): Promise<SessionUser> {
  const sessionUser = await getSessionUser();
  if (!sessionUser) throw new AuthzError("UNAUTHENTICATED");

  const dbUser = await db.user.findUnique({
    where: { id: sessionUser.id },
    select: { id: true, role: true, name: true, isActive: true },
  });
  if (!dbUser || !dbUser.isActive) throw new AuthzError("UNAUTHENTICATED");
  if (dbUser.role !== role) throw new AuthzError("FORBIDDEN");

  return { id: dbUser.id, role: dbUser.role, name: dbUser.name };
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
