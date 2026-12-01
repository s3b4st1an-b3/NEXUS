"use client";

import { useEffect, useRef, useState } from "react";
import type { Product } from "@/domain/catalog";
import { createStage } from "./stage";
import styles from "./spotlight.module.css";

export interface SceneProps {
  product: Product;
  accent: string;
  animated: boolean;
  spinning: boolean;
  visible: boolean;
  onDrag: (dragging: boolean) => void;
}

export default function SpotlightScene({
  product,
  accent,
  animated,
  spinning,
  visible,
  onDrag,
}: SceneProps) {
  const host = useRef<HTMLDivElement>(null);
  const engine = useRef<ReturnType<typeof createStage> | null>(null);
  const pointer = useRef<{ id: number; x: number } | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!host.current) return;
    try {
      const stage = createStage(host.current, () => setReady(false));
      engine.current = stage;
      return () => {
        stage.dispose();
        engine.current = null;
      };
    } catch {
      // The partner image remains visible when a renderer cannot be initialized.
      return;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void engine.current
      ?.show(product, accent, animated)
      .then((applied) => {
        if (!cancelled && applied) setReady(true);
      })
      .catch(() => {
        if (!cancelled) setReady(false);
      });
    return () => {
      cancelled = true;
    };
  }, [product, accent, animated]);

  useEffect(() => {
    engine.current?.setPlayback(spinning, visible);
  }, [spinning, visible]);

  const release = () => {
    if (!pointer.current) return;
    pointer.current = null;
    onDrag(false);
  };

  return (
    <div
      ref={host}
      className={styles.viewport}
      data-webgl={ready}
      tabIndex={ready ? 0 : undefined}
      role={ready ? "group" : undefined}
      aria-label={
        ready
          ? "Carcasa 3D. Arrastra o usa las flechas izquierda y derecha para girarla."
          : undefined
      }
      onPointerDown={(event) => {
        if (!ready || !event.isPrimary || event.button !== 0) return;
        pointer.current = { id: event.pointerId, x: event.clientX };
        event.currentTarget.setPointerCapture(event.pointerId);
        onDrag(true);
      }}
      onPointerMove={(event) => {
        const active = pointer.current;
        if (active?.id !== event.pointerId) return;
        engine.current?.rotate((event.clientX - active.x) * 0.012);
        active.x = event.clientX;
      }}
      onLostPointerCapture={release}
      onPointerCancel={release}
      onPointerUp={release}
      onKeyDown={(event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.stopPropagation();
        event.preventDefault();
        engine.current?.rotate(event.key === "ArrowLeft" ? -0.28 : 0.28);
      }}
    />
  );
}
