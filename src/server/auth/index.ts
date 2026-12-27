import "server-only";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { authConfig } from "./config";
import { isDemo } from "@/lib/demo";
import { demoUser } from "@/server/demo/accounts";
import { verifyCredentials } from "./verify-credentials";

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1).max(72),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(credentials) {
        const parsed = credentialsSchema.safeParse(credentials);
        if (!parsed.success) return null;
        const user = await verifyCredentials(parsed.data.email, parsed.data.password);
        if (!user) return null;
        return { id: user.id, email: user.email, name: user.name, role: user.role };
      },
    }),
    // Solo en la demo en línea: con DEMO_MODE apagado, este ingreso no existe.
    ...(isDemo()
      ? [
          Credentials({
            id: "demo",
            credentials: { cuenta: {}, apellido: {} },
            authorize: (credentials) => demoUser(credentials?.cuenta, credentials?.apellido),
          }),
        ]
      : []),
  ],
});
