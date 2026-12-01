import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { related } from "@/application/storefront";
import { category } from "@/domain/catalog";
import { catalog } from "@/infrastructure/data/catalog-repository";
import { Actions, Buy, Prices } from "@/presentation/commerce/components";
import { Artwork } from "@/presentation/products/artwork";
import { ProductCard } from "@/presentation/products/product-card";

type PageProps = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () =>
  catalog.all().map(({ slug }) => ({ slug }));

async function load({ params }: PageProps) {
  const product = catalog.find((await params).slug);
  if (!product) notFound();
  return product;
}

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const product = await load(props);
  return {
    title: product.title,
    description: product.summary,
    openGraph: { title: product.title, description: product.summary },
  };
}

export default async function ProductPage(props: PageProps) {
  const product = await load(props);
  const isGame = product.kind === "game";
  const info = [
    ["Edición", product.edition],
    ["Géneros", product.genres.join(", ")],
    ["Plataforma", product.platforms.join(", ")],
    [
      "Lanzamiento",
      product.released?.length === 10
        ? new Intl.DateTimeFormat("es-CO", {
            dateStyle: "long",
            timeZone: "UTC",
          }).format(new Date(product.released))
        : product.released,
    ],
    ["Desarrollador", product.developer],
    ["Distribuidor", product.publisher],
    ["Dirección", product.director],
    ["Duración", product.duration ? `${product.duration} min` : null],
    [
      "Clasificación de la fuente",
      typeof product.rating === "number"
        ? `${product.rating}+`
        : product.rating,
    ],
  ].filter(([, value]) => Boolean(value));
  return (
    <article className="detail">
      <section className="detail-hero">
        <div className="feature-art">
          <Artwork product={product} wide eager />
        </div>
        <div className="wrap detail-heading">
          <nav className="breadcrumbs" aria-label="Ruta de navegación">
            <Link href="/">Inicio</Link>
            <span aria-hidden="true">/</span>
            <Link href={isGame ? "/videojuegos/" : "/peliculas/"}>
              {isGame ? "Videojuegos" : "Películas"}
            </Link>
          </nav>
          <p className="eyebrow">
            {category(product)} / {product.genres.join(" / ")}
          </p>
          <h1>{product.title}</h1>
          <p>{product.summary}</p>
        </div>
      </section>
      <div className="wrap detail-body">
        <div>
          <section>
            <h2>{isGame ? "Sobre el videojuego" : "Sinopsis"}</h2>
            <p>{product.description}</p>
          </section>
          {product.gallery.length > 0 && (
            <section>
              <h2>Galería</h2>
              <div className="gallery">
                {product.gallery.map(({ path }, index) => (
                  <a key={path} href={path} target="_blank" rel="noreferrer">
                    <Image
                      src={path}
                      width={650}
                      height={366}
                      alt={`Captura ${index + 1} de ${product.title}`}
                      loading="lazy"
                    />
                  </a>
                ))}
              </div>
            </section>
          )}
          {product.requirements && (
            <details className="requirements">
              <summary>Requisitos mínimos para PC</summary>
              <p>{product.requirements}</p>
            </details>
          )}
          <section>
            <h2>Información de la edición</h2>
            <dl className="product-specs">
              {info.map(([key, value]) => (
                <div key={key}>
                  <dt>{key}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <a
              href={product.source}
              target="_blank"
              rel="noreferrer"
              className="arrow-link"
            >
              Consultar fuente del producto <ArrowUpRight size={17} />
            </a>
          </section>
        </div>
        <aside className="panel purchase-panel">
          <div className="detail-cover">
            <Artwork product={product} />
          </div>
          <p className="caption">Licencia digital · Demostración</p>
          <Prices product={product} />
          <Buy product={product} />
          <Actions product={product} detail />
        </aside>
      </div>
      <section className="wrap related">
        <h2>TAMBIÉN TE PUEDE GUSTAR.</h2>
        <div className="product-grid">
          {related(product, catalog.all()).map((item) => (
            <ProductCard key={item.slug} product={item} />
          ))}
        </div>
      </section>
    </article>
  );
}
