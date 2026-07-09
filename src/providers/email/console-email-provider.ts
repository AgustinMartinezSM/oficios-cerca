import type { EmailMessage, EmailProvider } from "./types";

/** Provider de desarrollo: loguea el email a stdout con prefijo [EMAIL]. */
export class ConsoleEmailProvider implements EmailProvider {
  async send(msg: EmailMessage): Promise<void> {
    console.log(
      `[EMAIL] para: ${msg.to}\n[EMAIL] asunto: ${msg.subject}\n[EMAIL] ${msg.text.replaceAll("\n", "\n[EMAIL] ")}`
    );
  }
}
