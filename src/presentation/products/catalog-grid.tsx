"use client";

import { Children, useEffect, useRef, type ReactNode } from "react";
import styles from "./catalog-grid.module.css";
import { advance, corridors, placeRunners } from "./catalog-corridors";

const sprites = ["pac", "red", "cyan", "pink", "orange"] as const;

export function CatalogGrid({
  arcade,
  children,
}: {
  arcade: boolean;
  children: ReactNode;
}) {
  const grid = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const count = Children.count(children);

  useEffect(() => {
    const board = grid.current;
    const animation = layer.current;
    if (!arcade || !board || !animation) return;

    const actors = [
      ...animation.querySelectorAll<HTMLElement>("[data-runner]"),
    ];
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    let route = corridors(board);
    let runners = route.length ? placeRunners(route, actors.length) : [];
    let viewport = false;
    let frame = 0;
    let layoutFrame = 0;
    let previous = 0;

    const draw = (now: number) => {
      const elapsed = previous ? Math.min(now - previous, 50) : 0;
      previous = now;
      actors.forEach((actor, i) => {
        const { x, y, angle, flip } = advance(runners, i, elapsed);
        actor.style.transform = `translate3d(${x}px,${y}px,0)`;
        actor.style.setProperty(
          "--facing",
          i === 0 ? `rotate(${angle}rad)` : `scaleX(${flip ? -1 : 1})`,
        );
      });
      frame = requestAnimationFrame(draw);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      previous = 0;
      const active =
        viewport && !document.hidden && !preference.matches && route.length > 0;
      animation.hidden = !active;
      if (active) frame = requestAnimationFrame(draw);
    };
    const resize = new ResizeObserver(() => {
      if (layoutFrame) return;
      layoutFrame = requestAnimationFrame(() => {
        layoutFrame = 0;
        route = corridors(board);
        runners = route.length ? placeRunners(route, actors.length) : [];
        sync();
      });
    });
    resize.observe(board);
    for (const item of board.querySelectorAll(":scope > article"))
      resize.observe(item);
    const intersection = new IntersectionObserver(([entry]) => {
      viewport = entry.isIntersecting;
      sync();
    });
    intersection.observe(board);
    preference.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(layoutFrame);
      resize.disconnect();
      intersection.disconnect();
      preference.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [arcade, count]);

  return (
    <div
      ref={grid}
      className={`product-grid${arcade ? ` ${styles.arcade}` : ""}`}
    >
      {children}
      {arcade && (
        <div ref={layer} className={styles.layer} aria-hidden="true" hidden>
          {sprites.map((sprite) => (
            <span
              data-runner
              key={sprite}
              className={sprite === "pac" ? styles.hunter : undefined}
            >
              <i
                style={{
                  backgroundImage: `url(/images/branding/arcade-${sprite}.webp)`,
                }}
              />
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
