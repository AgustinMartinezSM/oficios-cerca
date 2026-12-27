"use client";

// Formularios del onboarding profesional (4 pasos, server action por paso).
// También se reutilizan en /pro/perfil para editar cada sección (_next="perfil").
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, Lock } from "lucide-react";
import { clsx } from "clsx";
import {
  guardarPasoOficio,
  guardarPasoPresentacion,
  guardarPasoZonas,
  publicarPerfil,
} from "@/server/actions/professional-profile";
import { useFormAction } from "@/hooks/use-form-action";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { FormAlert } from "@/components/ui/form-alert";
import type { CategoryRefDTO, CityRefDTO } from "@/types/dto";
import { Cartel } from "@/components/feature/cartel/cartel";
import { SIGN_PHRASE_MAX, type SignInput } from "@/lib/cartel";

const DAY_LABELS: Array<{ value: string; label: string }> = [
  { value: "lun", label: "Lunes" },
  { value: "mar", label: "Martes" },
  { value: "mie", label: "Miércoles" },
  { value: "jue", label: "Jueves" },
  { value: "vie", label: "Viernes" },
  { value: "sab", label: "Sábados" },
  { value: "dom", label: "Domingos" },
];

const WINDOW_LABELS: Array<{ value: string; label: string }> = [
  { value: "MANANA", label: "Mañana (8 a 12)" },
  { value: "TARDE", label: "Tarde (12 a 18)" },
  { value: "NOCHE", label: "Noche (18 a 21)" },
];

function CheckboxChip({
  name,
  value,
  label,
  defaultChecked,
  disabled,
  onChange,
}: {
  name: string;
  value: string;
  label: string;
  defaultChecked?: boolean;
  disabled?: boolean;
  onChange?: (checked: boolean) => void;
}) {
  return (
    <label
      className={clsx(
        "flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-ink-300 bg-white px-3 text-sm text-ink-800 transition-colors",
        "has-checked:border-brand-600 has-checked:bg-brand-50",
        disabled && "cursor-not-allowed opacity-50"
      )}
    >
      <input
        type="checkbox"
        name={name}
        value={value}
        defaultChecked={defaultChecked}
        disabled={disabled}
        onChange={(e) => onChange?.(e.target.checked)}
        className="size-4 accent-brand-600"
      />
      {label}
    </label>
  );
}

/** El cartel, tal como lo van a ver los clientes, mientras se completan los datos. */
function CartelPreview({ sign }: { sign: SignInput }) {
  return (
    <div className="rounded-md bg-crema p-4" data-testid="cartel-previa">
      <p className="font-semibold text-ink-900">Así se ve tu cartel</p>
      <Cartel pro={sign} className="mx-auto mt-2 block h-auto w-full max-w-xs" />
    </div>
  );
}

interface StepFormProps {
  /** Para mostrar el cartel mientras se edita. Antes de publicar, el nombre todavía le cambia los colores. */
  sign?: SignInput;
  /** "perfil" cuando se edita desde /pro/perfil (vuelve ahí en vez de al paso siguiente) */
  next?: "perfil";
}

