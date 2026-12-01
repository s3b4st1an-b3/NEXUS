"use client";

import { useCommerce } from "@/presentation/store";
import styles from "./arcade.module.css";

export function PixelMascot() {
  const motion = useCommerce((state) => state.snapshot.profile.motion);
  if (!motion) return null;

  return (
    <div className={styles.mascot} data-nexus-mascot aria-hidden="true">
      <div className={styles.sprite}>
        <span className={styles.visor} />
        <span className={styles.feet} />
      </div>
    </div>
  );
}
