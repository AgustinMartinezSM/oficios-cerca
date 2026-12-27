import { fitText, phraseSize, signLook, type SignInput, type SignLook } from "@/lib/cartel";
import { Herramienta } from "./herramienta";

const DISPLAY = "var(--font-bevan), Rockwell, Georgia, serif";
const INK = "#1c1917";

interface BigTextProps {
  x: number;
  y: number;
  size: number;
  text: string;
  look: SignLook;
}

/** Letra pintada con su sombra corrida, como la de los carteles hechos a mano. */
function BigText({ x, y, size, text, look }: BigTextProps) {
  return (
    <>
      <text x={x + size * 0.05} y={y + size * 0.05} fontSize={size} fill={look.colors.edge}>
        {text}
      </text>
      <text x={x} y={y} fontSize={size} fill={look.colors.paint}>
        {text}
      </text>
    </>
  );
}

function SideSign({ look }: { look: SignLook }) {
  const { colors: c } = look;
  const top = fitText(look.top, 232, 30, 15);
  const main = fitText(look.main, 232, 64);
  return (
    <>
      <path d="M14 14h118v212H14z" fill={c.paint} />
      <g transform="translate(23 68)">
        <Herramienta name={look.tool} f={c.board} s={c.onPaint} k={c.paint} />
      </g>
      <path d="M14 14h374v212H14z" fill="none" stroke={c.paint} strokeWidth="3" />
      <g fontFamily={DISPLAY} textAnchor="middle">
        <text x="260" y="78" fontSize={top.size} fill={c.second}>
          {top.text}
        </text>
        <BigText x={260} y={122 + main.size * 0.36} size={main.size} text={main.text} look={look} />
      </g>
      <path d="M146 180h228" stroke={c.second} strokeWidth="2.5" />
      <text x="260" y="206" fontSize={phraseSize(look.phrase, 226)} fontWeight="700" textAnchor="middle" fill={c.small}>
        {look.phrase}
      </text>
    </>
  );
}

// Rayos de sol detrás del dibujo: doce cuñas que salen del centro y el marco recorta.
const RAYS = Array.from({ length: 12 }, (_, i) => {
  const point = (angle: number) =>
    `${Math.round(201 + 300 * Math.cos(angle))} ${Math.round(118 - 300 * Math.sin(angle))}`;
  return `M201 118 ${point(i * 0.2616)} ${point(i * 0.2616 + 0.13)}z`;
}).join("");

function ArchSign({ look }: { look: SignLook }) {
  const { colors: c } = look;
  const full = fitText(`${look.top} ${look.main}`, 344, 50, 1);
  const twoLines = full.size < 33;
  const top = fitText(look.top, 320, 20, 14);
  const main = fitText(look.main, 340, 44);
  return (
    <>
      <svg x="14" y="14" width="374" height="104" viewBox="14 14 374 104">
        <path d={RAYS} fill={c.second} opacity=".5" />
      </svg>
      <path d="M137 118a64 64 0 0 1 128 0z" fill={c.paint} />
      <g transform="translate(168 50) scale(.66)">
        <Herramienta name={look.tool} f={c.board} s={c.onPaint} k={c.paint} />
      </g>
      <path d="M14 118h374" stroke={c.paint} strokeWidth="3" />
      <path d="M14 14h374v212H14z" fill="none" stroke={c.paint} strokeWidth="3" />
      <g fontFamily={DISPLAY} textAnchor="middle">
        {twoLines ? (
          <>
            <text x="201" y="142" fontSize={top.size} fill={c.second}>
              {top.text}
            </text>
            <BigText x={201} y={168 + main.size * 0.36} size={main.size} text={main.text} look={look} />
          </>
        ) : (
          <BigText x={201} y={152 + full.size * 0.42} size={full.size} text={full.text} look={look} />
        )}
      </g>
      <text x="201" y="213" fontSize={phraseSize(look.phrase, 340)} fontWeight="700" textAnchor="middle" fill={c.small}>
        {look.phrase}
      </text>
    </>
  );
}

