import { discount, normalize, type Product } from "@/domain/catalog";

export const matchSearch = (product: Product, query: string) =>
  normalize(
    [product.title, ...product.tags, ...product.platforms].join(" "),
  ).includes(normalize(query));

export const related = (product: Product, products: readonly Product[]) =>
  products
    .filter(
      (other) => other.kind === product.kind && other.slug !== product.slug,
    )
    .toSorted(
      (a, b) =>
        b.genres.filter((genre) => product.genres.includes(genre)).length -
        a.genres.filter((genre) => product.genres.includes(genre)).length,
    )
    .slice(0, 4);

export function filterProducts(
  products: readonly Product[],
  filters: URLSearchParams,
) {
  const max = Number(filters.get("precio")) || Infinity;
  const result = products.filter(
    (product) =>
      matchSearch(product, filters.get("q") ?? "") &&
      (!filters.get("genero") ||
        product.genres.includes(filters.get("genero")!)) &&
      (!filters.get("plataforma") ||
        product.platforms.includes(filters.get("plataforma")!)) &&
      (!filters.get("ano") ||
        product.released?.startsWith(filters.get("ano")!)) &&
      (!filters.has("descuento") || discount(product) > 0) &&
      product.price <= max,
  );
  return result.sort((a, b) => {
    switch (filters.get("orden")) {
      case "az":
        return a.title.localeCompare(b.title, "es");
      case "precio":
        return a.price - b.price;
      case "precio-desc":
        return b.price - a.price;
      case "nuevo":
        return (b.released ?? "").localeCompare(a.released ?? "");
      default:
        return Number(b.featured) - Number(a.featured);
    }
  });
}
