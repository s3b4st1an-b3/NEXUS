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
  const timer = useRef<number | undefined>(undefined);
  const [launching, setLaunching] = useState(false);

  useEffect(() => {
    const scene = region.current;
    const root = document.scrollingElement;
    if (!scene || !root) return;

    let dismissal: number;
    let wheelTime = -Infinity;
    let wheelDistance = 0;
    let wheelRevealed = false;
    let touchStart: { x: number; y: number } | null = null;

    const atEnd = () =>
      root.scrollTop + root.clientHeight >= root.scrollHeight - 2;
    const canReveal = () => atEnd() && !document.querySelector("dialog[open]");
    const hide = () => {
      window.clearTimeout(dismissal);
      delete scene.dataset.visible;
    };
    const reveal = () => {
      if (scene.dataset.visible) return;
      scene.dataset.visible = "true";
      dismissal = window.setTimeout(hide, 2200);
    };
    const onScroll = () => {
      if (!atEnd()) {
        wheelDistance = 0;
        hide();
      }
    };
    const onWheel = (event: WheelEvent) => {
      if (
        event.ctrlKey ||
        event.deltaY <= 0 ||
        Math.abs(event.deltaX) >= event.deltaY
      )
        return;
      if (event.timeStamp - wheelTime > 180) {
        wheelDistance = 0;
        wheelRevealed = false;
      }
      wheelTime = event.timeStamp;
      if (wheelRevealed || !canReveal()) return;
      const multiplier =
        event.deltaMode === 1
          ? 16
          : event.deltaMode === 2
            ? root.clientHeight
            : 1;
      wheelDistance += event.deltaY * multiplier;
      if (wheelDistance >= 36) {
        wheelRevealed = true;
        reveal();
      }
    };
    const onTouchStart = (event: TouchEvent) => {
      const finger = event.touches[0];
      touchStart =
        event.touches.length === 1 && canReveal()
          ? { x: finger.clientX, y: finger.clientY }
          : null;
    };
    const onTouchMove = (event: TouchEvent) => {
      if (!touchStart || event.touches.length !== 1) return;
      const finger = event.touches[0];
      const distance = touchStart.y - finger.clientY;
      if (
        distance >= 36 &&
        distance > Math.abs(touchStart.x - finger.clientX) &&
        canReveal()
      ) {
        touchStart = null;
        reveal();
      }
    };
    const clearTouch = () => {
      touchStart = null;
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") hide();
      if (
        event.repeat ||
        event.defaultPrevented ||
        event.shiftKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        !["End", "PageDown", "ArrowDown", " "].includes(event.key) ||
        (event.target instanceof HTMLElement &&
          event.target.closest(
            "input, textarea, select, button, [contenteditable]",
          ))
      )
        return;
      if (canReveal()) reveal();
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", clearTouch);
    window.addEventListener("touchcancel", clearTouch);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      hide();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", clearTouch);
      window.removeEventListener("touchcancel", clearTouch);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [path]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const goUp = () => {
    if (launching) return;
    const animate =
      motion && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finish = () => {
      if (region.current) delete region.current.dataset.visible;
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
        <span className={styles.float}>
          <Image
            src="/images/branding/come-back-up.webp"
            width={640}
            height={640}
            alt="Personaje morado de pixel art que señala hacia arriba bajo dos flechas y el texto Come Back Up"
            loading="lazy"
          />
        </span>
      </button>
    </section>
  );
}
