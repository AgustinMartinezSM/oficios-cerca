"use client";

import { startTransition, useActionState, useEffect, useRef, type FormEvent } from "react";
import type { ActionResult } from "@/types/actions";

type FormAction<T> = (
  prev: ActionResult<T> | null,
  formData: FormData
) => Promise<ActionResult<T>>;

/**
 * useActionState para formularios con campos: ante un error, lo escrito queda como estaba.
 *
 * React 19 vacía el <form action> cuando la acción termina, haya salido bien o mal. Enviando desde
 * onSubmit ese vaciado no ocurre, y acá se limpia solo si salió bien. `action` se conserva para que
 * el formulario funcione aunque el JavaScript todavía no haya cargado.
 */
export function useFormAction<T>(action: FormAction<T>) {
  const [state, formAction, pending] = useActionState<ActionResult<T> | null, FormData>(action, null);
  const ref = useRef<HTMLFormElement>(null);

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
    startTransition(() => formAction(formData));
  }

  return { state, pending, formProps: { ref, action: formAction, onSubmit } };
}
