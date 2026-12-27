// El cartel pintado de cada profesional. Todo sale de sus datos: el nombre se reparte en dos
// renglones, el dibujo depende del oficio y la forma y los colores, de su dirección web (así
// cada cartel es siempre el mismo). Sin fotos ni archivos: es un dibujo SVG.

export type SignShape = "lado" | "arco" | "faja";

export type ToolName =
  | "foco" | "enchufe" | "tablero" | "canilla" | "llama" | "rodillo" | "pincel" | "techo" | "cuchara"
  | "aire" | "llave" | "regadera" | "serrucho" | "reja" | "llana" | "lavarropas" | "taladro";

export interface SignColors {
  board: string;
  edge: string;
  paint: string;
  second: string;
  /** Segunda pintura cuando el dibujo va sobre un fondo de color `paint`. */
  onPaint: string;
  small: string;
}

export interface SignInput {
  slug: string;
  businessName: string;
  verified: boolean;
  categories: Array<{ slug: string; name: string }>;
  phrase: string | null;
}

export interface FittedText {
  text: string;
  size: number;
}

export interface SignLook {
  shape: SignShape;
  colors: SignColors;
  tool: ToolName;
  top: string;
  main: string;
  phrase: string;
}

export const SIGN_PHRASE_MAX = 28;

const GREEN = "#14473d";
const COPPER = "#bc4a20";
const BLUE = "#24588a";
const LIME = "#fbfaf6";
const CREAM = "#f3ebda";
const PINK = "#f6d3c1";

/** Ninguno tiene el tablero verde: colgado del portón no se vería. */
export const SIGN_COLORS: SignColors[] = [
  { board: BLUE, edge: "#153a5f", paint: LIME, second: "#c6dcf0", onPaint: "#7ba6cf", small: LIME },
  { board: CREAM, edge: "#e0d2b4", paint: GREEN, second: COPPER, onPaint: "#e9b79f", small: GREEN },
  { board: COPPER, edge: "#8f3515", paint: LIME, second: "#f7d6c5", onPaint: "#e9a688", small: LIME },
  { board: CREAM, edge: "#e0d2b4", paint: BLUE, second: COPPER, onPaint: "#e9b79f", small: "#1d4a76" },
  { board: PINK, edge: "#e6b9a2", paint: GREEN, second: COPPER, onPaint: "#e9b79f", small: GREEN },
  { board: CREAM, edge: "#e0d2b4", paint: COPPER, second: GREEN, onPaint: "#f7d6c5", small: "#8f3515" },
];

const SHAPES: SignShape[] = ["lado", "arco", "faja"];

const TOOLS: Record<string, ToolName[]> = {
  electricidad: ["enchufe", "foco", "tablero"],
  plomeria: ["canilla"],
  gas: ["llama"],
  albanileria: ["cuchara"],
  pintura: ["rodillo", "pincel"],
  "aire-acondicionado": ["aire"],
  cerrajeria: ["llave"],
  jardineria: ["regadera"],
  carpinteria: ["serrucho"],
  herreria: ["reja"],
  techos: ["techo"],
  durlock: ["llana"],
  electrodomesticos: ["lavarropas"],
  montajes: ["taladro"],
};

/** Ancho de cada letra de Bevan, en proporción al tamaño: permite calcular si el nombre entra. */
const LETTER_WIDTHS = new Map(
  ([
    [" ", 0.21],
    ["'", 0.29],
    [".,", 0.3],
    ["j", 0.39],
    ["-", 0.4],
    ["l", 0.42],
    ["ií/", 0.43],
    ["t", 0.46],
    ["IÍf1", 0.47],
    ["r", 0.53],
    ["s", 0.57],
    ["c", 0.58],
    ["eé", 0.6],
    ["z7", 0.61],
    ["x2", 0.62],
    ["35", 0.63],
    ["Joó", 0.65],
    ["469", 0.66],
    ["g", 0.67],
    ["aá08", 0.68],
    ["vy", 0.69],
    ["q", 0.71],
    ["bk", 0.72],
    ["FLdp", 0.73],
    ["uúü", 0.75],
    ["Sh", 0.76],
    ["Znñ", 0.77],
    ["EÉ", 0.78],
    ["P", 0.79],
    ["C", 0.81],
    ["B", 0.82],
    ["TY", 0.84],
    ["OÓ&", 0.85],
    ["ADGKRÁ", 0.86],
    ["QUVÚÜ", 0.87],
    ["X", 0.9],
    ["HNÑ", 0.92],
    ["w", 1.03],
    ["m", 1.1],
    ["M", 1.15],
    ["W", 1.31],
  ] as Array<[string, number]>).flatMap(([letters, width]) => [...letters].map((l) => [l, width] as const))
);

