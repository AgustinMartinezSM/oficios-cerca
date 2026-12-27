/** Link que abre WhatsApp con el perfil listo para mandar; la persona elige a quién y lo envía ella. */
export function whatsappShareUrl(businessName: string, profileUrl: string): string {
  return `https://wa.me/?text=${encodeURIComponent(
    `Hola, soy ${businessName}. Acá podés ver mi trabajo y pedirme precio: ${profileUrl}`
  )}`;
}
