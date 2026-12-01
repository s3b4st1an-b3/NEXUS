"use client";

import { useEffect, useRef } from "react";
import { useCommerce } from "@/presentation/store";
import { startMascot } from "./engine";
import styles from "./nexus-mascot.module.css";

export function NexusMascot({ path }: { path: string }) {
  const profile = useCommerce((state) => state.snapshot.profile);
  const enabled = profile.motion && profile.mascot !== false;
  const root = useRef<HTMLDivElement>(null);
  const sprite = useRef<HTMLSpanElement>(null);
  const engine = useRef<ReturnType<typeof startMascot> | null>(null);

  useEffect(() => {
    if (!enabled || !root.current || !sprite.current) return;
    const companion = startMascot(root.current, sprite.current);
    engine.current = companion;
    return () => {
      companion.stop();
      engine.current = null;
    };
  }, [enabled]);

  useEffect(() => {
    if (path.split("/")[1] === "peliculas") engine.current?.react("popcorn");
  }, [path, enabled]);

  if (!enabled) return null;
  return (
    <div
      ref={root}
      className={styles.root}
      data-nexus-mascot
      data-paused={Boolean(profile.mascotPaused)}
      data-dialogue={profile.mascotDialogue !== false}
      data-checkout={path.split("/")[1] === "checkout"}
    >
      <button
        className={styles.button}
        type="button"
        aria-label="Saludar a Gengar"
        onClick={() => engine.current?.play()}
      >
        <span className={styles.sprite} ref={sprite} aria-hidden="true" />
        <span className={styles.effect} aria-hidden="true" />
        <span className={styles.dialogue} aria-hidden="true" />
      </button>
    </div>
  );
}
