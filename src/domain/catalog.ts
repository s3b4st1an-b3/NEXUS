export interface Product {
  id: string;
  slug: string;
  kind: "game" | "movie";
  title: string;
  summary: string;
  description: string;
  genres: string[];
  tags: string[];
  platforms: string[];
  price: number;
  previousPrice?: number | null;
  featured: boolean;
  edition: string;
  cover: string | null;
  banner: string | null;
  gallery: { path: string; source: string }[];
  artSources: Record<string, string>;
  source: string;
  released: string | null;
  developer?: string;
  publisher?: string;
  director?: string;
  duration?: number | null;
  rating?: string | number | null;
  requirements?: string | null;
}

export interface CatalogRepository {
  all(): readonly Product[];
  find(slug: string): Product | undefined;
}

export const category = (product: Product) =>
  product.kind === "game" ? "Videojuego" : "Película";
export const discount = (product: Product) =>
  product.previousPrice && product.previousPrice > product.price
    ? Math.round(100 - (product.price * 100) / product.previousPrice)
    : 0;

export const money = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
}).format;

export const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
