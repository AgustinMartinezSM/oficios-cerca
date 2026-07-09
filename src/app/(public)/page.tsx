import Link from "next/link";
import {
  BadgeCheck,
  Star,
  Lock,
  Search,
  FileText,
  ThumbsUp,
  Briefcase,
  MapPin,
  CircleDollarSign,
} from "lucide-react";
import { SearchBar } from "@/components/feature/search/search-bar";
import { ProfessionalCard } from "@/components/feature/professionals/professional-card";
import { CategoryIcon } from "@/components/ui/category-icon";
import { buttonStyles } from "@/components/ui/button";
import { getFeaturedCategories, getCategoryRefs } from "@/server/data/categories";
import { getFeaturedProfessionals } from "@/server/data/professionals";
import { getCities } from "@/server/data/cities";

export const dynamic = "force-dynamic";

const STEPS = [
  {
    icon: Search,
    title: "Contá qué necesitás",
    text: "Buscá por oficio y ciudad, elegí un profesional y pedile presupuesto gratis.",
  },
  {
    icon: FileText,
    title: "Recibí el presupuesto",
    text: "El profesional te responde con precio y disponibilidad. Lo charlan por mensajes.",
  },
  {
    icon: ThumbsUp,
    title: "Elegí con tranquilidad",
    text: "Aceptás solo si te convence. Al terminar, tu reseña ayuda a otros vecinos.",
  },
];

const TRUST = [
  {
    icon: BadgeCheck,
    title: "Profesionales verificados",
    text: "La insignia Verificado la otorga nuestro equipo después de revisar cada perfil.",
  },
  {
    icon: Star,
    title: "Reseñas reales",
    text: "Solo puede opinar quien contrató de verdad a través de la plataforma.",
  },
  {
    icon: Lock,
    title: "Tus datos, protegidos",
    text: "Tu dirección exacta y tu teléfono nunca se muestran en público.",
  },
];

const FAQ = [
  {
    q: "¿Cuánto cuesta usar OficiosCerca?",
    a: "Nada. Buscar profesionales, pedir presupuestos y comparar es gratis para los clientes. Los profesionales tampoco pagan por registrarse.",
  },
  {
    q: "¿Estoy obligado a contratar si pido un presupuesto?",
    a: "No. Pedir presupuesto es sin compromiso: aceptás solo si el precio y la disponibilidad te convencen.",
  },
  {
    q: "¿Quién puede ver mis datos?",
    a: "Tu dirección exacta solo la ve el profesional que vos elegiste, y tu email nunca se comparte. En las reseñas aparece solo tu nombre de pila.",
  },
  {
    q: "¿Cómo se verifica a los profesionales?",
    a: "Nuestro equipo revisa la documentación de cada profesional que lo solicita (matrícula, referencias). Solo entonces recibe la insignia Verificado.",
  },
  {
    q: "¿Cómo dejo una reseña?",
    a: "Cuando el profesional marca el trabajo como finalizado, vas a ver la opción de puntuarlo de 1 a 5 estrellas y contar tu experiencia.",
  },
];

