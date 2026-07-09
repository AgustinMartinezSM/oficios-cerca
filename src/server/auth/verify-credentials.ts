import "server-only";
import { db } from "@/server/db";
import { verifyPassword } from "./password";

export interface VerifiedUser {
  id: string;
  email: string;
  name: string;
  role: "CLIENTE" | "PROFESIONAL" | "ADMIN";
}

/**
 * Verifica credenciales contra la DB. Devuelve null ante CUALQUIER fallo
 * (email inexistente, password errónea, cuenta suspendida) — mensaje único
 * en la UI y timing igualado con hash dummy (amenaza A6).
 */
export async function verifyCredentials(
  email: string,
  password: string
): Promise<VerifiedUser | null> {
  const user = await db.user.findUnique({
    where: { email: email.trim().toLowerCase() },
    select: { id: true, email: true, name: true, role: true, passwordHash: true, isActive: true },
  });

  // Siempre se compara contra ALGÚN hash (dummy si no existe el usuario).
  const valid = await verifyPassword(password, user?.passwordHash ?? null);
  if (!user || !valid) return null;
  if (!user.isActive) return null; // suspendido por admin: no puede iniciar sesión

  return { id: user.id, email: user.email, name: user.name, role: user.role };
}
