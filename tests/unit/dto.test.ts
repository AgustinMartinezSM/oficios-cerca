// Tests del contrato de PRIVACIDAD de los DTOs públicos (SPEC §7) —
// si esto falla, hay datos sensibles filtrándose a la UI pública.
import { describe, expect, it } from "vitest";
import {
  toProfessionalCardDTO,
  toProfessionalProfileDTO,
  toPublicReviewDTO,
  computeRespondsFast,
  toNumber,
  type ProfessionalProfileInput,
} from "@/lib/dto";

const decimal = (n: number) => ({ toNumber: () => n });

function profileInput(overrides: Partial<ProfessionalProfileInput> = {}): ProfessionalProfileInput {
  return {
    slug: "electricidad-perez",
    businessName: "Electricidad Pérez",
    bio: "Electricista matriculado.",
    signPhrase: null,
    verificationStatus: "VERIFICADO",
    acceptsUrgent: true,
    ratingAvg: decimal(4.75),
    ratingCount: 8,
    user: { avatarUrl: null },
    categories: [{ category: { slug: "electricidad", name: "Electricidad", icon: "zap" } }],
    serviceAreas: [{ city: { name: "Buenos Aires" } }],
    yearsExperience: 12,
    phone: "+54 11 4555-0100",
    phoneVisible: true,
    baseCity: { name: "Buenos Aires" },
    portfolioItems: [],
    ...overrides,
  };
}

// Valores peligrosos concretos: se chequea que NINGUNO llegue al JSON del DTO.
// El teléfono queda afuera a propósito: es opt-in del pro y sí puede viajar.
const PRIVADO = {
  email: "pro.privado@test.local",
  passwordHash: "$2b$12$hashquejamasdebesalir",
  approxAddress: "Av. Siempreviva 742, Springfield",
} as const;

/**
 * Fila "sucia" estilo Prisma: lo que llega con un `include: { user: true }`
 * descuidado, que arrastra la fila entera de User y la dirección de la solicitud.
 * El mapper tipado no los acepta, por eso el cast: la gracia es que si alguien
 * agrega esos campos al DTO, el test de abajo falla.
 */
function filaConCamposPrivados(): ProfessionalProfileInput {
  return {
    ...profileInput(),
    user: {
      avatarUrl: null,
      email: PRIVADO.email,
      passwordHash: PRIVADO.passwordHash,
      role: "PROFESIONAL",
      isActive: true,
    },
    approxAddress: PRIVADO.approxAddress,
    jobRequests: [{ title: "Arreglo de prueba", approxAddress: PRIVADO.approxAddress }],
  } as unknown as ProfessionalProfileInput;
}

describe("privacidad de DTOs", () => {
  it("teléfono OCULTO jamás viaja en el DTO (phoneVisible=false → phone null)", () => {
    const dto = toProfessionalProfileDTO(profileInput({ phoneVisible: false }), { respondsFast: false });
    expect(dto.phone).toBeNull();
  });

  it("teléfono visible sí se muestra (opt-in del profesional)", () => {
    const dto = toProfessionalProfileDTO(profileInput(), { respondsFast: false });
    expect(dto.phone).toBe("+54 11 4555-0100");
  });

  it("ningún DTO expone email, passwordHash ni dirección aunque la fila los traiga", () => {
    const fila = filaConCamposPrivados();
    // Precondición: si el fixture dejara de traer datos peligrosos, el test
    // pasaría por vacío y no garantizaría nada.
    const entrada = JSON.stringify(fila).toLowerCase();
    for (const valor of Object.values(PRIVADO)) expect(entrada).toContain(valor.toLowerCase());

    const card = toProfessionalCardDTO(fila);
    const profile = toProfessionalProfileDTO(fila, { respondsFast: true });
    for (const dto of [card, profile]) {
      const json = JSON.stringify(dto).toLowerCase();
      // claves prohibidas ("approxaddress" cubre "approx" y "address")
      for (const clave of ["email", "password", "address", "approx"]) {
        expect(json).not.toContain(clave);
      }
      // y los valores concretos que venían en la fila
      for (const valor of Object.values(PRIVADO)) expect(json).not.toContain(valor.toLowerCase());
    }
  });

  it("las reseñas públicas semianonimizan al autor", () => {
    const dto = toPublicReviewDTO({
      id: "r1",
      rating: 5,
      comment: "Excelente.",
      createdAt: new Date("2026-07-01"),
      author: { name: "María González" },
    });
    expect(dto.authorName).toBe("María G.");
    expect(JSON.stringify(dto)).not.toContain("González");
  });
});

describe("conversión de Decimal (Prisma → number)", () => {
  it("convierte objetos Decimal-like, strings y numbers", () => {
    expect(toNumber(decimal(4.75))).toBe(4.75);
    expect(toNumber("3.5")).toBe(3.5);
    expect(toNumber(2)).toBe(2);
  });

  it("los DTOs nunca contienen instancias Decimal (romperían el render de client components)", () => {
    const dto = toProfessionalCardDTO(profileInput());
    expect(typeof dto.ratingAvg).toBe("number");
  });

  it("ratingCount 0 ⇒ ratingAvg null (la UI muestra 'Nuevo', nunca lee el promedio)", () => {
    const dto = toProfessionalCardDTO(profileInput({ ratingCount: 0, ratingAvg: decimal(0) }));
    expect(dto.ratingAvg).toBeNull();
    expect(dto.ratingCount).toBe(0);
  });
});

describe("computeRespondsFast", () => {
  const pair = (hours: number) => ({
    requestCreatedAt: new Date("2026-07-01T00:00:00Z"),
    quoteCreatedAt: new Date(new Date("2026-07-01T00:00:00Z").getTime() + hours * 3_600_000),
  });

  it("mediana < 24 h con muestras suficientes → true", () => {
    expect(computeRespondsFast([pair(2), pair(5), pair(30)])).toBe(true);
  });

  it("mediana >= 24 h → false", () => {
    expect(computeRespondsFast([pair(30), pair(48), pair(2)])).toBe(false);
  });

  it("con menos de 3 muestras no se otorga el badge", () => {
    expect(computeRespondsFast([pair(1), pair(1)])).toBe(false);
    expect(computeRespondsFast([])).toBe(false);
  });
});
