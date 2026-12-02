"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { useCommerce } from "@/presentation/store";
import styles from "./hardware.module.css";

const assets = {
  controller: {
    poster: "/images/branding/nexus-controller-3d.webp",
    label: "Mando NEXUS en grafito con bordes iluminados en violeta",
  },
  arcade: {
    poster: "/images/branding/nexus-arcade-3d.webp",
    label: "Máquina arcade NEXUS con pantalla de tubo y controles violetas",
  },
};

export function HardwareView({ kind }: { kind: keyof typeof assets }) {
  const host = useRef<HTMLDivElement>(null);
  const motion = useCommerce((state) => state.snapshot.profile.motion);
  const allowed = useRef(motion);
  useEffect(() => {
    allowed.current = motion;
  }, [motion]);
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let stop: (() => void) | undefined;
    let cancelled = false;
    const observer = new IntersectionObserver(
      ([record]) => {
        if (!record.isIntersecting) return;
        observer.disconnect();
        void import("./stage")
          .then(({ hardwareStage }) => {
            if (!cancelled)
              stop = hardwareStage(element, kind, () => allowed.current);
          })
          .catch(() => undefined);
      },
      { rootMargin: "200px" },
    );
    observer.observe(element);
    return () => {
      cancelled = true;
      observer.disconnect();
      stop?.();
    };
  }, [kind]);

  return (
    <div
      ref={host}
      className={`${styles.view} ${styles[kind]}`}
      data-hardware={kind}
      role="group"
      tabIndex={0}
      aria-label={
        assets[kind].label +
        ". Arrastra para girar o usa las flechas del teclado."
      }
    >
      <span className={styles.hint}>Arrastra para girar · 360°</span>
      <Image
        src={assets[kind].poster}
        alt=""
        fill
        sizes="(max-width: 700px) 86vw, 580px"
      />
    </div>
  );
}
