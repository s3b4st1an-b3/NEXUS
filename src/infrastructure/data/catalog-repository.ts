import type { CatalogRepository, Product } from "@/domain/catalog";
import data from "./catalog.json";

const products: readonly Product[] = data.map((item) => ({
  ...item,
  kind: item.kind === "game" ? "game" : "movie",
  artSources: Object.fromEntries(
    Object.entries(item.artSources).filter(
      (entry): entry is [string, string] => typeof entry[1] === "string",
    ),
  ),
}));
const indexed = new Map(products.map((product) => [product.slug, product]));

export const catalog: CatalogRepository = {
  all: () => products,
  find: (slug) => indexed.get(slug),
};
