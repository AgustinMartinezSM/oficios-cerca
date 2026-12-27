"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Cartel, CartelLibre } from "@/components/feature/cartel/cartel";
import { Select } from "@/components/ui/select";
import { buttonStyles } from "@/components/ui/button";
import { homeSignKey } from "@/lib/cartel";
import type { CategoryRefDTO, CityRefDTO, HomeSignsDTO } from "@/types/dto";

export interface HeroSearchProps {
  /** Título y bajada: vienen del servidor. */
  children: ReactNode;
  categories: CategoryRefDTO[];
  cities: CityRefDTO[];
  signs: HomeSignsDTO;
  defaults: { categoria: string; ciudad: string };
}

/**
 * Buscador de la portada. Es un form GET nativo (sin JavaScript busca igual); con JavaScript,
 * además, el cartel de al lado cambia según el oficio y la ciudad elegidos.
 */
export function HeroSearch({ children, categories, cities, signs, defaults }: HeroSearchProps) {
  const [category, setCategory] = useState(defaults.categoria);
  const [city, setCity] = useState(defaults.ciudad);
  const categoryRef = useRef<HTMLSelectElement>(null);
  const cityRef = useRef<HTMLSelectElement>(null);
  // Con conexión lenta se puede elegir antes de que cargue el código: se toma lo que ya está elegido.
  useEffect(() => {
    if (categoryRef.current) setCategory(categoryRef.current.value);
    if (cityRef.current) setCity(cityRef.current.value);
  }, []);

  const slug = signs.best[homeSignKey(category, city)]?.slug;
  const pro = signs.pros.find((p) => p.slug === slug);
  const trade = categories.find((c) => c.slug === category)?.name ?? "Tu oficio";
  const place = cities.find((c) => c.slug === city)?.name;

  return (
    <div className="mx-auto grid max-w-6xl items-center gap-x-14 gap-y-7 px-4 pb-6 pt-8 sm:px-6 lg:grid-cols-2 lg:pb-8 lg:pt-14">
      <div className="space-y-5">
        {children}
        <form
          action="/buscar"
          method="get"
          role="search"
          aria-label="Buscar profesionales"
          className="grid gap-4 rounded-md bg-cal p-4 text-ink-900 sm:grid-cols-2 sm:p-5"
        >
          <Select
            ref={categoryRef}
            label="Necesito"
            name="categoria"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            data-testid="search-categoria"
          >
            <option value="">Todos los oficios</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </Select>
          <Select
            ref={cityRef}
            label="En"
            name="ciudad"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            data-testid="search-ciudad"
          >
            <option value="">Todas las ciudades</option>
            {cities.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </Select>
          <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-[15px] sm:col-span-2">
            <input type="checkbox" name="urgencias" value="1" className="size-5 accent-brand-600" />
            Lo necesito hoy (urgencia 24 h)
          </label>
          <button
            type="submit"
            className={buttonStyles({ size: "lg", fullWidth: true, className: "sm:col-span-2" })}
            data-testid="search-submit"
          >
            Ver quién trabaja cerca
          </button>
        </form>
      </div>
      <div key={slug ?? `${category}|${city}`} className="cuelga mx-auto w-full max-w-lg px-2 sm:px-0" data-testid="hero-cartel">
        {pro ? <Cartel pro={pro} /> : <CartelLibre detail={place ? `${trade} en ${place}` : trade} />}
      </div>
    </div>
  );
}
