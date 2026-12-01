"use client";

import useEmblaCarousel from "embla-carousel-react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Product } from "@/domain/catalog";
import { Buy, Prices } from "@/presentation/commerce/components";
import { Artwork } from "@/presentation/products/artwork";
import { useCommerce } from "@/presentation/store";

export function Carousel({
  title,
  slideLabels,
  children,
  single = false,
  auto = false,
  autoplayDelay = 3800,
}: {
  title: string;
  slideLabels: string[];
  children: ReactNode[];
  single?: boolean;
  auto?: boolean;
  autoplayDelay?: number;
}) {
  const [view, embla] = useEmblaCarousel({
    align: "start",
    loop: auto,
    containScroll: single ? false : "trimSnaps",
  });
  const [selected, select] = useState(0);
  const [snaps, setSnaps] = useState(slideLabels.length);
  const [paused, setPaused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(true);
  const motion = useCommerce((state) => state.snapshot.profile.motion);
  const container = useRef<HTMLElement>(null);
  const autoplay =
    auto &&
    visible &&
    !paused &&
    !dragging &&
    !focused &&
    !reduced &&
    motion &&
    snaps > 1;

  useEffect(() => {
    const current = container.current;
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.15 },
    );
    if (current) observer.observe(current);
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(preference.matches);
    update();
    preference.addEventListener("change", update);
    return () => {
      observer.disconnect();
      preference.removeEventListener("change", update);
    };
  }, []);
  useEffect(() => {
    if (!embla) return;
    const update = () => {
      select(embla.selectedScrollSnap());
      setSnaps(embla.scrollSnapList().length);
    };
    update();
    const startDrag = () => setDragging(true);
    const endDrag = () => setDragging(false);
    embla
      .on("select", update)
      .on("reInit", update)
      .on("pointerDown", startDrag)
      .on("pointerUp", endDrag);
    return () => {
      embla
        .off("select", update)
        .off("reInit", update)
        .off("pointerDown", startDrag)
        .off("pointerUp", endDrag);
    };
  }, [embla]);
  useEffect(() => {
    if (!autoplay || !embla) return;
    const timer = setTimeout(() => {
      if (embla.canScrollNext()) embla.scrollNext();
      else embla.scrollTo(0);
    }, autoplayDelay);
    return () => clearTimeout(timer);
  }, [autoplay, autoplayDelay, embla, selected]);

  return (
    <section
      ref={container}
      className={`carousel ${single ? "carousel-feature" : ""}`}
      aria-roledescription="carrusel"
      aria-label={title}
      onFocusCapture={(event) =>
        setFocused(
          !!(event.target as HTMLElement).closest(".carousel-viewport"),
        )
      }
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setFocused(false);
      }}
      onKeyDown={(event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        if (event.key === "ArrowLeft") embla?.scrollPrev(reduced);
        else embla?.scrollNext(reduced);
      }}
    >
      <div className="carousel-viewport" ref={view}>
        <div className="carousel-track">
          {children.map((child, index) => (
            <div
              key={slideLabels[index]}
              className="carousel-slide"
              role="group"
              aria-roledescription="diapositiva"
              aria-label={`${index + 1} de ${slideLabels.length}: ${slideLabels[index]}`}
              inert={single && selected !== index}
            >
              {child}
            </div>
          ))}
        </div>
      </div>
      <div className="carousel-controls">
        {single ? (
          <div className="carousel-dots">
            {Array.from({ length: snaps }, (_, index) => (
              <button
                key={index}
                type="button"
                aria-label={`Ver ${slideLabels[index]}`}
                aria-pressed={index === selected}
                onClick={() => {
                  embla?.scrollTo(index, reduced);
                }}
              >
                <span />
              </button>
            ))}
          </div>
        ) : (
          <span className="caption">
            {selected + 1} / {snaps}
          </span>
        )}
        <div className="carousel-buttons">
          {auto && !reduced && motion && (
            <button
              type="button"
              className="icon-action"
              aria-label={paused ? "Reanudar carrusel" : "Pausar carrusel"}
              onClick={() => setPaused(!paused)}
            >
              {paused ? <Play size={16} /> : <Pause size={16} />}
            </button>
          )}
          <button
            type="button"
            className="icon-action"
            aria-label="Diapositiva anterior"
            disabled={!auto && !single && selected === 0}
            onClick={() => {
              embla?.scrollPrev(reduced);
            }}
          >
            <ArrowLeft size={19} />
          </button>
          <button
            type="button"
            className="icon-action"
            aria-label="Diapositiva siguiente"
            disabled={!auto && !single && selected === snaps - 1}
            onClick={() => {
              embla?.scrollNext(reduced);
            }}
          >
            <ArrowRight size={19} />
          </button>
        </div>
      </div>
      {single && (
        <div className="carousel-progress" aria-hidden="true">
          {autoplay && (
            <i
              key={selected}
              style={{ animationDuration: `${autoplayDelay}ms` }}
            />
          )}
        </div>
      )}
    </section>
  );
}

export function FeatureSlide({
  product,
  eager,
}: {
  product: Product;
  eager?: boolean;
}) {
  return (
    <article className="feature-slide">
      <div className="feature-art">
        <Artwork product={product} wide eager={eager} />
      </div>
      <div className="feature-copy">
        <p className="eyebrow">{product.genres.join(" / ")}</p>
        <h3>{product.title}</h3>
        <p>{product.summary}</p>
        <Prices product={product} />
        <div className="field-row">
          <Buy product={product} />
          <Link
            className="button secondary"
            href={`/producto/${product.slug}/`}
          >
            Ver detalles
          </Link>
        </div>
      </div>
    </article>
  );
}