// ---------- Paso 1: Tu oficio ----------
export function PasoOficioForm({
  categories,
  defaults,
  next,
  sign,
}: StepFormProps & {
  categories: CategoryRefDTO[];
  defaults: { businessName: string; categorySlugs: string[]; yearsExperience: number };
}) {
  const { state, pending, formProps } = useFormAction(guardarPasoOficio);
  const [selected, setSelected] = useState(defaults.categorySlugs);
  const [name, setName] = useState(defaults.businessName);
  const fieldErrors = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <form {...formProps} className="space-y-5" noValidate>
      {state && !state.ok && <FormAlert>{state.error}</FormAlert>}
      {next && <input type="hidden" name="_next" value={next} />}

      <Input
        id="ob-businessName"
        label="Nombre de tu negocio"
        name="businessName"
        defaultValue={defaults.businessName}
        hint="Es el nombre que van a ver los clientes. Puede ser tu nombre o el de tu emprendimiento."
        error={fieldErrors?.businessName?.[0]}
        required
        onChange={(e) => setName(e.target.value)}
        data-testid="ob-business-name"
      />

      {sign && (
        <CartelPreview
          sign={{
            ...sign,
            businessName: name.trim() || defaults.businessName,
            categories: categories.filter((c) => selected.includes(c.slug)),
          }}
        />
      )}

      <fieldset>
        <legend className="text-sm font-medium text-ink-800">
          ¿De qué trabajás? <span className="font-normal text-ink-600">(hasta 3 oficios)</span>
        </legend>
        {fieldErrors?.categorySlugs?.[0] && (
          <p className="mt-1 text-xs font-medium text-danger" role="alert" data-field-error tabIndex={-1}>
            {fieldErrors.categorySlugs[0]}
          </p>
        )}
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {categories.map((cat) => {
            const isChecked = defaults.categorySlugs.includes(cat.slug);
            return (
              <CheckboxChip
                key={cat.slug}
                name="categorySlugs"
                value={cat.slug}
                label={cat.name}
                defaultChecked={isChecked}
                onChange={(checked) =>
                  setSelected((s) => (checked ? [...s, cat.slug] : s.filter((slug) => slug !== cat.slug)))
                }
              />
            );
          })}
        </div>
        {selected.length >= 3 && (
          <p className="mt-1.5 text-xs text-ink-600">
            Llegaste al máximo de 3 oficios. Destildá uno si querés cambiar.
          </p>
        )}
      </fieldset>

      <Select
        label="Años de experiencia"
        name="yearsExperience"
        defaultValue={String(defaults.yearsExperience || "")}
        error={fieldErrors?.yearsExperience?.[0]}
        data-testid="ob-years"
      >
        <option value="" disabled>
          Elegí una opción
        </option>
        {[1, 2, 3, 5, 8, 10, 15, 20, 25, 30].map((y) => (
          <option key={y} value={y}>
            {y === 1 ? "1 año" : `${y} años o más`}
          </option>
        ))}
      </Select>

      <Button type="submit" fullWidth size="lg" loading={pending} loadingText="Guardando…" data-testid="ob-paso1-submit">
        {next ? "Guardar cambios" : "Continuar"}
      </Button>
    </form>
  );
}

