"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, Gamepad2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useCommerce } from "@/presentation/store";

const poster = "/images/branding/nexus-poster.webp";

export function Hero({ hasVideo }: { hasVideo: boolean }) {
  const scene = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const progress = useRef<HTMLDivElement>(null);
  const motion = useCommerce((state) => state.snapshot.profile.motion);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!hasVideo || !motion) return;
    const element = video.current;
    const section = scene.current;
    if (!element || !section) return;
    const media = matchMedia(
      "(min-width: 769px) and (prefers-reduced-motion: no-preference)",
    );
    let teardown: (() => void) | undefined;
    let revision = 0;
    const setup = async () => {
      const generation = ++revision;
      teardown?.();
      teardown = undefined;
      if (!media.matches) return;
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (generation !== revision) return;
      gsap.registerPlugin(ScrollTrigger);
      let frame = 0;
      let target = 0;
      const seek = () => {
        frame = 0;
        if (!Number.isFinite(element.duration) || element.seeking) return;
        const time = Math.min(
          element.duration * target,
          Math.max(0, element.duration - 0.035),
        );
        if (Math.abs(element.currentTime - time) > 0.023)
          element.currentTime = time;
      };
      const queue = () => {
        if (!frame) frame = requestAnimationFrame(seek);
      };
      const scrub = { time: 0 };
      const animation = gsap.to(scrub, {
        time: 1,
        ease: "none",
        onUpdate: () => {
          target = scrub.time;
          progress.current?.style.setProperty("--scrub", String(target));
          queue();
        },
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "+=75%",
          pin: true,
          scrub: 0.25,
          anticipatePin: 1,
        },
      });
      element.addEventListener("loadedmetadata", queue);
      element.addEventListener("seeked", queue);
      const showVideo = () => setPlaying(true);
      const playbackError = () => teardown?.();
      element.addEventListener("loadeddata", showVideo);
      element.addEventListener("error", playbackError);
      teardown = () => {
        teardown = undefined;
        animation.scrollTrigger?.kill();
        animation.kill();
        cancelAnimationFrame(frame);
        element.removeEventListener("loadedmetadata", queue);
        element.removeEventListener("seeked", queue);
        element.removeEventListener("loadeddata", showVideo);
        element.removeEventListener("error", playbackError);
        setPlaying(false);
        progress.current?.style.removeProperty("--scrub");
      };
      element.load();
      queue();
    };
    const initialize = () => void setup().catch(() => teardown?.());
    initialize();
    media.addEventListener("change", initialize);
    return () => {
      ++revision;
      teardown?.();
      media.removeEventListener("change", initialize);
    };
  }, [hasVideo, motion]);

  return (
    <section className="hero" ref={scene}>
      <div className="hero-media">
        <Image src={poster} alt="" fill sizes="100vw" preload />
        {hasVideo && (
          <video
            ref={video}
            src="/videos/nexus.mp4"
            className={playing ? "scrubbing" : ""}
            muted
            playsInline
            preload="none"
            poster={poster}
            aria-hidden="true"
          />
        )}
      </div>
      <div className="wrap hero-inner">
        <div className="hero-copy">
          <p className="eyebrow signal">
            El futuro del entretenimiento digital
          </p>
          <h1>
            <span className="hero-title-line">DESBLOQUEA</span>{" "}
            <span className="hero-title-line hero-title-accent">
              OTRO NIVEL.
            </span>
          </h1>
          <p className="hero-description">
            Descubre mundos increíbles, historias inolvidables y experiencias
            que van más allá de la pantalla. Todo comienza en NEXUS.
          </p>
          <div className="hero-actions">
            <Link className="button primary" href="/videojuegos/">
              <Gamepad2 size={19} aria-hidden="true" /> Explorar videojuegos{" "}
              <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
            <Link className="button secondary" href="/peliculas/">
              Descubrir películas
            </Link>
          </div>
        </div>
        <div className="hero-foot">
          <a href="#explorar">
            <ArrowDown size={16} aria-hidden="true" /> Explora el catálogo
          </a>
          {playing && (
            <div className="scrub-progress" ref={progress} aria-hidden="true" />
          )}
          <span className="caption">NEXUS / BEYOND GAMING</span>
        </div>
      </div>
    </section>
  );
}