function BandSign({ look }: { look: SignLook }) {
  const { colors: c } = look;
  const top = fitText(look.top, 250, 36, 16);
  const main = fitText(look.main, 340, 66);
  return (
    <>
      <path d="M14 92h374v88H14z" fill={c.paint} />
      <path d="M14 14h374v212H14z" fill="none" stroke={c.paint} strokeWidth="3" />
      <g transform="translate(304 19) scale(.68)">
        <Herramienta name={look.tool} f={c.paint} s={c.second} k={c.board} />
      </g>
      <g fontFamily={DISPLAY}>
        <text x="32" y="66" fontSize={top.size} fill={c.paint}>
          {top.text}
        </text>
        <text x="201" y={136 + main.size * 0.36} fontSize={main.size} textAnchor="middle" fill={c.board}>
          {main.text}
        </text>
      </g>
      <text x="32" y="210" fontSize={phraseSize(look.phrase, 340)} fontWeight="700" fill={c.small}>
        {look.phrase}
      </text>
    </>
  );
}

/** Chapita esmaltada que cuelga del cartel cuando el equipo verificó el perfil. */
function VerifiedPlate() {
  return (
    <>
      <path d="M300 248v20M378 248v20" stroke={INK} strokeWidth="2.5" />
      <rect x="284" y="264" width="112" height="33" rx="7" fill="#153a5f" />
      <rect x="283" y="262" width="112" height="33" rx="7" fill="#24588a" />
      <rect x="286.5" y="265.5" width="105" height="26" rx="4.5" fill="none" stroke="#fff" strokeWidth="1.6" />
      <path d="m294 278 4 4 7-8" fill="none" stroke="#fff" strokeWidth="2.6" />
      <text x="346" y="283.5" fontSize="14" fontWeight="700" textAnchor="middle" fill="#fff">
        Verificado
      </text>
    </>
  );
}

export interface CartelProps {
  pro: SignInput;
  /** Lo fija a mano quien lo pide (ej. la vista previa); si falta, sale de los datos. */
  look?: SignLook;
  className?: string;
}

/** Cartel pintado de un profesional. Reserva el lugar de la chapita para que las filas queden parejas. */
export function Cartel({ pro, look = signLook(pro), className }: CartelProps) {
  const label = `Cartel de ${pro.businessName}${pro.verified ? ", perfil verificado" : ""}`;
  const Shape = { lado: SideSign, arco: ArchSign, faja: BandSign }[look.shape];
  return (
    <svg
      viewBox="0 0 420 300"
      className={className ?? "block h-auto w-full"}
      fontFamily="var(--font-hanken), Arial, sans-serif"
      role="img"
      aria-label={label}
    >
      <path d="M12 14h402v240H12z" fill={INK} opacity=".2" />
      <path d="M4 4h402v240H4z" fill={look.colors.board} />
      <path d="M4 236h402v8H4zM398 4h8v240h-8z" fill={look.colors.edge} />
      <Shape look={look} />
      <path
        d="M9 9h.01M393 9h.01M9 231h.01M393 231h.01"
        stroke={INK}
        strokeWidth="5"
        strokeLinecap="round"
        opacity=".7"
      />
      {pro.verified && <VerifiedPlate />}
    </svg>
  );
}

/** Lugar vacío: todavía nadie de ese oficio trabaja en esa ciudad. */
export function CartelLibre({ detail, className }: { detail: string; className?: string }) {
  const fitted = fitText(detail, 330, 24, 15);
  return (
    <svg viewBox="0 0 420 300" className={className ?? "block h-auto w-full"} role="img" aria-label={`Cartel libre: ${detail}`}>
      <path d="M12 14h402v240H12z" fill={INK} opacity=".2" />
      <path d="M4 4h402v240H4z" fill="#f3ebda" />
      <path d="M4 236h402v8H4zM398 4h8v240h-8z" fill="#e0d2b4" />
      <path d="M14 14h374v212H14z" fill="none" stroke="#14473d" strokeWidth="3" strokeDasharray="10 8" />
      <g transform="translate(286 118) rotate(38 50 50) scale(.95)">
        <Herramienta name="pincel" f="#14473d" s="#bc4a20" k="#f3ebda" />
      </g>
      <g fontFamily={DISPLAY}>
        <text x="36" y="90" fontSize="42" fill="#14473d">
          Cartel libre
        </text>
        <text x="36" y="128" fontSize={fitted.size} fill="#bc4a20">
          {fitted.text}
        </text>
      </g>
      <path d="M36 158h190" stroke="#14473d" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}
