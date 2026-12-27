import { encode } from "uqr";

/** Código QR dibujado como una sola figura: se imprime nítido a cualquier tamaño. */
export function CodigoQR({ value, label, className }: { value: string; label: string; className?: string }) {
  // Corrección "Q": se lee aunque se ensucie o se moje una cuarta parte
  const { data, size } = encode(value, { ecc: "Q", border: 4 });
  const path = data.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : ""))).join("");
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={label}
      className={className}
      shapeRendering="crispEdges"
    >
      <path d={`M0 0h${size}v${size}H0z`} fill="#fff" />
      <path d={path} fill="#1c1917" />
    </svg>
  );
}
