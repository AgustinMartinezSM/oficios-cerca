import { clsx } from "clsx";
import { avatarColor, getInitials } from "@/lib/format";

const SIZES = {
  sm: "size-8 text-xs",
  md: "size-12 text-sm",
  lg: "size-[72px] text-xl",
} as const;

export interface AvatarProps {
  name: string;
  imageUrl?: string | null;
  size?: keyof typeof SIZES;
  className?: string;
}

/** Foto o iniciales con color determinístico (mismo nombre = mismo color, BRAND.md). */
export function Avatar({ name, imageUrl, size = "md", className }: AvatarProps) {
  if (imageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- SVGs locales sin optimizador
      <img
        src={imageUrl}
        alt={name}
        className={clsx("rounded-full object-cover", SIZES[size], className)}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={clsx(
        "inline-flex shrink-0 select-none items-center justify-center rounded-full font-bold",
        SIZES[size],
        avatarColor(name),
        className
      )}
    >
      {getInitials(name)}
    </span>
  );
}
