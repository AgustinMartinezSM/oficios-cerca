import { describe, expect, it } from "vitest";
import { whatsappShareUrl } from "@/lib/share";

describe("whatsappShareUrl", () => {
  it("arma el mensaje con el nombre y la dirección, sin romperse con símbolos", () => {
    const url = new URL(whatsappShareUrl("Gómez & Hijos", "https://ejemplo.com/profesionales/gomez"));
    expect(url.origin + url.pathname).toBe("https://wa.me/");
    expect(url.searchParams.get("text")).toBe(
      "Hola, soy Gómez & Hijos. Acá podés ver mi trabajo y pedirme precio: https://ejemplo.com/profesionales/gomez"
    );
  });
});
