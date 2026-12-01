"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useCommerce } from "@/presentation/store";
import styles from "./arcade.module.css";

const clip = "/videos/nexus-encore.mp4";
const motionQuery = "(prefers-reduced-motion: reduce)";

function subscribeToMotion(update: () => void) {
  const media = matchMedia(motionQuery);
  media.addEventListener("change", update);
  return () => media.removeEventListener("change", update);
}

export function ArcadeFinale() {
  const chapter = useRef<HTMLElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const profileMotion = useCommerce((state) => state.snapshot.profile.motion);
  const reducedMotion = useSyncExternalStore(
    subscribeToMotion,
    () => matchMedia(motionQuery).matches,
    () => false,
  );
  const [source, setSource] = useState<string>();
  const [failed, setFailed] = useState(false);
  const scrub = profileMotion && !reducedMotion && !failed;

  useEffect(() => {
    const section = chapter.current;
    if (!section) return;
    const request = new AbortController();
    let objectUrl: string | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        // A local blob remains seekable even when hosting does not serve byte ranges.
        void fetch(clip, { signal: request.signal })
          .then((response) => {
            if (!response.ok) throw new Error("Arcade clip unavailable");
            return response.blob();
          })
          .then((blob) => {
            if (request.signal.aborted) return;
            objectUrl = URL.createObjectURL(blob);
            setSource(objectUrl);
          })
          .catch(() => {
            if (!request.signal.aborted) setSource(clip);
          });
      },
      { rootMargin: "700px 0px" },
    );
    observer.observe(section);
    return () => {
      observer.disconnect();
      request.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, []);

  useEffect(() => {
    const section = chapter.current;
    const video = player.current;
    if (!scrub || !section || !video || !source) return;
    let cleanup: (() => void) | undefined;
    let disposed = false;
    void Promise.all([import("gsap"), import("gsap/ScrollTrigger")])
      .then(([{ gsap }, { ScrollTrigger }]) => {
        if (disposed) return;
        gsap.registerPlugin(ScrollTrigger);
        video.pause();
        let frame = 0;
        let progress = 0;
        const seek = () => {
          frame = 0;
          if (video.seeking || !Number.isFinite(video.duration)) return;
          const end = Math.max(0, video.duration - 0.04);
          const time = progress * end;
          if (Math.abs(video.currentTime - time) >= 0.018)
            video.currentTime = time;
        };
        const requestSeek = () => {
          if (!frame) frame = requestAnimationFrame(seek);
        };
        const trigger = ScrollTrigger.create({
          trigger: section,
          start: "top top",
          end: "bottom bottom",
          onUpdate: (self) => {
            progress = self.progress;
            section.style.setProperty("--arcade-progress", String(progress));
            requestSeek();
          },
        });
        progress = trigger.progress;
        section.style.setProperty("--arcade-progress", String(progress));
        video.addEventListener("loadedmetadata", requestSeek);
        video.addEventListener("seeked", requestSeek);
        requestSeek();
        cleanup = () => {
          trigger.kill();
          cancelAnimationFrame(frame);
          video.removeEventListener("loadedmetadata", requestSeek);
          video.removeEventListener("seeked", requestSeek);
          section.style.removeProperty("--arcade-progress");
        };
      })
      .catch(() => {
        if (!disposed) setFailed(true);
      });
    return () => {
      disposed = true;
      cleanup?.();
    };
  }, [scrub, source]);

  return (
    <section
      ref={chapter}
      className={styles.finale}
      data-scrub={scrub}
      aria-labelledby="arcade-finale-title"
    >
      <div className={styles.stage}>
        <div className={`wrap ${styles.finaleGrid}`}>
          <div>
            <p className="eyebrow signal">Sala arcade</p>
            <h2 id="arcade-finale-title">
              ÚLTIMA
              <br />
              PARTIDA.
            </h2>
            {scrub && (
              <p className={styles.scrollHint}>
                <ArrowDown size={17} aria-hidden="true" />
                Desplázate para recorrer la escena.
              </p>
            )}
            <a href="#main" className="arrow-link">
              Volver al inicio <ArrowUp size={16} aria-hidden="true" />
            </a>
          </div>
          <div>
            <div className={styles.screen}>
              <video
                ref={player}
                src={source}
                poster="/images/branding/nexus-encore.webp"
                controls={!scrub && !failed}
                aria-label="Recorrido animado por una sala de máquinas arcade"
                tabIndex={scrub ? -1 : undefined}
                onError={() => setFailed(true)}
                preload="auto"
                muted
                playsInline
              />
            </div>
            {scrub && <div className={styles.progress} aria-hidden="true" />}
            <a
              className={styles.clipCredit}
              href="https://co.pinterest.com/pin/254946028904621061/"
              target="_blank"
              rel="noreferrer"
            >
              Video de referencia · Pinterest
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
