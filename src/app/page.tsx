import { existsSync } from "node:fs";
import { join } from "node:path";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Clapperboard,
  Crosshair,
  Film,
  Gamepad2,
  LockKeyhole,
  Monitor,
  ShieldCheck,
  Sparkles,
  Swords,
  Zap,
} from "lucide-react";
import { discount, type Product } from "@/domain/catalog";
import { catalog } from "@/infrastructure/data/catalog-repository";
import { Carousel, FeatureSlide } from "@/presentation/home/carousel";
import { Hero } from "@/presentation/home/hero";
import { Newsletter } from "@/presentation/home/newsletter";
import { Artwork } from "@/presentation/products/artwork";
import { ProductCard } from "@/presentation/products/product-card";

const products = catalog.all();
const games = products.filter((product) => product.kind === "game");
const movies = products.filter((product) => product.kind === "movie");
const highlights = [
  "cyberpunk-2077",
  "red-dead-redemption-2",
  "elden-ring",
].flatMap((slug) => catalog.find(slug) ?? []);
const offers = [
  games.find((product) => product.slug === "red-dead-redemption-2"),
  ...games.filter(
    (product) =>
      product.slug !== "red-dead-redemption-2" && discount(product) >= 30,
  ),
]
  .filter((product): product is Product => !!product)
  .slice(0, 5);
const genreLinks = [
  ["Acción", Crosshair],
  ["Mundo abierto", Monitor],
  ["Fantasía", Swords],
  ["Ciencia ficción", Sparkles],
  ["Terror", Zap],
  ["Indie", Gamepad2],
] as const;

function Heading({
  eyebrow,
  title,
  link,
  action,
}: {
  eyebrow: string;
  title: string;
  link?: string;
  action?: string;
}) {
  return (
    <div className="section-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2>{title}</h2>
      </div>
      {link && (
        <Link className="arrow-link" href={link}>
          {action ?? "Ver todo"} <ArrowUpRight size={17} />
        </Link>
      )}
    </div>
  );
}

