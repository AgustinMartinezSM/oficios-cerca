import Link from "next/link";
import { Cartel } from "@/components/feature/cartel/cartel";
import { TuCartel } from "@/components/feature/cartel/tu-cartel";
import { HeroSearch } from "@/components/feature/search/hero-search";
import { buttonStyles } from "@/components/ui/button";
import { RatingStars } from "@/components/ui/rating-stars";
import { getCategoryRefs } from "@/server/data/categories";
import { getCityShowcase, getHomeSigns } from "@/server/data/professionals";
import { getCities } from "@/server/data/cities";
import type { ProfessionalCardDTO } from "@/types/dto";

export const dynamic = "force-dynamic";

/** Con qué arranca el buscador. Si la base no tiene esa ciudad u oficio, arranca en "todos". */
const DEFAULT_CATEGORY = "electricidad";
const DEFAULT_CITY = "mar-del-plata";

const EXAMPLE_QUOTES = [
  { name: "Electro Mansilla", detail: "El sábado a la tarde, sin materiales", price: "$ 62.000" },
  { name: "Electricidad Pérez", detail: "El jueves a la mañana, con materiales menores", price: "$ 85.000" },
  { name: "Electricidad Vidal", detail: "Mañana a las 8, todo incluido", price: "$ 98.000" },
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
    a: "Nuestro equipo revisa la documentación de cada profesional que lo solicita (matrícula, referencias). Solo entonces recibe la chapita azul de Verificado.",
  },
  {
    q: "¿Cómo dejo una reseña?",
    a: "Cuando el profesional marca el trabajo como finalizado, vas a ver la opción de puntuarlo de 1 a 5 estrellas y contar tu experiencia.",
  },
];

const H2 = "font-display text-[1.7rem] leading-[1.12] text-balance sm:text-4xl";

function ShowcaseSign({ pro }: { pro: ProfessionalCardDTO }) {
  return (
    <li>
      <h3>
        <Link href={`/profesionales/${pro.slug}`} className="block rounded-md" data-testid="home-cartel">
          <Cartel pro={{ ...pro, phrase: pro.signPhrase }} className="cuelga-al-pasar block h-auto w-full" />
        </Link>
      </h3>
      <RatingStars avg={pro.ratingAvg} count={pro.ratingCount} />
    </li>
  );
}

export default async function HomePage() {
  const [categories, cities, signs, showcase] = await Promise.all([
    getCategoryRefs(),
    getCities(),
    getHomeSigns(),
    getCityShowcase(DEFAULT_CITY),
  ]);
  const category = categories.find((c) => c.slug === DEFAULT_CATEGORY);
  const city = cities.find((c) => c.slug === DEFAULT_CITY);

  return (
    <div>
      {/* 1. Buscador con el cartel que cambia */}
      <section className="porton sobre-color text-cal">
        <HeroSearch
          categories={categories}
          cities={cities}
          signs={signs}
          defaults={{ categoria: category?.slug ?? "", ciudad: city?.slug ?? "" }}
        >
          <h1 className="font-display text-[2.6rem] leading-[1.04] text-balance sm:text-6xl">
            ¿Quién te lo arregla?
          </h1>
          <p className="max-w-[34ch] text-lg text-porton-50 sm:text-xl">
            Encontrá gente de oficio cerca tuyo, con reseñas de vecinos que ya la contrataron.
          </p>
        </HeroSearch>
      </section>
      <div aria-hidden className="vereda" />

      {/* 2. Los carteles de la ciudad */}
      {city && showcase.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-16" aria-labelledby="carteles">
          <h2 id="carteles" className={H2}>
            Quién trabaja en {city.name}
          </h2>
          <p className="mt-2 max-w-[56ch] text-ink-600">
            Cada cartel es de un profesional. La chapita azul se la ponemos nosotros después de revisar
            sus datos.
          </p>
          <ul className="mt-6 grid gap-x-9 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {showcase.map((pro) => (
              <ShowcaseSign key={pro.slug} pro={pro} />
            ))}
          </ul>
          <Link
            href={`/buscar?ciudad=${city.slug}`}
            className={buttonStyles({ variant: "secondary", size: "lg", className: "mt-8 w-full sm:w-auto" })}
          >
            Ver todos en {city.name}
          </Link>
        </section>
      )}

      {/* 3. Un pedido, tres precios */}
      <section className="bg-crema" aria-labelledby="comparar">
        <div className="mx-auto grid max-w-6xl items-center gap-x-14 gap-y-7 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:py-16">
          <div>
            <h2 id="comparar" className={H2}>
              Contalo una vez y compará tres precios
            </h2>
            <p className="mt-3 max-w-[48ch] text-[17px] leading-relaxed">
              Escribís qué te pasa y le llega a hasta tres profesionales. Cada uno te responde con su
              precio, cuándo puede ir y qué incluye. Vos elegís, y pedir es gratis.
            </p>
            <Link
              href="/buscar"
              className={buttonStyles({ size: "lg", className: "mt-5 w-full sm:w-auto" })}
            >
              Buscar profesionales
            </Link>
          </div>
          <figure className="rounded-md bg-white px-5 pb-2 pt-5 shadow-card sm:px-7 sm:pt-6">
            <figcaption className="pb-3.5">
              <span className="font-semibold">Instalar 4 tomas nuevas</span>{" "}
              <span className="text-ink-600">(ejemplo)</span>
            </figcaption>
            <ul>
              {EXAMPLE_QUOTES.map((quote) => (
                <li
                  key={quote.name}
                  className="flex items-center justify-between gap-4 border-t-2 border-ink-200 py-3.5"
                >
                  <span>
                    <span className="block font-semibold">{quote.name}</span>
                    <span className="block text-[15px] text-ink-600">{quote.detail}</span>
                  </span>
                  <span className="whitespace-nowrap font-display text-2xl sm:text-3xl">{quote.price}</span>
                </li>
              ))}
            </ul>
          </figure>
        </div>
      </section>

      {/* 4. Preguntas frecuentes */}
      <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:py-16" aria-labelledby="faq">
        <h2 id="faq" className={H2}>
          Lo que todos preguntan
        </h2>
        <div className="mt-5 border-b-2 border-ink-200">
          {FAQ.map((item) => (
            <details key={item.q} className="group border-t-2 border-ink-200">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 py-3 text-[17px] font-semibold [&::-webkit-details-marker]:hidden">
                {item.q}
                <span aria-hidden className="text-2xl leading-none text-brand-600 transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="max-w-[62ch] pb-4 leading-relaxed text-ink-600">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* 5. Para profesionales */}
      <section className="sobre-color bg-brand-600 text-white" aria-labelledby="para-profesionales">
        <TuCartel>
          <h2 id="para-profesionales" className={H2}>
            ¿Trabajás de un oficio? Pintamos tu cartel
          </h2>
          <p className="max-w-[46ch] text-[17px] leading-relaxed">
            Escribí tu apellido y mirá cómo queda. Es gratis, y te llegan pedidos de tu zona.
          </p>
        </TuCartel>
      </section>
    </div>
  );
}
