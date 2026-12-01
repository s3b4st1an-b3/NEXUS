"use client";

import Image from "next/image";
import { ArrowDown, ArrowUp } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useCommerce } from "@/presentation/store";
import styles from "./arcade.module.css";

const motionQuery = "(prefers-reduced-motion: reduce)";

function subscribeToMotion(update: () => void) {
  const media = matchMedia(motionQuery);
  media.addEventListener("change", update);
  return () => media.removeEventListener("change", update);
}

export function ScrollScene({ variant }: { variant: "intro" | "finale" }) {
  const intro = variant === "intro";
  const clip = intro
    ? "/videos/nexus-controller.mp4"
    : "/videos/nexus-encore.mp4";
  const poster = intro
    ? "/images/branding/nexus-controller.webp"
    : "/images/branding/nexus-encore.webp";
  const titleId = `arcade-${variant}-title`;
  const chapter = useRef<HTMLDivElement>(null);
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
  }, [clip]);

  useEffect(() => {
    const section = chapter.current;
    const video = player.current;
    if (!scrub || !section || !video || !source) return;
    video.pause();
    let frame = 0;
    let lastProgress = -1;
    const seek = () => {
      frame = 0;
      const { top, height } = section.getBoundingClientRect();
      const progress = Math.max(
        0,
        Math.min(1, -top / Math.max(1, height - window.innerHeight)),
      );
      if (progress !== lastProgress) {
        section.style.setProperty("--arcade-progress", String(progress));
        lastProgress = progress;
      }
      if (video.seeking || !Number.isFinite(video.duration)) return;
      const time = progress * Math.max(0, video.duration - 0.04);
      if (Math.abs(video.currentTime - time) >= 0.018) video.currentTime = time;
    };
    const requestSeek = () => {
      if (!frame) frame = requestAnimationFrame(seek);
    };
    window.addEventListener("scroll", requestSeek, { passive: true });
    window.addEventListener("resize", requestSeek);
    video.addEventListener("loadedmetadata", requestSeek);
    video.addEventListener("seeked", requestSeek);
    requestSeek();
    return () => {
      window.removeEventListener("scroll", requestSeek);
      window.removeEventListener("resize", requestSeek);
      video.removeEventListener("loadedmetadata", requestSeek);
      video.removeEventListener("seeked", requestSeek);
      cancelAnimationFrame(frame);
      section.style.removeProperty("--arcade-progress");
    };
  }, [scrub, source]);

  return (
    <section className={styles.finale} aria-labelledby={titleId}>
      <div
        ref={chapter}
        className={`${styles.chapter} ${intro ? styles.intro : ""}`}
        data-scrub={scrub}
      >
        <div className={styles.stage}>
          <video
            ref={player}
            className={styles.sceneVideo}
            src={source}
            poster={poster}
            controls={!scrub && !failed}
            aria-label={
              intro
                ? "Mando de videojuegos iluminado en violeta"
                : "Recorrido animado por una sala de máquinas arcade"
            }
            tabIndex={scrub ? -1 : undefined}
            onError={() => setFailed(true)}
            preload="auto"
            muted
            playsInline
          />
          {intro && (
            <div className={`wrap ${styles.introActions}`}>
              <p id={titleId} className="sr-only">
                Entrada a NEXUS
              </p>
              <a href="#inicio" className="button secondary">
                Entrar a NEXUS <ArrowDown size={16} aria-hidden="true" />
              </a>
            </div>
          )}
          {scrub && <div className={styles.progress} aria-hidden="true" />}
        </div>
      </div>
      {!intro && (
        <div className={`wrap ${styles.endCard}`}>
          <div>
            <p className="eyebrow signal">Sala arcade</p>
            <h2 id={titleId}>
              ÚLTIMA
              <br />
              PARTIDA.
            </h2>
            <a href="#main" className="arrow-link">
              Volver al inicio <ArrowUp size={16} aria-hidden="true" />
            </a>
          </div>
          <Image
            src="/images/branding/nexus-game-over.webp"
            alt="La pantalla de una máquina arcade dice Game Over"
            width={720}
            height={720}
            sizes="(max-width: 700px) 90vw, 640px"
          />
        </div>
      )}
    </section>
  );
}
