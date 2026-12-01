"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  UserRound,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { matchSearch } from "@/application/storefront";
import { category } from "@/domain/catalog";
import { catalog } from "@/infrastructure/data/catalog-repository";
import {
  decodeCommerce,
  STORAGE_KEY,
} from "@/infrastructure/persistence/local-commerce";
import { useCommerce } from "./store";
import { CartItems, Totals } from "./commerce/components";
import { ScrollScene } from "./home/arcade-finale";
import { PixelMascot } from "./home/pixel-mascot";

const navigation = [
  ["Inicio", "/"],
  ["Videojuegos", "/videojuegos/"],
  ["Películas", "/peliculas/"],
  ["Ofertas", "/ofertas/"],
  ["Explorar", "/#explorar"],
];

export function Brand() {
  return (
    <Link href="/" className="brand" aria-label="NEXUS, inicio">
      <span className="brand-mark" aria-hidden="true">
        N
      </span>
      <span>NEXUS</span>
    </Link>
  );
}

function Overlay({
  title,
  open,
  close,
  drawer,
  children,
}: {
  title: string;
  open: boolean;
  close: () => void;
  drawer?: boolean;
  children: React.ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);
  return (
    <dialog
      ref={dialog}
      className={drawer ? "overlay drawer" : "overlay"}
      aria-label={title}
      onClose={close}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="overlay-body">
        <header>
          <h2>{title}</h2>
          <button
            type="button"
            className="icon-action"
            aria-label="Cerrar"
            onClick={close}
          >
            <X size={20} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

export function Shell({
  children,
  hasVideo,
}: {
  children: React.ReactNode;
  hasVideo: boolean;
}) {
  const path = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [search, setSearch] = useState(false);
  const [text, setText] = useState("");
  const [menu, setMenu] = useState(false);
  const { snapshot, hydrate, drawer, setDrawer, notice, notify, durable } =
    useCommerce();
  const results = text.trim()
    ? catalog
        .all()
        .filter((product) => matchSearch(product, text))
        .slice(0, 7)
    : [];

  useEffect(() => {
    hydrate();
    const storage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && decodeCommerce(event.newValue))
        hydrate();
      if (
        event.key === null ||
        (event.key === STORAGE_KEY && event.newValue === null)
      )
        hydrate();
    };
    const scroll = () => setScrolled(window.scrollY > 24);
    scroll();
    window.addEventListener("storage", storage);
    window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      window.removeEventListener("storage", storage);
      window.removeEventListener("scroll", scroll);
    };
  }, [hydrate]);
  useEffect(() => {
    if (!notice) return;
    const timeout = setTimeout(() => notify(""), 3400);
    return () => clearTimeout(timeout);
  }, [notice, notify]);

  return (
    <>
      <a className="skip-link" href="#main">
        Ir al contenido
      </a>
      <header
        className={`site-header ${path === "/" && !scrolled ? "transparent" : ""}`}
      >
        <div className="nav-inner">
          <Brand />
          <nav aria-label="Navegación principal" className="nav-links">
            {navigation.map(([label, href]) => (
              <Link
                key={href}
                href={href}
                aria-current={path === href ? "page" : undefined}
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="nav-actions">
            <button
              type="button"
              className="icon-action"
              aria-label="Buscar en NEXUS"
              onClick={() => setSearch(true)}
            >
              <Search size={20} />
            </button>
            <Link
              className="icon-action nav-extra"
              href="/favoritos/"
              aria-label={`Favoritos: ${snapshot.favorites.length}`}
            >
              <Heart size={20} />
              {snapshot.favorites.length > 0 && (
                <span>{snapshot.favorites.length}</span>
              )}
            </Link>
            <button
              type="button"
              className="icon-action"
              aria-label={`Carrito: ${snapshot.cart.length}`}
              onClick={() => setDrawer(true)}
            >
              <ShoppingBag size={20} />
              {snapshot.cart.length > 0 && <span>{snapshot.cart.length}</span>}
            </button>
            <Link
              className="icon-action nav-extra"
              href="/cuenta/"
              aria-label="Cuenta"
            >
              <UserRound size={20} />
            </Link>
            <button
              type="button"
              className="icon-action menu-toggle"
              aria-label="Abrir menú"
              onClick={() => setMenu(true)}
            >
              <Menu size={22} />
            </button>
          </div>
        </div>
      </header>
      <main
        id="main"
        data-video={hasVideo ? "available" : undefined}
        data-motion={snapshot.profile.motion}
      >
        {children}
      </main>
      <footer className="site-footer">
        <div className="wrap footer-grid">
          <div>
            <Brand />
            <p>Videojuegos y cine digital en un solo universo.</p>
          </div>
          <nav aria-label="Tienda">
            <strong>Tienda</strong>
            <Link href="/videojuegos/">Videojuegos</Link>
            <Link href="/peliculas/">Películas</Link>
            <Link href="/ofertas/">Ofertas</Link>
          </nav>
          <nav aria-label="Tu espacio">
            <strong>Tu espacio</strong>
            <Link href="/biblioteca/">Biblioteca</Link>
            <Link href="/favoritos/">Favoritos</Link>
            <Link href="/cuenta/">Cuenta y privacidad</Link>
          </nav>
          <nav aria-label="Información">
            <strong>Información</strong>
            <Link href="/#preguntas">Preguntas frecuentes</Link>
            <Link href="/#preguntas">Soporte</Link>
            <Link href="/#nexus">Sobre NEXUS</Link>
          </nav>
        </div>
        <div className="wrap footer-end">
          <span>NEXUS — Beyond Gaming</span>
          <span>Tienda de demostración · Precios simulados en COP</span>
        </div>
      </footer>
      {path === "/" && <ScrollScene variant="finale" />}
      <PixelMascot />
      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
      {!durable && (
        <div className="storage-message" role="status">
          El almacenamiento está deshabilitado. Los cambios se conservarán
          durante esta sesión.
        </div>
      )}
      <Overlay
        title="Buscar en NEXUS"
        open={search}
        close={() => setSearch(false)}
      >
        <form action="/explorar/" onSubmit={() => setSearch(false)}>
          <label className="sr-only" htmlFor="global-search">
            Busca un título, género o plataforma
          </label>
          <div className="field-row">
            <input
              id="global-search"
              name="q"
              type="search"
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="Busca un título, género o plataforma"
              autoFocus
            />
            <button className="button primary">Buscar</button>
          </div>
        </form>
        {text.trim() && (
          <div className="instant-results" aria-live="polite">
            {results.length ? (
              results.map((product) => (
                <Link
                  key={product.slug}
                  href={`/producto/${product.slug}/`}
                  onClick={() => setSearch(false)}
                >
                  <span>
                    {product.title}
                    <small>{category(product)}</small>
                  </span>
                  <ArrowUpRight size={17} />
                </Link>
              ))
            ) : (
              <p>Sin coincidencias.</p>
            )}
          </div>
        )}
      </Overlay>
      <Overlay
        title="Tu carrito"
        open={drawer}
        close={() => setDrawer(false)}
        drawer
      >
        <CartItems compact />
        {snapshot.cart.length > 0 ? (
          <>
            <Totals />
            <Link
              className="button primary"
              href="/carrito/"
              onClick={() => setDrawer(false)}
            >
              Ver carrito <ArrowRight size={18} />
            </Link>
          </>
        ) : (
          <Link
            className="button primary"
            href="/explorar/"
            onClick={() => setDrawer(false)}
          >
            Explorar títulos
          </Link>
        )}
      </Overlay>
      <Overlay title="Menú" open={menu} close={() => setMenu(false)} drawer>
        <nav aria-label="Navegación móvil" className="mobile-links">
          {[
            ...navigation,
            ["Favoritos", "/favoritos/"],
            ["Biblioteca", "/biblioteca/"],
            ["Cuenta", "/cuenta/"],
          ].map(([label, href]) => (
            <Link key={href} href={href} onClick={() => setMenu(false)}>
              {label}
              {label === "Biblioteca" && <BookOpen size={18} />}
            </Link>
          ))}
        </nav>
      </Overlay>
    </>
  );
}
