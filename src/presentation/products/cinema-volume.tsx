"use client";

import { useEffect, useRef } from "react";
import { useCommerce } from "@/presentation/store";

const fragment = `
  varying vec2 point;
  uniform vec2 size;
  uniform vec2 sources[3];
  uniform vec2 axes[3];
  uniform float phase;

  float haze(vec2 p, float z) {
    return 0.72 + 0.19 * sin(p.x * 0.025 + p.y * 0.033 + z * 0.10 + phase)
      + 0.09 * sin(p.x * 0.061 - p.y * 0.051 + z * 0.24 - phase * 1.3);
  }

  void main() {
    vec2 p = vec2(point.x, 1.0 - point.y) * size;
    vec3 light = vec3(0.0);
    for (int i = 0; i < 3; i++) {
      vec2 offset = p - sources[i];
      float depth = dot(offset, axes[i]);
      if (depth < 0.0) continue;
      float side = dot(offset, vec2(axes[i].y, -axes[i].x));
      float radius = 10.0 + depth * (i == 1 ? 0.27 : 0.32);
      float lateral = side / radius;
      if (abs(lateral) >= 1.0) continue;
      float halfChord = sqrt(max(0.0, 1.0 - lateral * lateral)) * radius;
      float optical = 0.0;
      for (int step = 0; step < 12; step++) {
        float z = (float(step) / 5.5 - 1.0) * halfChord;
        float edge = (side * side + z * z) / (radius * radius);
        float density = 1.0 - smoothstep(0.18, 1.0, edge);
        optical += density * haze(p, z) * exp(-abs(z) * 0.008);
      }
      float thickness = optical * halfChord / 12.0;
      float energy = (1.0 - exp(-thickness * 0.055)) *
        exp(-depth / (size.y * 0.54)) * smoothstep(0.0, 15.0, depth);
      vec3 tint = i == 1 ? vec3(0.11, 0.35, 1.0) : vec3(0.65, 0.14, 0.96);
      light += tint * energy * 1.1;
    }
    float alpha = max(light.r, max(light.g, light.b));
    gl_FragColor = vec4(light / max(alpha, 0.0001), clamp(alpha, 0.0, 1.0));
  }
`;

export function CinemaVolume({ className }: { className: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const motion = useCommerce((state) => state.snapshot.profile.motion);
  const motionRef = useRef(motion);
  useEffect(() => {
    motionRef.current = motion;
  }, [motion]);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;
    const surface = canvas;
    const frame = host;
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    void import("three")
      .then((three) => {
        if (cancelled) return;
        const context = surface.getContext("webgl2", {
          alpha: true,
          antialias: false,
          premultipliedAlpha: false,
          powerPreference: "low-power",
        });
        if (!context) return;
        const renderer = new three.WebGLRenderer({
          canvas: surface,
          context,
          alpha: true,
          premultipliedAlpha: false,
        });
        const scene = new three.Scene();
        const camera = new three.Camera();
        const size = new three.Vector2();
        const sources = Array.from({ length: 3 }, () => new three.Vector2());
        const axes = Array.from({ length: 3 }, () => new three.Vector2());
        const phase = { value: 0 };
        const material = new three.ShaderMaterial({
          uniforms: {
            size: { value: size },
            sources: { value: sources },
            axes: { value: axes },
            phase,
          },
          vertexShader:
            "varying vec2 point; void main(){ point = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
          fragmentShader: fragment,
        });
        const plane = new three.PlaneGeometry(2, 2);
        const quad = new three.Mesh(plane, material);
        quad.frustumCulled = false;
        scene.add(quad);
        const preference = matchMedia("(prefers-reduced-motion: reduce)");
        let timer = 0;
        let visible = false;
        let lost = false;
        const paint = () => {
          if (lost || !size.x || !size.y) return;
          renderer.render(scene, camera);
          surface.dataset.ready = "true";
        };
        const resize = new ResizeObserver(() => {
          const bounds = frame.getBoundingClientRect();
          if (!bounds.width || !bounds.height) return;
          size.set(bounds.width, bounds.height);
          const scale = Math.min(0.75, 640 / bounds.width);
          renderer.setSize(
            Math.round(bounds.width * scale),
            Math.round(bounds.height * scale),
            false,
          );
          frame
            .querySelectorAll<HTMLElement>("[data-light-source]")
            .forEach((marker, i) => {
              const spot = marker.getBoundingClientRect();
              sources[i].set(spot.left - bounds.left, spot.top - bounds.top);
              const lamp = marker.parentElement?.parentElement;
              const degrees = lamp
                ? parseFloat(getComputedStyle(lamp).getPropertyValue("--angle"))
                : 0;
              const angle = ((degrees || 0) * Math.PI) / 180;
              axes[i].set(-Math.sin(angle), Math.cos(angle));
            });
          paint();
        });
        const sync = () => {
          window.clearInterval(timer);
          if (visible && !document.hidden && !preference.matches && !lost) {
            timer = window.setInterval(() => {
              if (!motionRef.current) return;
              phase.value += 0.035;
              paint();
            }, 80);
          }
        };
        const viewport = new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting;
          sync();
        });
        const onLost = () => {
          lost = true;
          delete surface.dataset.ready;
          sync();
        };
        surface.addEventListener("webglcontextlost", onLost);
        document.addEventListener("visibilitychange", sync);
        preference.addEventListener("change", sync);
        resize.observe(frame);
        viewport.observe(frame);
        cleanup = () => {
          window.clearInterval(timer);
          surface.removeEventListener("webglcontextlost", onLost);
          document.removeEventListener("visibilitychange", sync);
          preference.removeEventListener("change", sync);
          resize.disconnect();
          viewport.disconnect();
          plane.dispose();
          material.dispose();
          renderer.dispose();
          delete surface.dataset.ready;
        };
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  return <canvas ref={ref} className={className} />;
}
