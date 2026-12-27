// Proxy (antes "middleware") = SOLO UX (primera barrera). La autorización REAL vive en los
// guards de cada layout y cada server action (defensa en profundidad, amenaza A9).
import type { NextFetchEvent, NextRequest } from "next/server";
import NextAuth from "next-auth";
import { authConfig } from "@/server/auth/config";
import { HOME_BY_ROLE } from "@/lib/routes";

const { auth } = NextAuth(authConfig);

const guard = auth((req) => {
  const { nextUrl } = req;
  const user = req.auth?.user;
  const path = nextUrl.pathname;

  const requiredRole = path.startsWith("/admin")
    ? "ADMIN"
    : path.startsWith("/pro")
      ? "PROFESIONAL"
      : path.startsWith("/cliente")
        ? "CLIENTE"
        : null;

  if (!requiredRole) return;

  if (!user) {
    const login = new URL("/auth/login", nextUrl);
    login.searchParams.set("callbackUrl", path + nextUrl.search);
    return Response.redirect(login);
  }

  if (user.role !== requiredRole) {
    return Response.redirect(new URL(HOME_BY_ROLE[user.role] ?? "/", nextUrl));
  }
});

/**
 * Auth.js renueva la cookie de sesión en cada respuesta. En las precargas eso es un problema: una que
 * salió antes de cambiar de cuenta (o de cerrar sesión) y llega después, pisa la sesión nueva con la
 * vieja. Por eso solo se renueva al abrir una página entera.
 */
export default async function proxy(req: NextRequest, event: NextFetchEvent) {
  const res = await (guard as unknown as (r: NextRequest, e: NextFetchEvent) => Promise<Response>)(req, event);
  if (req.headers.get("sec-fetch-dest") !== "document") {
    res.headers.delete("set-cookie");
    res.headers.delete("x-middleware-set-cookie");
  }
  return res;
}

export const config = {
  matcher: ["/cliente/:path*", "/pro/:path*", "/admin/:path*"],
};
