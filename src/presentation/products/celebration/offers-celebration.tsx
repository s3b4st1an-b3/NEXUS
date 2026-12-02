"use client";

import { useEffect } from "react";
import { useCommerce } from "@/presentation/store";
import styles from "../offers-heading.module.css";

export function OffersCelebration() {
  const ready = useCommerce((state) => state.ready);

  useEffect(() => {
    if (!ready) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const allowsMotion = () =>
      useCommerce.getState().snapshot.profile.motion && !preference.matches;
    let visit = 0;
    let stop: (() => void) | undefined;
    const cancel = () => {
      visit++;
      stop?.();
      stop = undefined;
    };
    const enter = () => {
      cancel();
      if (!allowsMotion()) return;
      const currentVisit = visit;
      void import("./show")
        .then(({ startCelebration }) => {
          if (visit === currentVisit && allowsMotion())
            stop = startCelebration(styles.celebration);
        })
        .catch(() => {
          /* The catalog stays usable if the visual chunk is unavailable. */
        });
    };
    const onPreference = () => {
      if (!allowsMotion()) cancel();
    };
    const onRestore = (event: PageTransitionEvent) => {
      if (event.persisted) enter();
    };
    const unsubscribe = useCommerce.subscribe(onPreference);
    preference.addEventListener("change", onPreference);
    window.addEventListener("pagehide", cancel);
    window.addEventListener("pageshow", onRestore);
    enter();
    return () => {
      cancel();
      unsubscribe();
      preference.removeEventListener("change", onPreference);
      window.removeEventListener("pagehide", cancel);
      window.removeEventListener("pageshow", onRestore);
    };
  }, [ready]);

  return null;
}
