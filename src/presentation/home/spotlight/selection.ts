import { catalog } from "@/infrastructure/data/catalog-repository";

export const spotlightGames = [
  ["cyberpunk-2077", "#bd2eea"],
  ["elden-ring", "#b39e65"],
  ["red-dead-redemption-2", "#cf624a"],
  ["god-of-war-ragnarok", "#667fdd"],
  ["marvels-spider-man-2", "#be446d"],
  ["black-myth-wukong", "#a77b54"],
  ["doom-the-dark-ages", "#bc6336"],
  ["assassins-creed-shadows", "#cb506e"],
  ["hogwarts-legacy", "#8e72e3"],
  ["ghost-of-tsushima-directors-cut", "#b74f70"],
  ["baldurs-gate-3", "#bd7455"],
  ["forza-horizon-5", "#d453be"],
].flatMap(([slug, accent]) => {
  const product = catalog.find(slug);
  return product?.cover && product.banner && product.gallery.length >= 2
    ? [{ product, accent }]
    : [];
});
