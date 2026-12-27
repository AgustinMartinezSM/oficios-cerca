import { describe, expect, it } from "vitest";
import { demoDestination } from "@/lib/demo";

describe("demoDestination", () => {
  it("respeta a dónde iba si la página es de ese rol o es pública", () => {
    expect(demoDestination("CLIENTE", "/cliente/solicitudes/nueva?pro=x", "/cliente")).toBe(
      "/cliente/solicitudes/nueva?pro=x"
    );
    expect(demoDestination("CLIENTE", "/profesionales/clima-sur", "/cliente")).toBe(
      "/profesionales/clima-sur"
    );
  });
  it("si la página es de otro rol, o no hay, va al inicio del suyo", () => {
    expect(demoDestination("ADMIN", "/cliente/favoritos", "/admin")).toBe("/admin");
    expect(demoDestination("CLIENTE", "/pro", "/cliente")).toBe("/cliente");
    expect(demoDestination("CLIENTE", "", "/cliente")).toBe("/cliente");
  });
});