export default async function HomePage() {
  const [featuredCategories, allCategories, featuredPros, cities] = await Promise.all([
    getFeaturedCategories(),
    getCategoryRefs(),
    getFeaturedProfessionals(),
    getCities(),
  ]);

  return (
    <div>
      {/* 1. Hero + buscador */}
      <section className="border-b border-ink-200 bg-ink-50">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-ink-900 sm:text-4xl">
              Encontrá un profesional de confianza cerca tuyo
            </h1>
            <p className="mt-3 text-lg text-ink-600">
              Electricistas, plomeros, gasistas y más. Pedí presupuesto gratis y sin compromiso.
            </p>
          </div>
          <div className="mx-auto mt-8 max-w-2xl">
            <SearchBar categories={allCategories} cities={cities} />
          </div>
        </div>
      </section>

      {/* 2. Categorías populares */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <h2 className="text-xl font-bold text-ink-900">Oficios más buscados</h2>
        <p className="mt-1 text-sm text-ink-500">Tocá un oficio para ver los profesionales disponibles.</p>
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {featuredCategories.map((cat) => (
            <li key={cat.slug}>
              <Link
                href={`/buscar?categoria=${cat.slug}`}
                className="flex h-full flex-col items-center gap-2 rounded-xl border border-ink-200 bg-white p-4 text-center shadow-card transition-shadow hover:shadow-raised"
              >
                <span className="flex size-11 items-center justify-center rounded-full bg-brand-50">
                  <CategoryIcon name={cat.icon} className="size-5 text-brand-600" />
                </span>
                <span className="text-sm font-semibold text-ink-800">{cat.name}</span>
                <span className="text-xs text-ink-500">
                  {cat.professionalsCount}{" "}
                  {cat.professionalsCount === 1 ? "profesional" : "profesionales"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-4 text-center">
          <Link href="/buscar" className="text-sm font-medium text-brand-600 hover:text-brand-700">
            Ver todos los oficios →
          </Link>
        </div>
      </section>

      {/* 3. Profesionales destacados */}
      {featuredPros.length > 0 && (
        <section className="bg-white py-12">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="text-xl font-bold text-ink-900">Profesionales destacados</h2>
            <p className="mt-1 text-sm text-ink-500">
              Verificados y con las mejores reseñas de la comunidad.
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {featuredPros.map((pro) => (
                <ProfessionalCard key={pro.slug} pro={pro} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4. Cómo funciona */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6" aria-labelledby="como-funciona">
        <h2 id="como-funciona" className="text-center text-xl font-bold text-ink-900">
          Cómo funciona
        </h2>
        <ol className="mx-auto mt-8 grid max-w-4xl gap-8 sm:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title} className="text-center">
              <span
                aria-hidden
                className="mx-auto flex size-12 items-center justify-center rounded-full bg-brand-600 text-lg font-extrabold text-white"
              >
                {i + 1}
              </span>
              <h3 className="mt-3 font-semibold text-ink-900">{step.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-ink-600">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* 5. Confianza */}
      <section className="bg-trust-50/60 py-12" aria-labelledby="confianza">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 id="confianza" className="text-center text-xl font-bold text-ink-900">
            Elegí con tranquilidad
          </h2>
          <div className="mx-auto mt-8 grid max-w-4xl gap-6 sm:grid-cols-3">
            {TRUST.map((item) => (
              <div key={item.title} className="text-center">
                <item.icon aria-hidden className="mx-auto size-8 text-trust-600" strokeWidth={1.75} />
                <h3 className="mt-2 font-semibold text-ink-900">{item.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-600">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Para profesionales */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6" aria-labelledby="para-profesionales">
        <div className="grid overflow-hidden rounded-2xl bg-ink-900 sm:grid-cols-2">
          <div className="p-8 sm:p-10">
            <h2 id="para-profesionales" className="text-xl font-bold text-white">
              ¿Trabajás de un oficio?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-300">
              Sumate gratis y recibí solicitudes de clientes de tu zona. Vos decidís qué cotizar y
              cuánto cobrar.
            </p>
            <ul className="mt-4 space-y-2 text-sm text-ink-200">
              <li className="flex items-center gap-2">
                <MapPin aria-hidden className="size-4 text-brand-400" /> Clientes de tu ciudad, sin salir a buscarlos
              </li>
              <li className="flex items-center gap-2">
                <CircleDollarSign aria-hidden className="size-4 text-brand-400" /> Gratis: sin comisiones en esta etapa
              </li>
              <li className="flex items-center gap-2">
                <Star aria-hidden className="size-4 text-brand-400" /> Tu reputación crece con cada reseña
              </li>
            </ul>
            <Link
              href="/auth/registro?rol=profesional"
              className={buttonStyles({ variant: "primary", size: "lg", className: "mt-6" })}
              data-testid="cta-soy-profesional"
            >
              <Briefcase aria-hidden className="size-5" />
              Sumate como profesional
            </Link>
          </div>
          <div aria-hidden className="hidden items-center justify-center bg-ink-800 p-10 sm:flex">
            <div className="space-y-3">
              {["Electricidad Pérez", "Plomería Rodríguez", "Clima Sur"].map((name, i) => (
                <div
                  key={name}
                  className="flex items-center gap-3 rounded-xl bg-ink-900/70 px-4 py-3"
                  style={{ marginLeft: i * 16 }}
                >
                  <span className="flex size-8 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
                    {name[0]}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-white">{name}</p>
                    <p className="flex items-center gap-1 text-xs text-ink-400">
                      <Star className="size-3 fill-warning text-warning" /> Nueva solicitud recibida
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. FAQ */}
      <section className="mx-auto max-w-3xl px-4 pb-16 sm:px-6" aria-labelledby="faq">
        <h2 id="faq" className="text-center text-xl font-bold text-ink-900">
          Preguntas frecuentes
        </h2>
        <div className="mt-6 space-y-2">
          {FAQ.map((item) => (
            <details key={item.q} className="group rounded-xl border border-ink-200 bg-white shadow-card">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-medium text-ink-800 [&::-webkit-details-marker]:hidden">
                {item.q}
                <span aria-hidden className="text-ink-400 transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="border-t border-ink-100 px-4 py-3 text-sm leading-relaxed text-ink-600">
                {item.a}
              </p>
            </details>
          ))}
        </div>
        <div className="mt-10 text-center">
          <Link href="/buscar" className={buttonStyles({ variant: "primary", size: "lg" })}>
            <Search aria-hidden className="size-5" />
            Buscar profesionales
          </Link>
        </div>
      </section>
    </div>
  );
}
