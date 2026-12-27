"use client";

import { Printer } from "lucide-react";
import { Button } from "./button";

export function PrintButton({ children }: { children: React.ReactNode }) {
  return (
    <Button size="lg" onClick={() => window.print()} data-testid="imprimir">
      <Printer aria-hidden className="size-5" /> {children}
    </Button>
  );
}
