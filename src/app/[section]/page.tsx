import { HardwareView } from "@/presentation/home/hardware/hardware-view";
import hardware from "@/presentation/home/hardware/hardware.module.css";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GengarLoader } from "@/presentation/gengar-loader";
import {
  Account,
  Cart,
  Favorites,
  Library,
} from "@/presentation/commerce/account";
import { Payment } from "@/presentation/commerce/payment";
import { CatalogView } from "@/presentation/products/catalog-view";
import { OffersHeading } from "@/presentation/products/offers-heading";
import { CinemaHeading } from "@/presentation/products/cinema-heading";
import { ScrollScene } from "@/presentation/home/arcade-finale";
import sky from "@/presentation/products/cinema-sky.module.css";

const sections = {
  videojuegos: [
    "VIDEOJUEGOS.",
    "Acción, aventura y mundos en los que vale la pena perderse.",
  ],
  peliculas: [
    "PELÍCULAS.",
    "Clásicos, estrenos de catálogo y mundos de cine digital.",
  ],
  ofertas: [
    "OFERTAS.",
    "Una selección de títulos con descuentos de demostración.",
  ],
  explorar: ["EXPLORA NEXUS.", "Encuentra tu próximo videojuego o película."],
  favoritos: ["FAVORITOS.", "Los títulos que guardaste para después."],
  carrito: [
    "TU CARRITO.",
    "Revisa tus títulos antes de pasar al pago simulado.",
  ],
  checkout: ["NEXUS PAY.", "Modo demostración · Pesos colombianos"],
  biblioteca: [
    "TU BIBLIOTECA.",
    "Videojuegos y películas adquiridos en este navegador.",
  ],
  cuenta: [
    "TU CUENTA.",
    "Perfil, preferencias e historial de pedidos de demostración.",
  ],
} as const;
type Section = keyof typeof sections;
type PageProps = { params: Promise<{ section: string }> };
export const dynamicParams = false;
export const generateStaticParams = () =>
  Object.keys(sections).map((section) => ({ section }));

function sectionInfo(section: string) {
  if (!Object.hasOwn(sections, section)) notFound();
  return sections[section as Section];
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const [title, description] = sectionInfo((await params).section);
  return { title: title.slice(0, -1), description };
}

export default async function SectionPage({ params }: PageProps) {
  const { section } = await params;
  const [title, description] = sectionInfo(section);
  const views = {
    cuenta: Account,
    carrito: Cart,
    favoritos: Favorites,
    biblioteca: Library,
    checkout: Payment,
  };
  const View = views[section as keyof typeof views];
  const breadcrumbs = (
    <nav className="breadcrumbs" aria-label="Ruta de navegación">
      <Link href="/">Inicio</Link>
      <span aria-hidden="true">/</span>
      <span aria-current="page">{title.slice(0, -1)}</span>
    </nav>
  );
  if (section === "peliculas") {
    return (
      <section aria-labelledby="page-title">
        <CinemaHeading title={title} description={description}>
          {breadcrumbs}
        </CinemaHeading>
        <ScrollScene variant="cinema" />
        <div id="catalogo-peliculas" tabIndex={-1} className={sky.catalog}>
          <div className={sky.backdrop} aria-hidden="true">
            <div className={sky.window}>
              <div className={sky.plate}>
                <i />
                <i />
                <i />
                <i />
              </div>
            </div>
          </div>
          <div className="wrap">
            <Suspense fallback={<GengarLoader label="Cargando catálogo…" />}>
              <CatalogView section={section} />
            </Suspense>
          </div>
        </div>
      </section>
    );
  }
  return (
    <section className="wrap inner-page" aria-labelledby="page-title">
      {breadcrumbs}
      {section === "ofertas" ? (
        <OffersHeading title={title} description={description} />
      ) : (
        <header
          className={
            section === "videojuegos"
              ? `page-heading ${hardware.feature}`
              : "page-heading"
          }
        >
          <div>
            <h1 id="page-title">{title}</h1>
            <p>{description}</p>
          </div>
          {section === "videojuegos" && <HardwareView kind="controller" />}
        </header>
      )}
      {View ? (
        <View />
      ) : (
        <Suspense fallback={<GengarLoader label="Cargando catálogo…" />}>
          <CatalogView section={section} />
        </Suspense>
      )}
    </section>
  );
}
