// Config edge-safe de Auth.js: SIN Prisma ni bcrypt (la usa el middleware).
// La config completa (con Credentials) vive en ./index.ts.
import type { NextAuthConfig } from "next-auth";

export const authConfig = {
  pages: {
    signIn: "/auth/login",
    error: "/auth/error",
  },
  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60, // 7 días
    updateAge: 24 * 60 * 60,
  },
  callbacks: {
    // Claims mínimos: sub (id), role, name. Nada sensible en el token (SPEC §2.9).
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as "CLIENTE" | "PROFESIONAL" | "ADMIN";
      }
      return session;
    },
  },
  providers: [], // se agregan en ./index.ts (requieren Node runtime)
} satisfies NextAuthConfig;
