import type { ReactNode } from "react";
import type { ToolName } from "@/lib/cartel";

interface Paints {
  /** Pintura principal */
  f: string;
  /** Segunda pintura */
  s: string;
  /** Color del fondo, para los huecos */
  k: string;
}

const line = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Dibujos de cada oficio, en una caja de 100 x 100. */
const DRAWINGS: Record<ToolName, (p: Paints) => ReactNode> = {
  foco: ({ f, s, k }) => (
    <>
      <path d="M50 6a31 31 0 0 1 17 57c-4 3-5 6-5 11H38c0-5-1-8-5-11A31 31 0 0 1 50 6z" fill={s} />
      <path d="M50 6a31 31 0 0 1 17 57c-4 3-5 6-5 11H50z" fill={f} />
      <path d="M41 60 36 38l9 7 5-9 5 9 9-7-5 22" stroke={k} strokeWidth="3.5" {...line} />
      <path d="M38 78h24v5H38zM39 86h22v5H39zM44 94h12v4H44z" fill={f} />
    </>
  ),
  enchufe: ({ f, s, k }) => (
    <>
      <path d="M33 6h9v26h-9zM58 6h9v26h-9z" fill={s} />
      <path d="M22 32h56v16c0 16-10 26-22 28v8H44v-8C32 74 22 64 22 48z" fill={f} />
      <path d="M50 84c0 14 20 14 30 6" stroke={f} strokeWidth="6" {...line} />
      <path d="m54 38-12 17h8l-3 13 12-18h-8z" fill={k} />
    </>
  ),
  tablero: ({ f, s, k }) => (
    <>
      <path d="M14 10h72v80H14z" fill={f} />
      <path d="M21 17h58v66H21z" fill={k} />
      <path d="M27 27h13v34H27zM44 27h13v34H44zM61 27h13v34H61z" fill={s} />
      <path d="M30 31h7v12h-7zM47 31h7v12h-7zM64 45h7v12h-7z" fill={k} />
      <path d="M28 70h44v5H28z" fill={f} />
    </>
  ),
  canilla: ({ f, s }) => (
    <>
      <path d="M34 8h32v8H34zM46 16h8v14h-8zM8 34h14v30H8z" fill={s} />
      <path d="M22 40h16c2-7 6-10 12-10s10 3 12 10h6c14 0 22 9 22 24v6H74v-5c0-5-3-7-8-7H22z" fill={f} />
      <path d="M82 77c6 8 8 11 8 15a8 8 0 0 1-16 0c0-4 2-7 8-15z" fill={s} />
    </>
  ),
  llama: ({ f, s }) => (
    <>
      <path d="M52 4c4 18 30 30 30 58a32 32 0 0 1-64 0c0-16 9-22 13-36 7 5 10 9 11 14 7-10 10-22 10-36z" fill={f} />
      <path d="M52 48c2 10 14 14 14 28a16 16 0 0 1-32 0c0-8 5-11 7-18 4 2 6 5 6 8 3-5 5-11 5-18z" fill={s} />
    </>
  ),
  rodillo: ({ f, s }) => (
    <>
      <path d="M8 12h68v28H8z" fill={f} />
      <path d="M8 32h68v8H8zM41 62h14v34H41z" fill={s} />
      <path d="M76 25h14v26H48v12" fill="none" stroke={f} strokeWidth="6" />
    </>
  ),
  pincel: ({ f, s }) => (
    <>
      <path d="M40 4h20l-3 40H43z" fill={f} />
      <path d="M30 44h40v14H30z" fill={s} />
      <path d="M30 60h40c2 14-4 20-6 36-6-6-8-6-12 0-6-8-10-4-16 0-2-14-8-22-6-36z" fill={f} />
    </>
  ),
  techo: ({ f, s, k }) => (
    <>
      <path d="M50 8 96 46l-7 8L50 22 11 54l-7-8zM72 10h11v18l-11-9z" fill={f} />
      <path d="M50 30 80 55v37H20V55z" fill={s} />
      <path d="M42 64h16v28H42z" fill={k} />
    </>
  ),
  cuchara: ({ f, s }) => (
    <>
      <path d="M6 60 58 34l10 24zM12 74h34v14H12zM50 74h34v14H50z" fill={f} />
      <path d="m6 60 55-13 7 11zM76 14l18 14-6 9-18-14z" fill={s} />
      <path d="M62 44c12-2 10-16 20-18" fill="none" stroke={f} strokeWidth="5" />
    </>
  ),
  aire: ({ f, s, k }) => (
    <>
      <path d="M6 16h88v36H6z" fill={f} />
      <path d="M13 40h74v6H13z" fill={k} />
      <circle cx="82" cy="27" r="4" fill={s} />
      <path d="M26 62c-8 8 6 14-2 26M50 62c-8 8 6 14-2 30M74 62c-8 8 6 14-2 26" stroke={s} strokeWidth="6" {...line} />
    </>
  ),
  llave: ({ f, s, k }) => (
    <>
      <circle cx="50" cy="27" r="23" fill={f} />
      <circle cx="50" cy="22" r="8" fill={k} />
      <path d="M44 48h12v48H44z" fill={f} />
      <path d="M56 66h16v10H56zM56 82h11v10H56z" fill={s} />
    </>
  ),
  regadera: ({ f, s }) => (
    <>
      <path d="M32 44h42v44H32z" fill={f} />
      <path d="m34 72-22-34 7-5 17 26z" fill={f} />
      <path d="M36 44c0-24 34-24 34 0M74 50c22 0 20 30 0 32" stroke={s} strokeWidth="6" {...line} />
      <path d="m4 38 18-13 4 6L8 44z" fill={s} />
      <path d="M6 52v8M14 58v8M4 68v8" stroke={s} strokeWidth="4" {...line} />
    </>
  ),
  serrucho: ({ f, s, k }) => (
    <>
      <path d="m4 66 62-36 10 20-50 34-4-6-5 3-3-6-5 2z" fill={f} />
      <path d="M64 24 84 10l13 26-18 18z" fill={s} />
      <path d="m76 28 8-6 5 12-8 7z" fill={k} />
    </>
  ),
  reja: ({ f, s }) => (
    <>
      <path d="M8 26h84v7H8zM8 80h84v7H8z" fill={f} />
      <path d="M14 14h7v82h-7zM36 14h7v82h-7zM57 14h7v82h-7zM79 14h7v82h-7z" fill={f} />
      <path d="m17.5 2 7 12h-14zM39.5 2l7 12h-14zM60.5 2l7 12h-14zM82.5 2l7 12h-14z" fill={s} />
      <path d="M50 42c-12 0-12 14 0 14s12 14 0 14" stroke={s} strokeWidth="5" {...line} />
    </>
  ),
  llana: ({ f, s }) => (
    <>
      <path d="M6 62h88v12H6z" fill={f} />
      <path d="M32 40h8v22h-8zM60 40h8v22h-8z" fill={f} />
      <path d="M22 26h56v16H22z" fill={s} />
      <path d="M12 82h60v7H12z" fill={s} />
    </>
  ),
  lavarropas: ({ f, s, k }) => (
    <>
      <path d="M16 6h68v88H16z" fill={f} />
      <path d="M23 13h24v8H23z" fill={k} />
      <circle cx="72" cy="17" r="4.5" fill={s} />
      <circle cx="50" cy="57" r="25" fill={k} />
      <path d="M32 58c6-6 12-6 18 0s12 6 18 0a18 18 0 0 1-36 0z" fill={s} />
    </>
  ),
  taladro: ({ f, s, k }) => (
    <>
      <path d="M22 20h52v28H52l4 42H34l-6-42h-6z" fill={f} />
      <path d="M74 26h10v16H74zM84 31h14v6H84zM28 78h32v14H28z" fill={s} />
      <path d="M28 27h22v5H28zM28 36h22v5H28z" fill={k} />
    </>
  ),
};

export function Herramienta({ name, ...paints }: { name: ToolName } & Paints) {
  return DRAWINGS[name](paints);
}
