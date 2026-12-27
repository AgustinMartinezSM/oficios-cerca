// Proxy (antes "middleware") = SOLO UX (primera barrera). La autorización REAL vive en los
// guards de cada layout y cada server action (defensa en profundidad, amenaza A9).
import NextAuth from "next-auth";
import { authConfig } from "@/server/auth/config";
import { HOME_BY_ROLE } from "@/lib/routes";

const { auth } = NextAuth(authConfig);

export default auth((req) => {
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

export const config = {
  matcher: ["/cliente/:path*", "/pro/:path*", "/admin/:path*"],
};
