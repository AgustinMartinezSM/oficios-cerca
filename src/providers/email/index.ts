import { ConsoleEmailProvider } from "./console-email-provider";
import type { EmailProvider } from "./types";

let instance: EmailProvider | null = null;

/** Factory según env (EMAIL_PROVIDER). MVP: solo "console". */
export function getEmailProvider(): EmailProvider {
  if (!instance) {
    // Cuando exista otro proveedor: switch sobre process.env.EMAIL_PROVIDER
    instance = new ConsoleEmailProvider();
  }
  return instance;
}

export type { EmailMessage, EmailProvider } from "./types";