// ---------- Paso 2: Dónde trabajás ----------
export function PasoZonasForm({
  cities,
  defaults,
  next,
}: StepFormProps & {
  cities: CityRefDTO[];
  defaults: {
    baseCitySlug: string | null;
    citySlugs: string[];
    acceptsUrgent: boolean;
    availabilityDays: string[];
    availabilityWindows: string[];
  };
}) {
  const { state, pending, formProps } = useFormAction(guardarPasoZonas);
  const fieldErrors = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <form {...formProps} className="space-y-5" noValidate>
      {state && !state.ok && <FormAlert>{state.error}</FormAlert>}
      {next && <input type="hidden" name="_next" value={next} />}

      <Select
        label="Tu ciudad principal"
        name="baseCitySlug"
        defaultValue={defaults.baseCitySlug ?? ""}
        required
        error={fieldErrors?.baseCitySlug?.[0]}
        data-testid="ob-base-city"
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

      <fieldset>
        <legend className="text-sm font-medium text-ink-800">
          ¿A qué otras ciudades vas? <span className="font-normal text-ink-600">(opcional, hasta 5)</span>
        </legend>
        <p className="mt-0.5 text-xs text-ink-600">
          Tu ciudad principal ya cuenta. Marcá las vecinas donde también tomes trabajos.
        </p>
        {fieldErrors?.citySlugs?.[0] && (
          <p className="mt-1 text-xs font-medium text-danger" role="alert" data-field-error tabIndex={-1}>
            {fieldErrors.citySlugs[0]}
          </p>
        )}
        <div className="mt-2 grid grid-cols-2 gap-2">
          {cities.map((c) => (
            <CheckboxChip
              key={c.slug}
              name="citySlugs"
              value={c.slug}
              label={c.name}
              defaultChecked={defaults.citySlugs.includes(c.slug)}
            />
          ))}
        </div>
      </fieldset>

      <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-ink-300 bg-white px-3 text-sm text-ink-800 has-checked:border-brand-600 has-checked:bg-brand-50">
        <input
          type="checkbox"
          name="acceptsUrgent"
          value="1"
          defaultChecked={defaults.acceptsUrgent}
          className="size-4 accent-brand-600"
        />
        Atiendo urgencias las 24 horas
      </label>

      <fieldset>
        <legend className="text-sm font-medium text-ink-800">¿Qué días trabajás?</legend>
        {fieldErrors?.availabilityDays?.[0] && (
          <p className="mt-1 text-xs font-medium text-danger" role="alert" data-field-error tabIndex={-1}>
            {fieldErrors.availabilityDays[0]}
          </p>
        )}
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {DAY_LABELS.map((d) => (
            <CheckboxChip
              key={d.value}
              name="availabilityDays"
              value={d.value}
              label={d.label}
              defaultChecked={defaults.availabilityDays.includes(d.value)}
            />
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-sm font-medium text-ink-800">¿En qué horarios?</legend>
        {fieldErrors?.availabilityWindows?.[0] && (
          <p className="mt-1 text-xs font-medium text-danger" role="alert" data-field-error tabIndex={-1}>
            {fieldErrors.availabilityWindows[0]}
          </p>
        )}
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {WINDOW_LABELS.map((w) => (
            <CheckboxChip
              key={w.value}
              name="availabilityWindows"
              value={w.value}
              label={w.label}
              defaultChecked={defaults.availabilityWindows.includes(w.value)}
            />
          ))}
        </div>
      </fieldset>

      <Button type="submit" fullWidth size="lg" loading={pending} loadingText="Guardando…" data-testid="ob-paso2-submit">
        {next ? "Guardar cambios" : "Continuar"}
      </Button>
    </form>
  );
}

// ---------- Paso 3: Tu presentación ----------
export function PasoPresentacionForm({
  defaults,
  next,
  sign,
}: StepFormProps & {
  defaults: { bio: string; signPhrase: string; phone: string; phoneVisible: boolean };
}) {
  const { state, pending, formProps } = useFormAction(guardarPasoPresentacion);
  const [phrase, setPhrase] = useState(defaults.signPhrase);
  const [bioLength, setBioLength] = useState(defaults.bio.length);
  const fieldErrors = state && !state.ok ? state.fieldErrors : undefined;

  // Con conexión lenta se puede escribir antes de que cargue el código
  const bioRef = useRef<HTMLTextAreaElement>(null);
  const phraseRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (bioRef.current) setBioLength(bioRef.current.value.length);
    if (phraseRef.current) setPhrase(phraseRef.current.value);
  }, []);

  return (
    <form {...formProps} className="space-y-5" noValidate>
      {state && !state.ok && <FormAlert>{state.error}</FormAlert>}
      {next && <input type="hidden" name="_next" value={next} />}

      <div>
        <Textarea
          ref={bioRef}
          id="ob-bio"
          label="Contá quién sos y cómo trabajás"
          name="bio"
          rows={5}
          defaultValue={defaults.bio}
          placeholder="Ej.: Electricista matriculado, 10 años haciendo instalaciones en casas y comercios. Trabajo prolijo y con garantía."
          hint="Esto es lo primero que lee un cliente. Contá qué hacés y por qué pueden confiar en vos."
          error={fieldErrors?.bio?.[0]}
          onChange={(e) => setBioLength(e.target.value.length)}
          data-testid="ob-bio"
        />
        <p className={clsx("mt-1 text-right text-xs tabular", bioLength < 50 ? "text-ink-600" : "text-trust-700")}>
          {bioLength < 50 ? `${bioLength}/50 caracteres (mínimo)` : `${bioLength}/600`}
        </p>
      </div>

      <Input
        ref={phraseRef}
        id="ob-frase"
        label="La frase de tu cartel (opcional)"
        name="signPhrase"
        maxLength={SIGN_PHRASE_MAX}
        defaultValue={defaults.signPhrase}
        placeholder="Ej.: Tableros y puesta a tierra"
        hint="Va pintada abajo de tu nombre. Corta y concreta: qué hacés o qué te distingue."
        error={fieldErrors?.signPhrase?.[0]}
        onChange={(e) => setPhrase(e.target.value)}
        data-testid="ob-frase"
      />

      {sign && <CartelPreview sign={{ ...sign, phrase: phrase.trim() || null }} />}

      <Input
        id="ob-phone"
        label="Teléfono de contacto (opcional)"
        name="phone"
        type="tel"
        defaultValue={defaults.phone}
        placeholder="Ej.: +54 11 5555-0123"
        error={fieldErrors?.phone?.[0]}
        data-testid="ob-phone"
      />

      <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-ink-300 bg-white p-3 text-sm text-ink-800 has-checked:border-brand-600 has-checked:bg-brand-50">
        <input
          type="checkbox"
          name="phoneVisible"
          value="1"
          defaultChecked={defaults.phoneVisible}
          className="mt-0.5 size-4 accent-brand-600"
        />
        <span>
          Mostrar mi teléfono en el perfil público
          <span className="mt-0.5 flex items-center gap-1 text-xs font-normal text-ink-600">
            <Lock aria-hidden className="size-3.5" />
            Si lo ocultás, los clientes te contactan solo por la app.
          </span>
        </span>
      </label>

      <Button type="submit" fullWidth size="lg" loading={pending} loadingText="Guardando…" data-testid="ob-paso3-submit">
        {next ? "Guardar cambios" : "Continuar"}
      </Button>
    </form>
  );
}

