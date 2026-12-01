"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import styles from "./come-back-up.module.css";

export function ComeBackUp({
  path,
  motion,
}: {
  path: string;
  motion: boolean;
}) {
  const router = useRouter();
  const region = useRef<HTMLElement>(null);
  const artwork = useRef<HTMLSpanElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const [launching, setLaunching] = useState(false);

  useEffect(() => {
    const section = region.current;
    const image = artwork.current;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    if (!section || !image || !motion) return;

    let stop: (() => void) | undefined;
    let revision = 0;
    const setup = async () => {
      const request = ++revision;
      stop?.();
      stop = undefined;
      if (preference.matches) return;

      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (request !== revision) return;
      gsap.registerPlugin(ScrollTrigger);

      let revealed = false;
      const context = gsap.context(() => {
        ScrollTrigger.create({
          trigger: section,
          start: "top 98%",
          end: "bottom top",
          onToggle: update,
          onRefresh: update,
        });
      }, section);

      function update({ isActive }: { isActive: boolean }) {
        section!.dataset.visible = String(isActive);
        if (!isActive || revealed) return;
        revealed = true;
        if (section!.contains(document.activeElement)) return;
        gsap.fromTo(
          image,
          { opacity: 0, y: 18 },
          {
            opacity: 1,
            y: 0,
            duration: 0.68,
            ease: "power2.out",
            clearProps: "opacity,transform",
          },
        );
      }

      stop = () => {
        context.revert();
        gsap.killTweensOf(image);
        image.style.removeProperty("opacity");
        image.style.removeProperty("transform");
        delete section.dataset.visible;
      };
    };
    const reset = () => void setup().catch(() => undefined);
    reset();
    preference.addEventListener("change", reset);
    return () => {
      ++revision;
      stop?.();
      preference.removeEventListener("change", reset);
    };
  }, [motion, path]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const goUp = () => {
    if (launching) return;
    const animate =
      motion && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finish = () => {
      if (path === "/") {
        document.getElementById("main")?.focus({ preventScroll: true });
        window.scrollTo({ top: 0, behavior: animate ? "smooth" : "instant" });
      } else {
        router.push("/");
      }
      setLaunching(false);
    };
    if (animate) {
      setLaunching(true);
      timer.current = window.setTimeout(finish, 240);
    } else {
      finish();
    }
  };

  return (
    <section
      ref={region}
      className={styles.scene}
      aria-label="Come Back Up"
      data-motion={motion}
    >
      <button
        type="button"
        className={styles.button}
        aria-label="Volver al inicio de NEXUS"
        data-launching={launching}
        onClick={goUp}
      >
        <span className={styles.artwork} ref={artwork}>
          <span className={styles.float}>
            <Image
              src="/images/branding/come-back-up.webp"
              width={640}
              height={640}
              alt="Personaje morado de pixel art que señala hacia arriba bajo dos flechas y el texto Come Back Up"
              loading="lazy"
            />
          </span>
        </span>
      </button>
    </section>
  );
}
