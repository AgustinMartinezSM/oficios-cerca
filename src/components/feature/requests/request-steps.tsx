import { Check } from "lucide-react";
import { clsx } from "clsx";
import { completedSteps } from "@/lib/job-request-status";
import type { JobRequestStatusValue } from "@/types/dto";

const STEPS = {
  cliente: ["Lo pediste", "Precio", "Trabajo", "Reseña"],
  pro: ["Te lo piden", "Tu precio", "Trabajo", "Reseña"],
};

/** Por dónde va el pedido, de un vistazo. Va sobre el portón. */
export function RequestSteps({
  status,
  reviewed,
  viewer,
}: {
  status: JobRequestStatusValue;
  reviewed: boolean;
  viewer: keyof typeof STEPS;
}) {
  const steps = STEPS[viewer];
  const done = completedSteps(status, reviewed);
  return (
    <ol className="grid max-w-lg grid-cols-4" aria-label="Avance del pedido" data-testid="avance">
      {steps.map((step, i) => {
        const isDone = i < done;
        const isCurrent = i === done;
        return (
          <li key={step} className="relative" aria-current={isCurrent ? "step" : undefined}>
            {i < steps.length - 1 && (
              <span
                aria-hidden
                className={clsx("absolute left-7 right-0 top-3 h-1", isDone ? "bg-cal" : "bg-cal/30")}
              />
            )}
            <span
              aria-hidden
              className={clsx(
                "relative flex size-7 items-center justify-center rounded-full border-2 text-sm font-bold",
                isDone
                  ? "border-cal bg-cal text-porton-600"
                  : isCurrent
                    ? "border-cal bg-brand-600 text-white"
                    : "border-cal/50 bg-porton-600"
              )}
            >
              {isDone ? <Check className="size-4" strokeWidth={3} /> : i + 1}
            </span>
            <span className={clsx("mt-1.5 block pr-1 text-sm", isCurrent ? "font-bold" : "font-medium")}>
              {step}
              <span className="sr-only">{isDone ? " (listo)" : isCurrent ? " (ahora)" : " (falta)"}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
