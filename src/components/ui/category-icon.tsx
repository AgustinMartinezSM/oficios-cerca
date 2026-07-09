import {
  Zap,
  Droplets,
  Flame,
  BrickWall,
  PaintRoller,
  AirVent,
  KeyRound,
  Leaf,
  Hammer,
  Anvil,
  Home,
  PanelsTopLeft,
  WashingMachine,
  Wrench,
  type LucideIcon,
} from "lucide-react";

// Mapa fijo icono-por-categoría (BRAND.md §1.5 del draft UX). Desconocido → wrench.
const ICONS: Record<string, LucideIcon> = {
  zap: Zap,
  droplets: Droplets,
  flame: Flame,
  "brick-wall": BrickWall,
  "paint-roller": PaintRoller,
  "air-vent": AirVent,
  "key-round": KeyRound,
  leaf: Leaf,
  hammer: Hammer,
  anvil: Anvil,
  home: Home,
  "panels-top-left": PanelsTopLeft,
  "washing-machine": WashingMachine,
  wrench: Wrench,
};

export function CategoryIcon({ name, className }: { name: string | null; className?: string }) {
  const Icon = (name && ICONS[name]) || Wrench;
  return <Icon aria-hidden className={className} />;
}
