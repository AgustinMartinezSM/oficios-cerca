import "server-only";
import bcrypt from "bcryptjs";

// Cost único (SPEC §2.9): 10 en dev/prod; 4 en tests para no ralentizar la suite.
export const BCRYPT_COST = process.env.NODE_ENV === "test" ? 4 : 10;

// Hash de "contraseña imposible": se compara contra esto cuando el email no existe,
// para igualar el timing del login y no revelar qué emails están registrados (A6).
const DUMMY_HASH = bcrypt.hashSync("timing-equalizer-dummy", BCRYPT_COST);

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_COST);
}

export function verifyPassword(plain: string, hash: string | null): Promise<boolean> {
  return bcrypt.compare(plain, hash ?? DUMMY_HASH);
}
