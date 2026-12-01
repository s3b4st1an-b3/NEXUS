"use client";

import Image from "next/image";
import { Maximize2, X, ZoomIn, ZoomOut } from "lucide-react";
import { useId, useLayoutEffect, useRef, useState } from "react";
import styles from "./capture-gallery.module.css";

export function CaptureGallery({
  title,
  captures,
  className,
  sizes,
}: {
  title: string;
  captures: readonly { path: string }[];
  className: string;
  sizes: string;
}) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const lastZoom = useRef(1);
  const drag = useRef<{
    x: number;
    y: number;
    left: number;
    top: number;
  } | null>(null);
  const [index, setIndex] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);
  const capture = index === null ? undefined : captures[index];
  const changeZoom = (step: number) =>
    setZoom((current) => Math.min(3, Math.max(1, current + step)));

  useLayoutEffect(() => {
    const frame = viewport.current;
    if (!frame || index === null) return;
    const before = lastZoom.current;
    lastZoom.current = zoom;
    if (zoom === 1) frame.scrollTo(0, 0);
    else if (before !== zoom) {
      const ratio = zoom / before;
      const centerX = frame.clientWidth / 2;
      const centerY = frame.clientHeight / 2;
      frame.scrollTo(
        (frame.scrollLeft + centerX) * ratio - centerX,
        (frame.scrollTop + centerY) * ratio - centerY,
      );
    }
  }, [index, zoom]);

  return (
    <>
      <div className={className}>
        {captures.map(({ path }, slot) => (
          <button
            type="button"
            key={path}
            className={styles.thumbnail}
            aria-label={`Ampliar captura ${slot + 1} de ${title}`}
            aria-haspopup="dialog"
            onClick={() => {
              lastZoom.current = 1;
              setZoom(1);
              setIndex(slot);
              dialog.current?.showModal();
            }}
          >
            <Image src={path} alt="" fill sizes={sizes} />
            <span className={styles.expand} aria-hidden="true">
              <Maximize2 size={17} />
            </span>
          </button>
        ))}
      </div>
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby={id}
        onClose={() => {
          drag.current = null;
          setIndex(null);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        onTouchStart={(event) => event.stopPropagation()}
        onTouchEnd={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          event.stopPropagation();
          if (event.key === "+" || event.key === "=" || event.key === "-") {
            event.preventDefault();
            changeZoom(event.key === "-" ? -0.5 : 0.5);
          }
        }}
      >
        <div className={styles.frame}>
          <header className={styles.header}>
            <h3 id={id}>
              {title} <span>· Captura {index !== null ? index + 1 : ""}</span>
            </h3>
            <button
              type="button"
              className="icon-action"
              aria-label="Cerrar visor"
              onClick={() => dialog.current?.close()}
              autoFocus
            >
              <X size={21} aria-hidden="true" />
            </button>
          </header>
          <div
            ref={viewport}
            className={styles.viewport}
            data-zoomed={zoom > 1}
            tabIndex={zoom > 1 ? 0 : undefined}
            role={zoom > 1 ? "region" : undefined}
            aria-label={
              zoom > 1
                ? "Imagen ampliada. Desplázate para recorrerla."
                : undefined
            }
            onPointerDown={(event) => {
              if (
                zoom === 1 ||
                event.pointerType !== "mouse" ||
                event.button !== 0
              )
                return;
              const frame = event.currentTarget;
              drag.current = {
                x: event.clientX,
                y: event.clientY,
                left: frame.scrollLeft,
                top: frame.scrollTop,
              };
              frame.setPointerCapture(event.pointerId);
            }}
            onPointerMove={(event) => {
              if (!drag.current) return;
              const { x, y, left, top } = drag.current;
              event.currentTarget.scrollTo(
                left + x - event.clientX,
                top + y - event.clientY,
              );
            }}
            onLostPointerCapture={() => {
              drag.current = null;
            }}
          >
            {capture && (
              <Image
                src={capture.path}
                alt={`Captura ${index! + 1} de ${title}`}
                width={1100}
                height={619}
                sizes="(max-width: 760px) 90vw, 900px"
                style={{ width: `${zoom * 100}%` }}
                draggable={false}
              />
            )}
          </div>
          <div
            className={styles.tools}
            role="group"
            aria-label="Controles de zoom"
          >
            <button
              type="button"
              className="icon-action"
              aria-label="Reducir zoom"
              disabled={zoom === 1}
              onClick={() => changeZoom(-0.5)}
            >
              <ZoomOut size={20} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={styles.zoom}
              aria-label={`Restablecer zoom. Nivel actual ${zoom * 100}%`}
              onClick={() => setZoom(1)}
            >
              {zoom * 100}%
            </button>
            <button
              type="button"
              className="icon-action"
              aria-label="Aumentar zoom"
              disabled={zoom === 3}
              onClick={() => changeZoom(0.5)}
            >
              <ZoomIn size={20} aria-hidden="true" />
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
