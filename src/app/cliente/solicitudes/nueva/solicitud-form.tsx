"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Lock, Zap } from "lucide-react";
import { clsx } from "clsx";
import { crearSolicitud } from "@/server/actions/job-requests";
import { useFormAction } from "@/hooks/use-form-action";
import { Cartel } from "@/components/feature/cartel/cartel";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { Select } from "@/components/ui/select";
import { FormAlert } from "@/components/ui/form-alert";
import { OtrosProfesionales } from "./otros-profesionales";
import type { SignInput } from "@/lib/cartel";
import type { AlternativeProDTO, CityRefDTO } from "@/types/dto";

const H2 = "font-display text-2xl text-ink-900";
const MAX_SUGGESTIONS = 4;
const listFormat = new Intl.ListFormat("es-AR", { type: "conjunction" });

export function SolicitudForm({
  pro,
  categories,
  cities,
  alternatives,
  defaults,
}: {
  pro: { slug: string; businessName: string; sign: SignInput };
  categories: Array<{ slug: string; name: string }>;
  /** Solo las ciudades donde trabaja este profesional */
  cities: CityRefDTO[];
  /** Otros con algún oficio y alguna ciudad en común */
  alternatives: AlternativeProDTO[];
  /** Lo que ya eligió en la búsqueda */
  defaults: { category?: string; city?: string; others: string[] };
}) {
  const { state, pending, formProps } = useFormAction(crearSolicitud);
  const fieldErrors = state && !state.ok ? state.fieldErrors : undefined;
  const [category, setCategory] = useState(defaults.category ?? categories[0]?.slug ?? "");
  const [city, setCity] = useState(defaults.city ?? "");
  const [others, setOthers] = useState<string[]>(defaults.others);

  // Con conexión lenta se puede elegir antes de que cargue el código: se toma lo que ya está elegido.
  const categoryRef = useRef<HTMLSelectElement>(null);
  const cityRef = useRef<HTMLSelectElement>(null);
  useEffect(() => {
    if (categoryRef.current) setCategory(categoryRef.current.value);
    if (cityRef.current) setCity(cityRef.current.value);
  }, []);

  const options = alternatives
    .filter((p) => p.categorySlugs.includes(category) && p.citySlugs.includes(city))
    // Los que ya venían elegidos van primero, para que no queden afuera de la lista
    .sort((a, b) => Number(defaults.others.includes(b.slug)) - Number(defaults.others.includes(a.slug)))
    .slice(0, MAX_SUGGESTIONS);
  // Si cambia el oficio o la ciudad, quedan elegidos solo los que siguen en la lista.
  const selected = others.filter((slug) => options.some((p) => p.slug === slug));
  const recipients = selected.length + 1;
  const signs = [pro.sign, ...options.filter((p) => selected.includes(p.slug)).map((p) => p.sign)];

  return (
    <form {...formProps} className="space-y-5" noValidate>
      {state && !state.ok && <FormAlert>{state.error}</FormAlert>}
      <input type="hidden" name="proSlug" value={pro.slug} />

      {/* Los carteles se suman a medida que elige a otros más abajo */}
      <div>
        <h2 className={H2}>{recipients > 1 ? "Les va a llegar a" : "Le va a llegar a"}</h2>
        <ul className="mt-3 grid grid-cols-3 gap-3 sm:gap-5" data-testid="destinatarios">
          {signs.map((sign) => (
            <li key={sign.slug} className={clsx("cuelga", signs.length === 1 && "col-span-2 sm:col-span-1")}>
              <Cartel pro={sign} />
            </li>
          ))}
        </ul>
      </div>

      <h2 className={H2}>El trabajo</h2>

      <Select
        label="¿Qué oficio necesitás?"
        name="categorySlug"
        ref={categoryRef}
        value={category}
        onChange={(e) => setCategory(e.target.value)}
        error={fieldErrors?.categorySlug?.[0]}
        data-testid="solicitud-categoria"
      >
        {categories.map((c) => (
          <option key={c.slug} value={c.slug}>
            {c.name}
          </option>
        ))}
      </Select>

      <Input
        id="sol-title"
        label="¿Qué hay que hacer? (en pocas palabras)"
        name="title"
        required
        maxLength={80}
        placeholder="Ej.: Cambiar la térmica que salta"
        error={fieldErrors?.title?.[0]}
        data-testid="solicitud-titulo"
      />

      <Textarea
        id="sol-description"
        label="Contá el problema con detalle"
        name="description"
        rows={4}
        required
        placeholder="Qué pasa, desde cuándo, qué probaste. Cuanto más contexto, mejor presupuesto."
        error={fieldErrors?.description?.[0]}
        data-testid="solicitud-descripcion"
      />

      <h2 className={H2}>Dónde</h2>

      <div>
        <Select
          label="¿En qué ciudad?"
          name="citySlug"
          ref={cityRef}
          value={city}
          onChange={(e) => setCity(e.target.value)}
          required
          error={fieldErrors?.citySlug?.[0]}
          data-testid="solicitud-ciudad"
        >
          <option value="" disabled>
            Elegí tu ciudad
          </option>
          {cities.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name} ({c.province})
            </option>
          ))}
        </Select>
        <p className="mt-1.5 text-sm text-ink-600">
          {pro.businessName} trabaja en {listFormat.format(cities.map((c) => c.name))}. ¿Estás en otro lado?{" "}
          <Link
            href={`/buscar${categories[0] ? `?categoria=${categories[0].slug}` : ""}`}
            className="font-semibold text-brand-600 hover:text-brand-700"
          >
            Buscá quién va a tu ciudad
          </Link>
        </p>
      </div>

      {options.length > 0 && (
        <OtrosProfesionales
          options={options}
          selected={selected}
          onChange={setOthers}
          error={fieldErrors?.otherProSlugs?.[0]}
        />
      )}

      <div>
        <Input
          id="sol-address"
          label="Dirección aproximada (opcional)"
          name="approxAddress"
          placeholder="Ej.: Av. Rivadavia al 4500, Caballito"
          error={fieldErrors?.approxAddress?.[0]}
        />
        <p className="mt-1.5 flex items-center gap-1 text-sm text-ink-600">
          <Lock aria-hidden className="size-3.5" />
          {recipients > 1
            ? `Solo la ven los ${recipients} profesionales que elegiste.`
            : "Solo la ve este profesional."}{" "}
          Nunca aparece en público.
        </p>
      </div>

      <h2 className={H2}>Cuándo</h2>

      <fieldset>
        <legend className="text-sm font-medium text-ink-800">¿Qué tan urgente es?</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <label
            className={clsx(
              "flex cursor-pointer items-start gap-2.5 rounded-lg border-2 border-ink-300 bg-white p-3",
              "has-checked:border-brand-600 has-checked:bg-brand-50"
            )}
          >
            <input type="radio" name="urgency" value="NORMAL" defaultChecked className="mt-1 size-4 accent-brand-600" />
            <span>
              <span className="block text-sm font-semibold text-ink-900">Puede esperar unos días</span>
              <span className="text-sm text-ink-600">El profesional coordina el mejor momento con vos.</span>
            </span>
          </label>
          <label
            className={clsx(
              "flex cursor-pointer items-start gap-2.5 rounded-lg border-2 border-ink-300 bg-white p-3",
              "has-checked:border-brand-600 has-checked:bg-brand-50"
            )}
          >
            <input type="radio" name="urgency" value="URGENTE_24H" className="mt-1 size-4 accent-brand-600" />
            <span>
              <span className="flex items-center gap-1 text-sm font-semibold text-ink-900">
                <Zap aria-hidden className="size-3.5 text-danger" /> Lo necesito dentro de 24 h
              </span>
              <span className="text-sm text-ink-600">Para problemas que no pueden esperar.</span>
            </span>
          </label>
        </div>
      </fieldset>

      <Select label="¿En qué horario preferís?" name="timeWindow" defaultValue="FLEXIBLE">
        <option value="MANANA">Mañana (8 a 12)</option>
        <option value="TARDE">Tarde (12 a 18)</option>
        <option value="NOCHE">Noche (18 a 21)</option>
        <option value="FLEXIBLE">Cualquier horario</option>
      </Select>

      <MoneyInput
        id="sol-budget"
        label="Presupuesto estimado (opcional)"
        name="estimatedBudget"
        placeholder="Ej.: 80.000"
        previewLabel="El profesional va a ver"
        hint="Si no sabés, dejalo vacío. El profesional te va a cotizar."
        error={fieldErrors?.estimatedBudget?.[0]}
      />

      <Button type="submit" fullWidth size="lg" loading={pending} loadingText="Enviando…" data-testid="solicitud-submit">
        {recipients > 1 ? `Enviar a ${recipients} profesionales` : "Enviar pedido"}
      </Button>
      <p className="text-center text-sm text-ink-600">
        Pedir presupuesto es gratis y no te compromete a contratar.
      </p>
    </form>
  );
}