export default function Home() {
  const hasVideo = existsSync(
    join(process.cwd(), "public", "videos", "nexus.mp4"),
  );
  const promotion =
    catalog.find("ghost-of-tsushima-directors-cut") ?? games[10];
  const cinema = movies.filter((product) => product.featured && product.cover);
  return (
    <>
      <Hero hasVideo={hasVideo} />
      <div className="benefit-strip">
        <div className="wrap">
          <span>
            <Gamepad2 size={19} /> Videojuegos y cine digital
          </span>
          <span>
            <BookOpen size={19} /> Tu biblioteca en un solo lugar
          </span>
          <span>
            <ShieldCheck size={19} /> Compra en modo demostración
          </span>
        </div>
      </div>
      <div className="wrap home-stack">
        <section id="explorar">
          <Heading
            eyebrow="Selección NEXUS"
            title="EN PRIMER PLANO."
            link="/videojuegos/"
            action="Ver videojuegos"
          />
          <Carousel
            title="Videojuegos destacados"
            slideLabels={highlights.map((product) => product.title)}
            single
            auto
          >
            {highlights.map((product, index) => (
              <FeatureSlide
                product={product}
                key={product.slug}
                eager={index === 0}
              />
            ))}
          </Carousel>
        </section>
        <section>
          <Heading
            eyebrow="Selección editorial"
            title="MÁS POPULARES."
            link="/videojuegos/"
          />
          <Carousel
            title="Videojuegos populares, selección editorial"
            slideLabels={games.slice(3, 11).map((product) => product.title)}
            auto
          >
            {games.slice(3, 11).map((product) => (
              <ProductCard key={product.slug} product={product} />
            ))}
          </Carousel>
        </section>
        {promotion && (
          <section className="wide-promo">
            <div className="feature-art">
              <Artwork product={promotion} wide />
            </div>
            <div>
              <p className="eyebrow">Colección de mundo abierto</p>
              <h2>
                EL CAMINO
                <br />
                DEL FANTASMA.
              </h2>
              <p>{promotion.title}</p>
              <Link
                className="button primary"
                href={`/producto/${promotion.slug}/`}
              >
                Explorar la edición <ArrowRight size={18} />
              </Link>
            </div>
          </section>
        )}
        <section>
          <Heading
            eyebrow="Encuentra tu próximo mundo"
            title="EXPLORA POR GÉNERO."
          />
          <div className="genres">
            {genreLinks.map(([name, Icon]) => (
              <Link
                key={name}
                href={`/explorar/?genero=${encodeURIComponent(name)}`}
              >
                <Icon size={22} />
                <span>{name}</span>
                <ArrowUpRight size={15} />
              </Link>
            ))}
          </div>
        </section>
        <section>
          <Heading
            eyebrow="Precios de demostración"
            title="OFERTAS ESPECIALES."
            link="/ofertas/"
            action="Ver ofertas"
          />
          <div className="product-grid">
            {offers.map((product) => (
              <ProductCard key={product.slug} product={product} />
            ))}
          </div>
        </section>
        <section>
          <Heading
            eyebrow="NEXUS Cine"
            title="EN LA GRAN PANTALLA."
            link="/peliculas/"
            action="Ver películas"
          />
          <Carousel
            title="Películas destacadas"
            slideLabels={cinema.map((product) => product.title)}
          >
            {cinema.map((product) => (
              <ProductCard key={product.slug} product={product} />
            ))}
          </Carousel>
        </section>
        <section className="worlds">
          <Heading eyebrow="Descubrimiento" title="OTROS MUNDOS." />
          <div className="editorial-grid">
            {[catalog.find("hades-ii"), catalog.find("dune-part-two")]
              .flatMap((product) => product ?? [])
              .map((product) => (
                <Link
                  className="editorial-tile"
                  key={product.slug}
                  href={`/producto/${product.slug}/`}
                >
                  <div className="feature-art">
                    <Artwork product={product} wide />
                  </div>
                  <div>
                    <p className="eyebrow">{product.genres[0]}</p>
                    <h3>{product.title}</h3>
                    <span>{product.summary}</span>
                  </div>
                  <ArrowUpRight size={20} />
                </Link>
              ))}
          </div>
        </section>
        <section>
          <Heading eyebrow="Colecciones" title="ELIGE TU UNIVERSO." />
          <div className="collection-grid">
            <Link href="/videojuegos/?genero=Mundo+abierto">
              <Gamepad2 />
              <strong>Mundos abiertos</strong>
              <ArrowUpRight />
            </Link>
            <Link href="/peliculas/?genero=Ciencia+ficci%C3%B3n">
              <Clapperboard />
              <strong>Cine de ciencia ficción</strong>
              <ArrowUpRight />
            </Link>
            <Link href="/videojuegos/?genero=Indie">
              <Sparkles />
              <strong>Selección indie</strong>
              <ArrowUpRight />
            </Link>
          </div>
        </section>
        <section className="identity" id="nexus">
          <div>
            <p className="eyebrow">NEXUS / Beyond Gaming</p>
            <h2>
              MÁS ALLÁ
              <br />
              DE LA PANTALLA.
            </h2>
            <p>
              Desde una partida que se alarga hasta una película que se queda
              contigo. Descubre qué jugar y qué ver en un solo lugar.
            </p>
            <Link className="arrow-link" href="/explorar/">
              Explorar NEXUS <ArrowUpRight size={17} />
            </Link>
          </div>
          <figure className="identity-art">
            <Image
              src="/images/branding/arcade-neon.webp"
              width={960}
              height={1200}
              sizes="(max-width: 570px) 88vw, 400px"
              alt="Póster de una máquina arcade iluminada en violeta con la frase «Life is a game and love is the name»"
            />
            <figcaption>
              <a
                href="https://co.pinterest.com/pin/254946028904621135/"
                target="_blank"
                rel="noreferrer"
              >
                Arte arcade de abirgfx{" "}
                <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            </figcaption>
          </figure>
        </section>
        <section className="platform">
          {[
            [
              "Biblioteca personal",
              "Consulta los títulos adquiridos y su comprobante en cualquier momento desde este navegador.",
              BookOpen,
            ],
            [
              "Juegos y cine digital",
              "Encuentra tus favoritos por género, plataforma, año y precio.",
              Film,
            ],
            [
              "NEXUS Pay",
              "Prueba el flujo completo de compra con métodos y resultados simulados.",
              LockKeyhole,
            ],
          ].map(
            ([title, description, Icon]) =>
              typeof Icon !== "string" && (
                <article key={String(title)}>
                  <Icon size={24} />
                  <h3>{String(title)}</h3>
                  <p>{String(description)}</p>
                </article>
              ),
          )}
        </section>
        <section id="preguntas" className="faq">
          <Heading eyebrow="Ayuda" title="PREGUNTAS FRECUENTES." />
          <div>
            {[
              [
                "¿Se realizan cobros?",
                "Todos los precios y pagos son demostrativos. NEXUS Pay no solicita datos bancarios ni realiza cobros.",
              ],
              [
                "¿Dónde aparecen mis compras?",
                "Las compras aprobadas aparecen en tu biblioteca y en el historial de tu cuenta local.",
              ],
              [
                "¿Puedo descargar los títulos?",
                "Las acciones de jugar y reproducir son simuladas. La demo no distribuye juegos, películas ni claves de licencia.",
              ],
              [
                "¿Se guardan mis datos?",
                "Tu carrito, favoritos, pedidos y preferencias se guardan en este navegador. Pueden borrarse al limpiar sus datos.",
              ],
            ].map(([question, answer]) => (
              <details key={question}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>
        <Newsletter />
      </div>
    </>
  );
}