export function textWidth(text: string): number {
  return [...text].reduce((sum, letter) => sum + (LETTER_WIDTHS.get(letter) ?? 0.8), 0);
}

/** El tamaño más grande que entra en `maxWidth`. Si quedaría ilegible, corta el texto con "…". */
export function fitText(text: string, maxWidth: number, maxSize: number, minSize = 20): FittedText {
  let fitted = text;
  while (textWidth(fitted) * minSize > maxWidth && fitted.length > 2) {
    fitted = `${fitted.replace(/…$/, "").slice(0, -1).trimEnd()}…`;
  }
  const size = Math.min(maxSize, maxWidth / Math.max(textWidth(fitted), 0.1));
  return { text: fitted, size: Math.round(size * 10) / 10 };
}

/** Tamaño de la frase chica (letra de texto, no de cartel) para que no toque el marco. */
export function phraseSize(text: string, maxWidth: number): number {
  const width = [...text].reduce((sum, c) => sum + (c !== c.toLowerCase() || c === "m" || c === "w" ? 0.8 : 0.5), 0);
  return Math.round(Math.min(17, maxWidth / Math.max(width, 1)) * 10) / 10;
}

const LINKERS = new Set(["de", "del", "la", "las", "los", "el", "y"]);

/** "Electricidad del Puerto" => arriba "Electricidad", grande "del Puerto". */
export function splitBusinessName(name: string): { top: string; main: string } {
  const words = name.trim().split(/\s+/);
  if (words.length < 2) return { top: "", main: words[0] ?? "" };
  let start = words.length - 1;
  while (start > 1 && LINKERS.has(words[start - 1]!.toLowerCase())) start--;
  return { top: words.slice(0, start).join(" "), main: words.slice(start).join(" ") };
}

// Cambiarla vuelve a repartir formas y colores en todos los carteles. Esta los deja variados en los
// datos de ejemplo.
const SEED = "cartel-40194";

function hash(text: string): number {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h ^= h >>> 15;
  return (Math.imul(h, 2246822507) ^ (h >>> 13)) >>> 0;
}

const plain = (text: string) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** El oficio que nombra el propio negocio ("Gas y Agua Farías" => gas) o, si no nombra, el primero. */
export function mainCategory<T extends { slug: string }>(businessName: string, categories: T[]): T | undefined {
  const words = plain(businessName).split(/[^a-z]+/);
  return (
    categories.find((c) => {
      const root = c.slug.split("-")[0]!.slice(0, 5);
      return words.some((w) => w.startsWith(root));
    }) ?? categories[0]
  );
}

export function signLook(input: SignInput): SignLook {
  const h = hash(`${SEED}:${input.slug}`);
  const category = mainCategory(input.businessName, input.categories);
  const tools = (category && TOOLS[category.slug]) ?? ["taladro"];
  const { top, main } = splitBusinessName(input.businessName);
  const second = input.categories.find((c) => c !== category)?.name.toLowerCase();
  const alsoPhrase = second && `También ${second.length > 18 ? second.split(" ")[0] : second}`;
  return {
    shape: SHAPES[h % 3]!,
    colors: SIGN_COLORS[(h >>> 4) % SIGN_COLORS.length]!,
    tool: tools[(h >>> 9) % tools.length]!,
    top: top || (category?.name ?? ""),
    main,
    phrase: input.phrase || alsoPhrase || "Presupuesto gratis",
  };
}

/** Clave de un cartel de la portada. Vacío = "todos los oficios" o "todas las ciudades". */
export function homeSignKey(categorySlug: string, citySlug: string): string {
  return `${categorySlug}|${citySlug}`;
}
