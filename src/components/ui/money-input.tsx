"use client";

import { useState } from "react";
import { Input, type InputProps } from "@/components/ui/input";
import { formatMoney } from "@/lib/format";
import { parsePesos } from "@/lib/money";

type MoneyInputProps = Omit<InputProps, "type" | "inputMode" | "onChange"> & {
  /** Texto que acompaña al importe leído, ej. "El cliente va a ver" */
  previewLabel: string;
};

/** Campo de precio: acepta puntos de miles y muestra cómo se leyó el importe antes de enviarlo. */
export function MoneyInput({ previewLabel, ...props }: MoneyInputProps) {
  const [value, setValue] = useState("");
  const pesos = parsePesos(value);

  return (
    <div>
      <Input
        {...props}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        onChange={(e) => setValue(e.target.value)}
      />
      {pesos !== null && pesos > 0 && (
        <p aria-live="polite" className="tabular mt-1 text-sm font-semibold text-trust-700" data-testid={`${props.id}-preview`}>
          {previewLabel} {formatMoney(pesos)}
        </p>
      )}
    </div>
  );
}
