"use client";

import { useEffect, useRef, useState } from "react";
import { clsx } from "clsx";
import { ProfessionalCard } from "@/components/feature/professionals/professional-card";
import { buttonStyles } from "@/components/ui/button";
import { MAX_PROS_PER_REQUEST } from "@/lib/job-request-group";
import type { ProfessionalCardDTO } from "@/types/dto";

export interface PedidoConjuntoProps {
  pros: ProfessionalCardDTO[];
  /** Todos los de la lista comparten oficio y ciudad: por eso se les puede mandar el mismo pedido. */
  category: string;
  city: string;
}

/**
 * Resultados donde se marcan hasta tres profesionales para pedirles precio juntos. Es un form GET:
 * funciona aunque el código todavía no haya cargado. Lo marcado se recuerda al entrar a un perfil y volver.
 */
export function PedidoConjunto({ pros, category, city }: PedidoConjuntoProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const storageKey = `pedido:${category}:${city}`;

  useEffect(() => {
    let saved: string[] = [];
    try {
      const value: unknown = JSON.parse(sessionStorage.getItem(storageKey) ?? "[]");
      if (Array.isArray(value)) saved = value.filter((v) => typeof v === "string");
    } catch {
      // Sin almacenamiento (modo privado): simplemente no se recuerda
    }
    // Con conexión lenta se puede marcar antes de que cargue el código: se suma lo ya marcado.
    const marked = formRef.current ? new FormData(formRef.current).getAll("pro").map(String) : [];
    setSelected([...new Set([...marked, ...saved])].slice(0, MAX_PROS_PER_REQUEST));
    setReady(true);
  }, [storageKey]);

  function toggle(slug: string) {
    const next = selected.includes(slug) ? selected.filter((s) => s !== slug) : [...selected, slug];
    setSelected(next);
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Ídem
    }
  }

  const count = selected.length;
  const full = count >= MAX_PROS_PER_REQUEST;
  const onOtherPages = selected.filter((slug) => !pros.some((p) => p.slug === slug));

  return (
    <form ref={formRef} action="/cliente/solicitudes/nueva" method="get">
      <input type="hidden" name="categoria" value={category} />
      <input type="hidden" name="ciudad" value={city} />
      {onOtherPages.map((slug) => (
        <input key={slug} type="hidden" name="pro" value={slug} />
      ))}
      <ul className="grid gap-x-9 gap-y-10 sm:grid-cols-2 lg:grid-cols-3" data-testid="search-results">
        {pros.map((pro) => {
          const checked = selected.includes(pro.slug);
          const disabled = full && !checked;
          return (
            <li key={pro.slug} className="flex flex-col justify-between gap-3">
              <ProfessionalCard pro={pro} />
              <label
                className={clsx(
                  "flex min-h-12 items-center gap-3 rounded-lg border-2 border-ink-300 bg-white px-3.5 font-semibold",
                  "has-checked:border-brand-600 has-checked:bg-brand-50",
                  disabled ? "text-ink-500" : "cursor-pointer"
                )}
              >
                <input
                  type="checkbox"
                  name="pro"
                  value={pro.slug}
                  checked={checked}
                  disabled={disabled}
                  onChange={() => toggle(pro.slug)}
                  className="size-5 accent-brand-600"
                />
                <span>
                  {disabled ? "Ya elegiste tres" : "Sumar a mi pedido"}
                  <span className="sr-only">: {pro.businessName}</span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      <div className="sobre-color sticky bottom-0 z-30 -mx-4 mt-10 bg-ink-900 px-4 py-3 text-cal sm:-mx-6 sm:px-6 lg:rounded-t-md">
        <div className="flex items-center justify-between gap-4">
          <p className="font-semibold" role="status" data-testid="pedido-resumen">
            {count === 0
              ? "Marcá hasta tres y pediles precio juntos"
              : `Elegiste a ${count} ${count === 1 ? "profesional" : "profesionales"}`}
          </p>
          <button
            type="submit"
            disabled={ready && count === 0}
            className={buttonStyles({ className: "shrink-0" })}
            data-testid="pedido-enviar"
          >
            Pedir precio
          </button>
        </div>
      </div>
    </form>
  );
}