// ---------- Paso 4: Revisá y publicá ----------
export function PublicarForm({
  sign,
  resumen,
  readyToPublish,
  missing,
}: {
  sign: SignInput;
  resumen: Array<{ label: string; value: string }>;
  readyToPublish: boolean;
  missing: string[];
}) {
  const { state, pending, formProps } = useFormAction(publicarPerfil);

  return (
    <form {...formProps} className="space-y-5" noValidate>
      {state && !state.ok && <FormAlert>{state.error}</FormAlert>}

      <Cartel pro={sign} className="cuelga mx-auto block h-auto w-full max-w-md" />

      <dl className="divide-y divide-ink-100 rounded-xl border border-ink-200 bg-white">
        {resumen.map((item) => (
          <div key={item.label} className="flex items-start justify-between gap-4 px-4 py-3">
            <dt className="text-sm text-ink-600">{item.label}</dt>
            <dd className="max-w-[60%] text-right text-sm font-medium text-ink-800">{item.value}</dd>
          </div>
        ))}
      </dl>

      {readyToPublish ? (
        <div className="rounded-lg bg-crema p-4 text-ink-800">
          Al publicar, tu perfil <strong>aparece en las búsquedas de tu zona</strong>. La chapita de{" "}
          <strong>Verificado</strong> la revisa nuestro equipo y puede demorar unos días. El
          resultado lo ves en tu panel.
        </div>
      ) : (
        <div className="rounded-lg border border-danger-border bg-danger-soft p-3 text-sm text-ink-800">
          <p className="font-medium">Te falta completar:</p>
          <ul className="mt-1 list-inside list-disc">
            {missing.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
          <Link href="/pro/onboarding?paso=1" className="mt-2 inline-block font-semibold text-brand-600">
            Volver a los pasos anteriores
          </Link>
        </div>
      )}

      <Button
        type="submit"
        fullWidth
        size="lg"
        disabled={!readyToPublish}
        loading={pending}
        loadingText="Publicando…"
        data-testid="ob-publicar"
      >
        <Check aria-hidden className="size-5" />
        Colgar mi cartel
      </Button>
    </form>
  );
}
