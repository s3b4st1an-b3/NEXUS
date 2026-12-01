"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Gamepad2,
  Pause,
  Play,
  Rotate3D,
} from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import { Actions, Prices } from "@/presentation/commerce/components";
import { useCommerce } from "@/presentation/store";
import { spotlightGames } from "./selection";
import styles from "./spotlight.module.css";

const Scene = dynamic(() => import("./scene"), { ssr: false });
const interval = 12000;
const logos = new Set([
  "black-myth-wukong",
  "assassins-creed-shadows",
  "hogwarts-legacy",
  "ghost-of-tsushima-directors-cut",
  "baldurs-gate-3",
  "forza-horizon-5",
]);
const count = spotlightGames.length;
const reduceQuery = "(prefers-reduced-motion: reduce)";

function motionSubscription(update: () => void) {
  const media = matchMedia(reduceQuery);
  media.addEventListener("change", update);
  return () => media.removeEventListener("change", update);
}

export function NexusSpotlight() {
  const root = useRef<HTMLElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [active, setActive] = useState(0);
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [paused, setPaused] = useState(false);
  const [rotation, setRotation] = useState(true);
  const profileMotion = useCommerce((state) => state.snapshot.profile.motion);
  const reduced = useSyncExternalStore(
    motionSubscription,
    () => matchMedia(reduceQuery).matches,
    () => false,
  );
  const animated = profileMotion && !reduced;
  const playback = animated && !paused;
  const auto = playback && visible && !focused && !hovering && !dragging;
  const { product, accent } = spotlightGames[active];
  const purchasedLabel = product.previousPrice
    ? "Destacado · Oferta demo"
    : "Disponible en la demo";

  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const load = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true);
          load.disconnect();
        }
      },
      { rootMargin: "430px 0px" },
    );
    const observe = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.2 },
    );
    load.observe(node);
    observe.observe(node);
    return () => {
      load.disconnect();
      observe.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!auto) return;
    const timer = window.setTimeout(
      () => setActive((value) => (value + 1) % count),
      interval,
    );
    return () => window.clearTimeout(timer);
  }, [active, auto]);

  useEffect(() => {
    if (!near) return;
    const cover = spotlightGames[(active + 1) % count].product.cover;
    if (cover) {
      const next = new window.Image();
      next.src = cover;
    }
  }, [active, near]);

  const move = (direction: number) =>
    setActive((value) => (value + direction + count) % count);
  const interactive = {
    onPointerEnter: (event: React.PointerEvent) => {
      if (event.pointerType === "mouse") setHovering(true);
    },
    onPointerLeave: () => setHovering(false),
  };

  return (
    <section
      ref={root}
      className={styles.spotlight}
      id="spotlight"
      aria-labelledby="spotlight-title"
      data-motion={animated}
      style={{ "--spot-accent": accent } as CSSProperties}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setFocused(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          move(event.key === "ArrowLeft" ? -1 : 1);
        }
      }}
      onTouchStart={(event) => {
        if (
          (event.target as HTMLElement).closest("button, a, [data-spot-stage]")
        )
          return;
        const finger = event.touches[0];
        touch.current = { x: finger.clientX, y: finger.clientY };
      }}
      onTouchEnd={(event) => {
        const start = touch.current;
        touch.current = null;
        if (!start) return;
        const finger = event.changedTouches[0];
        const distance = finger.clientX - start.x;
        if (
          Math.abs(distance) > 55 &&
          Math.abs(distance) > 1.5 * Math.abs(finger.clientY - start.y)
        )
          move(distance < 0 ? 1 : -1);
      }}
      onTouchCancel={() => {
        touch.current = null;
      }}
    >
      <div key={product.slug} className={styles.backdrop} aria-hidden="true">
        <Image src={product.banner!} alt="" fill sizes="100vw" />
      </div>
      <div className={`wrap ${styles.content}`}>
        <header className={styles.heading}>
          <p className="eyebrow signal">Nexus Spotlight</p>
          <h2 id="spotlight-title">MUNDOS DESTACADOS.</h2>
          <p>
            Los universos que están definiendo una nueva generación del gaming.
          </p>
        </header>
        <div className={styles.layout}>
          <div
            key={`info-${product.slug}`}
            className={`${styles.info} ${styles.arrive}`}
          >
            <p className={styles.index}>
              <span>{String(active + 1).padStart(2, "0")}</span> /{" "}
              {String(count).padStart(2, "0")}
            </p>
            <p className="eyebrow">{product.genres.join(" / ")}</p>
            <h3 className={logos.has(product.slug) ? "sr-only" : undefined}>
              {product.title}
            </h3>
            {logos.has(product.slug) && (
              <Image
                className={styles.logo}
                src={`/images/spotlight/${product.slug}.webp`}
                alt=""
                width={390}
                height={140}
              />
            )}
            <p className={styles.description}>{product.summary}</p>
            {product.developer && (
              <p className={styles.studio}>{product.developer}</p>
            )}
            <p className={styles.platform}>
              <Gamepad2 size={17} aria-hidden="true" />{" "}
              {product.platforms.join(" · ")}
            </p>
            <Link
              className="button secondary"
              href={`/producto/${product.slug}/`}
            >
              Ver detalles <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </div>
          <div className={styles.model} data-spot-stage {...interactive}>
            <div className={styles.stageGlow} aria-hidden="true" />
            {near && (
              <Scene
                product={product}
                accent={accent}
                animated={animated}
                visible={visible}
                spinning={playback && rotation && !dragging}
                onDrag={setDragging}
              />
            )}
            <div className={styles.fallback} aria-hidden="true">
              <Image src={product.cover!} alt="" fill sizes="200px" />
            </div>
            <p className={styles.modelCaption}>Exhibición digital</p>
          </div>
          <div
            key={`offer-${product.slug}`}
            className={`${styles.offer} ${styles.arrive}`}
            {...interactive}
          >
            <p className={styles.available}>
              <i aria-hidden="true" /> {purchasedLabel}
            </p>
            <div className={styles.pricing}>
              <Prices product={product} />
            </div>
            <p className={styles.priceNote}>Precio de demostración en COP</p>
            <Actions product={product} detail />
            <h4>Capturas del juego</h4>
            <div className={styles.gallery}>
              {product.gallery.slice(0, 3).map(({ path }, index) => (
                <a
                  key={path}
                  href={path}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Ampliar captura ${index + 1} de ${product.title}`}
                >
                  <Image
                    src={path}
                    alt=""
                    fill
                    sizes="(max-width: 700px) 36vw, 290px"
                  />
                </a>
              ))}
            </div>
          </div>
          <nav
            className={styles.controls}
            aria-label="Controles de NEXUS Spotlight"
            {...interactive}
          >
            <button
              type="button"
              className="icon-action"
              aria-label="Videojuego anterior"
              onClick={() => move(-1)}
            >
              <ArrowLeft size={21} aria-hidden="true" />
            </button>
            <div className={styles.position}>
              <div className={styles.dots}>
                {spotlightGames.map(({ product: item }, index) => (
                  <button
                    key={item.slug}
                    type="button"
                    aria-pressed={index === active}
                    aria-label={`Mostrar ${item.title}`}
                    onClick={() => setActive(index)}
                  >
                    <span />
                  </button>
                ))}
              </div>
              <div className={styles.progress} aria-hidden="true">
                {auto && <i key={active} />}
              </div>
            </div>
            {animated && (
              <div className={styles.motion}>
                <button
                  type="button"
                  className="icon-action"
                  aria-label={
                    paused ? "Reanudar Spotlight" : "Pausar Spotlight"
                  }
                  onClick={() => setPaused((value) => !value)}
                >
                  {paused ? (
                    <Play size={17} aria-hidden="true" />
                  ) : (
                    <Pause size={17} aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  className="icon-action"
                  aria-label="Giro automático de la carcasa"
                  aria-pressed={rotation}
                  disabled={paused}
                  onClick={() => setRotation((value) => !value)}
                >
                  <Rotate3D size={19} aria-hidden="true" />
                </button>
              </div>
            )}
            <button
              type="button"
              className="icon-action"
              aria-label="Videojuego siguiente"
              onClick={() => move(1)}
            >
              <ArrowRight size={21} aria-hidden="true" />
            </button>
          </nav>
        </div>
        <span className="sr-only" aria-live={auto ? "off" : "polite"}>
          {product.title}, {active + 1} de {count}
        </span>
      </div>
    </section>
  );
}
