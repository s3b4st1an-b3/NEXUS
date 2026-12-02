"use client";

import Link from "next/link";
import { Scan, X } from "lucide-react";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import type { Product } from "@/domain/catalog";
import { useCommerce } from "@/presentation/store";
import { Actions, Prices } from "@/presentation/commerce/components";
import { Artwork } from "@/presentation/products/artwork";
import { CaptureGallery } from "@/presentation/products/capture-gallery";
import { ProductCard } from "@/presentation/products/product-card";
import styles from "./grid.module.css";

interface Selection {
  product: Product;
  source: HTMLElement;
  trigger: HTMLButtonElement;
}

export function SpecialOffersGrid({
  products,
}: {
  products: readonly Product[];
}) {
  const [selection, select] = useState<Selection | null>(null);
  const title = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  const flip = useRef<HTMLDivElement>(null);
  const front = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const hover = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const close = useRef<() => void>(() => {});
  const dismissHover = () => {
    clearTimeout(hover.current);
    hover.current = undefined;
  };

  useLayoutEffect(() => () => clearTimeout(hover.current), []);

  useLayoutEffect(() => {
    const layer = dialog.current;
    const card = shell.current;
    const rotor = flip.current;
    const cover = front.current;
    const details = back.current;
    if (!selection || !layer || !card || !rotor || !cover || !details) return;

    const { source, trigger } = selection;
    const original = source.querySelector("article");
    if (!original) return;
    const focusBefore = document.activeElement;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const animated = () =>
      !preference.matches && useCommerce.getState().snapshot.profile.motion;
    const copy = original.cloneNode(true) as HTMLElement;
    copy.inert = true;
    cover.replaceChildren(copy);
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    const previousPadding = root.style.paddingRight;
    const gutter = window.innerWidth - root.clientWidth;
    const padding = parseFloat(getComputedStyle(root).paddingRight);
    root.style.overflow = "hidden";
    if (gutter) root.style.paddingRight = `${padding + gutter}px`;
    const unlockScroll = () => {
      root.style.overflow = previousOverflow;
      root.style.paddingRight = previousPadding;
    };
    layer.showModal();

    const origin = () => {
      const rect = source.getBoundingClientRect();
      const width = card.offsetWidth;
      const height = card.offsetHeight;
      gsap.set(copy, {
        width: rect.width,
        height: rect.height,
        scaleX: width / rect.width,
        scaleY: height / rect.height,
        transformOrigin: "top left",
      });
      return {
        x: rect.left + rect.width / 2 - layer.clientWidth / 2,
        y: rect.top + rect.height / 2 - layer.clientHeight / 2,
        scaleX: rect.width / width,
        scaleY: rect.height / height,
      };
    };
    gsap.set(card, origin());
    gsap.set(layer, { "--veil": 0 });
    gsap.set(rotor, { rotationY: 0 });
    source.dataset.flipped = "true";
    let closing = false;
    let disposed = false;
    let timeline: gsap.core.Timeline;
    const reveal = () => {
      details.inert = false;
      closeButton.current?.focus({ preventScroll: true });
    };
    const finish = () => {
      delete source.dataset.flipped;
      if (layer.open) layer.close();
      unlockScroll();
      if (focusBefore === trigger || source.contains(focusBefore))
        trigger.focus({ preventScroll: true });
      select(null);
    };
    const contract = () => {
      if (closing || disposed) return;
      closing = true;
      timeline.kill();
      layer.focus({ preventScroll: true });
      details.inert = true;
      const duration = animated() ? 0.65 : 0;
      timeline = gsap
        .timeline({
          defaults: { duration, ease: "power3.inOut" },
          onComplete: finish,
        })
        .to(card, origin(), 0)
        .to(rotor, { rotationY: 0 }, 0)
        .to(layer, { "--veil": 0 }, 0);
    };
    close.current = contract;
    const duration = animated() ? 0.78 : 0;
    timeline = gsap
      .timeline({
        defaults: { duration, ease: "power3.inOut" },
        onComplete: reveal,
      })
      .to(card, { x: 0, y: 0, scaleX: 1, scaleY: 1 }, 0)
      .to(rotor, { rotationY: 180 }, 0)
      .to(layer, { "--veil": 1 }, 0);

    return () => {
      disposed = true;
      timeline.kill();
      close.current = () => {};
      delete source.dataset.flipped;
      if (layer.open) layer.close();
      unlockScroll();
    };
  }, [selection]);

  return (
    <>
      <div className="product-grid">
        {products.map((product) => (
          <div
            key={product.slug}
            className={styles.slot}
            onPointerLeave={dismissHover}
            onPointerMove={(event) => {
              if ((event.target as Element).closest(".product-actions")) {
                dismissHover();
                return;
              }
              if (event.pointerType !== "mouse" || selection || hover.current)
                return;
              if (
                !useCommerce.getState().snapshot.profile.motion ||
                matchMedia("(prefers-reduced-motion: reduce)").matches
              )
                return;
              const source = event.currentTarget;
              const trigger = source.querySelector(
                "button[data-preview]",
              ) as HTMLButtonElement;
              hover.current = setTimeout(() => {
                hover.current = undefined;
                if (source.matches(":hover")) select({ product, source, trigger });
              }, 500);
            }}
            onClickCapture={(event) => {
              if (
                !(event.target as Element).closest(".card-art") ||
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
              )
                return;
              event.preventDefault();
              dismissHover();
              const source = event.currentTarget;
              const trigger = source.querySelector<HTMLButtonElement>(
                "button[data-preview]",
              );
              if (trigger) select({ product, source, trigger });
            }}
          >
            <ProductCard product={product} />
            <button
              type="button"
              data-preview
              className={styles.preview}
              aria-label={`Vista previa de ${product.title}`}
              aria-haspopup="dialog"
              onClick={(event) => {
                dismissHover();
                const trigger = event.currentTarget;
                const source = trigger.parentElement;
                if (source) select({ product, source, trigger });
              }}
            >
              <Scan size={18} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
      {selection && (
        <dialog
          ref={dialog}
          className={styles.stage}
          aria-labelledby={title}
          tabIndex={-1}
          onCancel={(event) => {
            if (event.target !== event.currentTarget) return;
            event.preventDefault();
            close.current();
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) close.current();
          }}
        >
          <div ref={shell} className={styles.shell}>
            <div ref={flip} className={styles.flip}>
              <div className={styles.front} ref={front} aria-hidden="true" />
              <div className={styles.back} ref={back} inert>
                <div className={styles.banner}>
                  <Artwork product={selection.product} wide eager />
                  <h3 id={title}>{selection.product.title}</h3>
                </div>
                <button
                  ref={closeButton}
                  type="button"
                  aria-label="Cerrar vista previa"
                  className={styles.close}
                  onClick={() => close.current()}
                >
                  <X size={21} aria-hidden="true" />
                </button>
                <div className={styles.body}>
                  <p className={styles.meta}>
                    {selection.product.genres.join(" / ")}
                    {" · "}
                    {selection.product.platforms.join(", ")}
                  </p>
                  <p>{selection.product.description}</p>
                  <CaptureGallery
                    title={selection.product.title}
                    captures={selection.product.gallery}
                    className={styles.captures}
                    sizes="(max-width: 620px) 29vw, 240px"
                  />
                </div>
                <div className={styles.purchase}>
                  <Prices product={selection.product} />
                  <div className={styles.actions}>
                    <Actions detail product={selection.product} />
                    <Link
                      href={`/producto/${selection.product.slug}/`}
                      className="button secondary"
                    >
                      Ver detalles
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </dialog>
      )}
    </>
  );
}
