import type { Metadata } from "next";
import { Bevan, Hanken_Grotesk } from "next/font/google";
import "./globals.css";

const hanken = Hanken_Grotesk({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-hanken",
});

// La letra de los carteles: solo títulos, precios y carteles.
const bevan = Bevan({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  variable: "--font-bevan",
});

export const metadata: Metadata = {
  title: {
    default: "OficiosCerca — Profesionales de confianza cerca tuyo",
    template: "%s · OficiosCerca",
  },
  description:
    "Encontrá electricistas, plomeros, gasistas, pintores y más en tu ciudad. Pedí presupuesto gratis y sin compromiso.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR" className={`${hanken.variable} ${bevan.variable}`}>
      <body className="min-h-dvh font-sans">{children}</body>
    </html>
  );
}
