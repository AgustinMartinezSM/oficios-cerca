"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Cartel } from "./cartel";
import { buttonStyles } from "@/components/ui/button";
import { SIGN_COLORS, type SignLook } from "@/lib/cartel";

const EXAMPLE = "Giménez";

/** "Pintamos tu cartel": escribís tu apellido y lo ves pintado antes de crear la cuenta. */
export function TuCartel({ children }: { children: ReactNode }) {
  const [name, setName] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  // Con conexión lenta se puede escribir antes de que cargue el código: se toma lo ya escrito.
  useEffect(() => {
    if (inputRef.current) setName(inputRef.current.value);
  }, []);
  const main = name.trim() || EXAMPLE;
  const look: SignLook = {
    shape: "lado",
    colors: SIGN_COLORS[1]!,
    tool: "pincel",
    top: "Taller",
    main,
    phrase: "Tu oficio, tu barrio",
  };

  return (
    <div className="mx-auto grid max-w-6xl items-center gap-x-14 gap-y-7 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:py-16">
      <div className="space-y-5">
        {children}
        <form action="/auth/registro" method="get" className="space-y-4">
          <input type="hidden" name="rol" value="profesional" />
          <div>
            <label htmlFor="tu-cartel-apellido" className="mb-1.5 block font-semibold">
              Tu apellido
            </label>
            <input
              ref={inputRef}
              id="tu-cartel-apellido"
              name="apellido"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={`Ej.: ${EXAMPLE}`}
              maxLength={18}
              autoComplete="off"
              className="h-12 w-full rounded-lg border border-ink-900 bg-white px-3 text-base text-ink-900 placeholder:text-ink-500"
              data-testid="tu-cartel-apellido"
            />
          </div>
          <button
            type="submit"
            className={buttonStyles({ variant: "light", size: "lg", className: "w-full sm:w-auto" })}
            data-testid="cta-soy-profesional"
          >
            Crear mi cartel
          </button>
        </form>
      </div>
      <div className="mx-auto w-full max-w-lg px-2 sm:px-0" data-testid="tu-cartel">
        <Cartel
          pro={{ slug: "tu-cartel", businessName: `Taller ${main}`, verified: false, categories: [], phrase: null }}
          look={look}
        />
      </div>
    </div>
  );
}
