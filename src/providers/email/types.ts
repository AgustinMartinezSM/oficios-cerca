// Abstracción de email. MVP: ConsoleEmailProvider (log). Integrar Resend/SMTP después
// = nueva implementación + EMAIL_PROVIDER en .env; ningún caller cambia.
export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
}

export interface EmailProvider {
  send(msg: EmailMessage): Promise<void>;
}
