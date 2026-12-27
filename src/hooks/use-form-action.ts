"use client";

import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import type { ActionResult } from "@/types/actions";

type FormAction<T> = (
  prev: ActionResult<T> | null,
  formData: FormData
) => Promise<ActionResult<T>>;

const CONNECTION_ERROR = "No pudimos enviarlo. Revisá tu conexión y probá de nuevo: lo que escribiste sigue acá.";

/** redirect() y notFound() viajan como excepción: los tiene que recibir Next, no el formulario. */
function isNextNavigation(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "digest" in err &&
    typeof err.digest === "string" &&
    err.digest.startsWith("NEXT_")
  );
}

/**
 * Estado de un formulario con campos: ante un error, lo escrito queda como estaba.
 *
 * React 19 vacía el <form action> cuando la acción termina, haya salido bien o mal, y un corte de
 * conexión desarma la página entera. Enviando desde onSubmit se evitan las dos cosas: solo se
 * limpia si salió bien. `action` se conserva para quien envía antes de que cargue el JavaScript.
 */
export function useFormAction<T>(action: FormAction<T>) {
  const [initialState, formAction] = useActionState<ActionResult<T> | null, FormData>(action, null);
  const [result, setResult] = useState<ActionResult<T> | null>(null);
  const [pending, startTransition] = useTransition();
  const ref = useRef<HTMLFormElement>(null);
  const state = result ?? initialState;

  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      ref.current?.reset();
      return;
    }
    // Primer campo con error, en el orden en que se ve (BRAND.md §9); si no hay, el aviso general
    const target =
      ref.current?.querySelector<HTMLElement>("[aria-invalid='true'], [data-field-error]") ??
      ref.current?.querySelector<HTMLElement>("[role='alert']");
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "center" });
  }, [state]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      try {
        setResult(await action(state, formData));
      } catch (err) {
        if (isNextNavigation(err)) throw err;
        setResult({ ok: false, error: CONNECTION_ERROR });
      }
    });
  }

  return { state, pending, formProps: { ref, action: formAction, onSubmit } };
}
