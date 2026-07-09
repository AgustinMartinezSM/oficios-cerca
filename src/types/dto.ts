// DTOs públicos: lo ÚNICO que las páginas pasan a los componentes.
// Jamás contienen email, passwordHash, teléfono oculto ni direcciones (SPEC §7).

export interface CategoryRefDTO {
  slug: string;
  name: string;
  icon: string | null;
}

export interface CategoryCardDTO extends CategoryRefDTO {
  description: string | null;
  isFeatured: boolean;
  professionalsCount: number;
}

export interface CityRefDTO {
  slug: string;
  name: string;
  province: string;
}

export interface ProfessionalCardDTO {
  slug: string;
  businessName: string;
  avatarUrl: string | null;
  verified: boolean;
  acceptsUrgent: boolean;
  categories: CategoryRefDTO[];
  cities: string[]; // nombres de ciudades atendidas
  /** null cuando ratingCount = 0 → la UI muestra "Nuevo" */
  ratingAvg: number | null;
  ratingCount: number;
  bioExcerpt: string | null;
}

export interface PortfolioItemDTO {
  title: string;
  imageUrl: string;
  description: string | null;
}

export interface PublicReviewDTO {
  id: string;
  rating: number;
  comment: string;
  authorName: string; // semianonimizado ("María G.")
  createdAt: string; // ISO
}

export interface ProfessionalProfileDTO {
  slug: string;
  businessName: string;
  avatarUrl: string | null;
  verified: boolean;
  acceptsUrgent: boolean;
  respondsFast: boolean;
  bio: string | null;
  yearsExperience: number;
  /** SOLO presente si el profesional eligió mostrarlo (phoneVisible) */
  phone: string | null;
  categories: CategoryRefDTO[];
  cities: string[];
  baseCity: string | null;
  ratingAvg: number | null;
  ratingCount: number;
  portfolio: PortfolioItemDTO[];
}
