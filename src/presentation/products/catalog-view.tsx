"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { useState } from "react";
import { filterProducts } from "@/application/storefront";
import { discount } from "@/domain/catalog";
import { catalog } from "@/infrastructure/data/catalog-repository";
import { ProductCard } from "./product-card";
import { CatalogGrid } from "./catalog-grid";

export function CatalogView({ section }: { section: string }) {
  const path = usePathname();
  const search = useSearchParams();
  const products = catalog
    .all()
    .filter((product) =>
      section === "videojuegos"
        ? product.kind === "game"
        : section === "peliculas"
          ? product.kind === "movie"
          : section === "ofertas"
            ? discount(product) > 0
            : true,
    );
  const [pagination, setPagination] = useState({ query: "", limit: 12 });
  const query = search.toString();
  const limit = pagination.query === query ? pagination.limit : 12;
  const results = filterProducts(products, new URLSearchParams(query));
  const genres = [
    ...new Set(products.flatMap((product) => product.genres)),
  ].sort((a, b) => a.localeCompare(b, "es"));
  const platforms = [
    ...new Set(products.flatMap((product) => product.platforms)),
  ].sort();
  const years = [
    ...new Set(
      products.flatMap((product) => product.released?.slice(0, 4) ?? []),
    ),
  ]
    .sort()
    .reverse();
  const set = (key: string, value: string) => {
    const params = new URLSearchParams(search.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    const suffix = params.toString();
    setPagination({ query: suffix, limit: 12 });
    history.replaceState(null, "", suffix ? `${path}?${suffix}` : path);
  };
  const clear = () => {
    setPagination({ query: "", limit: 12 });
    history.replaceState(null, "", path);
  };
  return (
    <>
      <div className="filter-panel" data-mascot-react="thinking">
        <label className="search-field">
          <span>Buscar título</span>
          <div>
            <Search size={17} />
            <input
              type="search"
              value={search.get("q") ?? ""}
              placeholder="Ej. Elden Ring"
              onChange={(event) => set("q", event.target.value)}
            />
          </div>
        </label>
        <label>
          Género
          <select
            value={search.get("genero") ?? ""}
            onChange={(event) => set("genero", event.target.value)}
          >
            <option value="">Todos</option>
            {genres.map((genre) => (
              <option key={genre}>{genre}</option>
            ))}
          </select>
        </label>
        <label>
          Plataforma
          <select
            value={search.get("plataforma") ?? ""}
            onChange={(event) => set("plataforma", event.target.value)}
          >
            <option value="">Todas</option>
            {platforms.map((platform) => (
              <option key={platform}>{platform}</option>
            ))}
          </select>
        </label>
        <label>
          Precio máximo
          <select
            value={search.get("precio") ?? ""}
            onChange={(event) => set("precio", event.target.value)}
          >
            <option value="">Cualquiera</option>
            <option value="50000">$50.000</option>
            <option value="100000">$100.000</option>
            <option value="150000">$150.000</option>
          </select>
        </label>
        <label>
          Año
          <select
            value={search.get("ano") ?? ""}
            onChange={(event) => set("ano", event.target.value)}
          >
            <option value="">Todos</option>
            {years.map((year) => (
              <option key={year}>{year}</option>
            ))}
          </select>
        </label>
        <label>
          Orden
          <select
            value={search.get("orden") ?? ""}
            onChange={(event) => set("orden", event.target.value)}
          >
            <option value="">Selección editorial</option>
            <option value="az">A a Z</option>
            <option value="precio">Menor precio</option>
            <option value="precio-desc">Mayor precio</option>
            <option value="nuevo">Más recientes</option>
          </select>
        </label>
        <label className="check-row">
          <input
            type="checkbox"
            checked={search.has("descuento") || section === "ofertas"}
            disabled={section === "ofertas"}
            onChange={(event) =>
              set("descuento", event.target.checked ? "1" : "")
            }
          />{" "}
          Solo descuentos
        </label>
        <button
          type="button"
          className="text-button"
          onClick={clear}
          disabled={!query}
        >
          Limpiar filtros
        </button>
      </div>
      <p className="result-count" role="status">
        {results.length} {results.length === 1 ? "título" : "títulos"} · Precios
        de demostración en COP
      </p>
      {results.length ? (
        <CatalogGrid arcade={section === "videojuegos"}>
          {results.slice(0, limit).map((product) => (
            <ProductCard key={product.slug} product={product} />
          ))}
        </CatalogGrid>
      ) : (
        <div className="empty-state">
          <h2>Sin coincidencias.</h2>
          <p>Prueba otro título o elimina algún filtro.</p>
          <button type="button" className="button primary" onClick={clear}>
            Limpiar filtros
          </button>
        </div>
      )}
      {limit < results.length && (
        <button
          type="button"
          className="button secondary more"
          onClick={() => setPagination({ query, limit: limit + 12 })}
        >
          Cargar más títulos
        </button>
      )}
    </>
  );
}
