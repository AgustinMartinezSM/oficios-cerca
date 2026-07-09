import { describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { toggleFavorito } from "@/server/actions/favorites";
import { getFavorites, isFavorite } from "@/server/data/favorites";
import { actuarComo, crearUsuario, fixtureMarketplace } from "./helpers";

function fd(proSlug: string) {
  const form = new FormData();
  form.set("proSlug", proSlug);
  return form;
}

describe("favoritos (módulo 7)", () => {
  it("toggle: agrega, quita y no duplica (unicidad por PK compuesta)", async () => {
    const f = await fixtureMarketplace();
    actuarComo({ id: f.cliente.id, role: "CLIENTE" });

    const add = await toggleFavorito(null, fd("electro-pro"));
    expect(add.ok && add.data.isFavorite).toBe(true);
    expect(await isFavorite(f.cliente.id, "electro-pro")).toBe(true);
    expect(await db.favorite.count()).toBe(1);

    const remove = await toggleFavorito(null, fd("electro-pro"));
    expect(remove.ok && !("error" in remove) && remove.data.isFavorite).toBe(false);
    expect(await db.favorite.count()).toBe(0);
  });

  it("solo CLIENTE puede tocar favoritos; el clientId sale de la sesión", async () => {
    const f = await fixtureMarketplace();
    actuarComo({ id: f.pro.user.id, role: "PROFESIONAL" });
    const result = await toggleFavorito(null, fd("electro-pro"));
    expect(result.ok).toBe(false);
  });

  it("cada cliente ve SOLO sus favoritos", async () => {
    const f = await fixtureMarketplace();
    const otro = await crearUsuario({ email: "otro@test.local", role: "CLIENTE" });

    actuarComo({ id: f.cliente.id, role: "CLIENTE" });
    await toggleFavorito(null, fd("electro-pro"));

    expect(await getFavorites(f.cliente.id)).toHaveLength(1);
    expect(await getFavorites(otro.id)).toHaveLength(0);
  });

  it("no se puede favoritar un perfil no listado", async () => {
    const f = await fixtureMarketplace();
    await db.professionalProfile.update({
      where: { id: f.pro.profile.id },
      data: { onboardingCompleted: false },
    });
    actuarComo({ id: f.cliente.id, role: "CLIENTE" });
    const result = await toggleFavorito(null, fd("electro-pro"));
    expect(result.ok).toBe(false);
  });
});
