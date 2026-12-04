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

const scenes = {
  intro: {
    clip: "/videos/nexus-controller.mp4",
    poster: "/images/branding/nexus-controller.webp",
    label: "Mando de videojuegos iluminado en violeta",
  },
  finale: {
    clip: "/videos/nexus-encore.mp4",
    poster: "/images/branding/nexus-encore.webp",
    label: "Recorrido animado por una sala de máquinas arcade",
  },
  cinema: {
    clip: "/videos/spiderman-11s.mp4",
    poster: "/images/branding/spiderman-scroll.webp",
    label: "Escena de Spider-Man",
  },
};

export function ScrollScene({ variant }: { variant: keyof typeof scenes }) {
  const intro = variant === "intro";
  const cinema = variant === "cinema";
  const { clip, poster, label } = scenes[variant];
  const titleId = `arcade-${variant}-title`;
  const chapter = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const ambience = useRef<HTMLCanvasElement>(null);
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
    const pinned = stage.current;
    const video = player.current;
    if (!scrub || !section || !pinned || !video || !source) return;
    video.pause();
    let frame = 0;
    let lastProgress = -1;
    let stickyTop = 0;
    let travel = 1;
    let visible = false;
    let targetFrame = -1;
    const portrait = matchMedia("(orientation: portrait)");
    const paintAmbience = () => {
      const canvas = ambience.current;
      if (!canvas || !portrait.matches || video.readyState < 2) return;
      canvas
        .getContext("2d")
        ?.drawImage(video, 0, 0, canvas.width, canvas.height);
    };
    const seek = () => {
      if (lastProgress < 0 || video.seeking || !Number.isFinite(video.duration))
        return;
      const fps = cinema ? 60 : 30;
      const duration = cinema ? Math.min(11, video.duration) : video.duration;
      const target = Math.min(
        Math.round(lastProgress * duration * fps),
        Math.ceil(duration * fps) - 1,
      );
      if (target === targetFrame) return;
      targetFrame = target;
      const time = target / fps;
      if (Math.abs(video.currentTime - time) >= 0.5 / fps)
        video.currentTime = time;
    };
    const update = () => {
      frame = 0;
      const { top } = section.getBoundingClientRect();
      const progress = Math.max(0, Math.min(1, (stickyTop - top) / travel));
      if (progress !== lastProgress) {
        section.style.setProperty("--arcade-progress", String(progress));
        lastProgress = progress;
      }
      seek();
    };
    const requestSeek = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onScroll = () => {
      if (visible) requestSeek();
    };
    const onSeeked = () => {
      paintAmbience();
      // If the scroll moved while the decoder was busy, seek to the latest
      // position immediately rather than adding another frame of delay.
      seek();
    };
    const updateGeometry = () => {
      stickyTop = parseFloat(getComputedStyle(pinned).top) || 0;
      travel = Math.max(1, section.offsetHeight - pinned.offsetHeight);
      paintAmbience();
      requestSeek();
    };
    const sizes = new ResizeObserver(updateGeometry);
    sizes.observe(pinned);
    sizes.observe(section);
    const viewport = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      requestSeek();
    });
    viewport.observe(section);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", updateGeometry);
    video.addEventListener("loadedmetadata", requestSeek);
    video.addEventListener("loadeddata", paintAmbience);
    video.addEventListener("seeked", onSeeked);
    updateGeometry();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", updateGeometry);
      sizes.disconnect();
      viewport.disconnect();
      video.removeEventListener("loadedmetadata", requestSeek);
      video.removeEventListener("loadeddata", paintAmbience);
      video.removeEventListener("seeked", onSeeked);
      cancelAnimationFrame(frame);
      section.style.removeProperty("--arcade-progress");
    };
  }, [cinema, scrub, source]);

  return (
    <section
      className={styles.finale}
      aria-labelledby={cinema ? undefined : titleId}
      aria-label={cinema ? label : undefined}
    >
      <div
        ref={chapter}
        className={`${styles.chapter} ${styles[variant]}`}
        data-scrub={scrub}
      >
        <div ref={stage} className={styles.stage}>
          {cinema && scrub && (
            <canvas
              ref={ambience}
              className={styles.ambience}
              width={48}
              height={27}
              aria-hidden="true"
            />
          )}
          <video
            ref={player}
            className={styles.sceneVideo}
            src={source}
            poster={poster}
            controls={!scrub && !failed}
            aria-label={label}
            tabIndex={scrub ? -1 : undefined}
            onError={() => setFailed(true)}
            preload="auto"
            muted
            playsInline
          />
          {cinema && scrub && (
            <div className={styles.cinemaTools}>
              <span>
                <ArrowDown size={15} aria-hidden="true" /> Desplázate por la
                escena
              </span>
              <a href="#catalogo-peliculas">Saltar al catálogo</a>
            </div>
          )}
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
      {variant === "finale" && (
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
