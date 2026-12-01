import { clamp, moveAxis } from "./movement";
import {
  mascotOutcomes,
  poses,
  reactions,
  type Pose,
  type Reaction,
} from "./reactions";

const directReactions = [
  "laugh",
  "wave",
  "jump",
  "angry",
  "attack",
  "teleport",
] as const;
const clickControls =
  "a, button, input, select, textarea, label, summary, [role='button'], [contenteditable], video";

export function startMascot(root: HTMLDivElement, sprite: HTMLSpanElement) {
  let x = 24,
    y = 72,
    vx = 0,
    vy = 0;
  let cursor: { x: number; y: number } | null = null;
  let lastInput = performance.now();
  let idleLook = false;
  let lastFrame = lastInput;
  let lastCheck = -Infinity;
  let frame = 0;
  let blocked = false;
  let facing = 1;
  let pose: Pose = "idle";
  let started = lastInput;
  let active: { pose: Reaction; remaining: number; priority: number } | null =
    null;
  let hoverTarget: Element | null = null;
  let pendingContext: Reaction | null = null;
  let previousIndex = -1;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  const react = (next: Reaction) => {
    const [remaining, priority] = reactions[next];
    if (active && active.priority > priority) return false;
    if (active?.pose !== next) active = { pose: next, remaining, priority };
    return true;
  };
  const reactToContext = (next: Reaction) => {
    pendingContext = react(next) ? null : next;
  };
  const play = () =>
    react(directReactions[Math.floor(Math.random() * directReactions.length)]);

  const wake = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    lastInput = performance.now();
    idleLook = false;
    cursor = { x: event.clientX, y: event.clientY };
    const target =
      (event.target as Element | null)?.closest("[data-mascot-react]") ?? null;
    if (target === hoverTarget) return;
    hoverTarget = target;
    pendingContext = null;
    const interaction = target?.getAttribute(
      "data-mascot-react",
    ) as Reaction | null;
    if (interaction && Object.hasOwn(reactions, interaction))
      reactToContext(interaction);
  };
  const onFocus = (event: FocusEvent) => {
    const target = event.target as Element | null;
    if (target?.closest('[data-mascot-react="thinking"]'))
      reactToContext("thinking");
  };
  const hit = (clientX: number, clientY: number) =>
    Math.hypot(clientX - x, clientY - y) < 31;
  const onClick = (event: MouseEvent) => {
    if (
      !blocked &&
      hit(event.clientX, event.clientY) &&
      !(event.target as Element)?.closest(clickControls)
    )
      play();
  };
  const onOutcome = (event: Event) =>
    react((event as CustomEvent<Reaction>).detail);
  const leave = () => {
    cursor = null;
    hoverTarget = null;
    pendingContext = null;
  };

  const footer = document.querySelector('[aria-label="Come Back Up"]');
  const observer = new MutationObserver(() => {
    if (footer?.getAttribute("data-visible") === "true") react("wave");
  });
  if (footer)
    observer.observe(footer, {
      attributes: true,
      attributeFilter: ["data-visible"],
    });

  const draw = (now: number) => {
    const seconds = Math.min((now - lastFrame) / 1000, 0.04);
    lastFrame = now;
    const paused = root.dataset.paused === "true";
    const checkout = root.dataset.checkout === "true";
    if (now - lastCheck > 100) {
      blocked = Boolean(document.querySelector("dialog[open]"));
      root.toggleAttribute("data-obstructed", blocked);
      lastCheck = now;
    }
    if (!blocked && !paused) {
      if (active) {
        active.remaining -= seconds * 1000;
        if (active.remaining <= 0) active = null;
      }
      if (pendingContext && react(pendingContext)) pendingContext = null;
      const maxX = Math.max(34, innerWidth - 34);
      const maxY = Math.max(64, innerHeight - 36);
      if (x < 34) x = 34;
      const sleeping = now - lastInput > 14500;
      const waiting = now - lastInput > 5300;
      if (waiting && !idleLook && !checkout && now - lastInput > 7700) {
        idleLook = true;
        react(Math.random() < 0.5 ? "surprised" : "thinking");
      }
      let targetX = checkout
        ? maxX
        : Math.min(
            maxX,
            waiting ? 58 : 58 + (Math.sin((now - lastInput) / 1500) + 1) * 25,
          );
      let targetY = checkout || waiting ? maxY : Math.min(maxY, 99);
      if (cursor && !waiting && !checkout) {
        const followX = cursor.x > innerWidth - 112 ? -1 : 1;
        const followY = cursor.y > innerHeight - 104 ? -1 : 1;
        targetX = clamp(cursor.x + 68 * followX, 34, maxX);
        targetY = clamp(cursor.y + 46 * followY, 66, maxY);
        if (hit(cursor.x, cursor.y)) {
          targetX = x;
          targetY = y;
        }
      }
      [x, vx] = moveAxis(x, vx, targetX, seconds);
      [y, vy] = moveAxis(y, vy, targetY, seconds);
      x = clamp(x, 34, maxX);
      y = clamp(y, Math.min(66, maxY), maxY);
      const speed = Math.hypot(vx, vy);
      const direction = Math.abs(vx) > 34 ? Math.sign(vx) : facing;
      if (direction !== facing) {
        facing = direction;
        if (!active && speed > 165) react("jump");
      }
      let next: Pose = speed > 265 ? "run" : speed > 30 ? "walk" : "idle";
      if (waiting && !checkout && speed < 30)
        next = sleeping
          ? "sleep"
          : now - lastInput < 6300
            ? "thinking"
            : "idle";
      if (checkout) next = "idle";
      if (active) next = active.pose;
      if (pose !== next || !root.dataset.pose) {
        pose = next;
        started = now;
        root.dataset.pose = pose;
      }
      const elapsed = now - started;
      const sequence = poses[pose];
      const index =
        sequence[
          Math.floor(elapsed / (pose === "run" ? 140 : 240)) % sequence.length
        ];
      if (index !== previousIndex) {
        sprite.style.backgroundPosition = `${(index % 3) * 50}% ${Math.floor(index / 3) * 50}%`;
        previousIndex = index;
      }
      const bounce =
        pose === "sleep" || checkout
          ? 0
          : Math.sin(elapsed / (speed > 30 ? 100 : 320)) * (speed > 30 ? 3 : 2);
      root.style.transform = `translate3d(${x}px,${y + bounce}px,0)`;
      sprite.style.scale =
        String(
          pose === "run" || pose === "walk" || pose === "attack" ? facing : 1,
        ) + " 1";
    } else if (paused) {
      root.dataset.pose = "idle";
      pose = "idle";
      sprite.style.backgroundPosition = "0% 0%";
      previousIndex = 0;
      root.style.transform = `translate3d(${innerWidth - 40}px,${innerHeight - 39}px,0)`;
    }
    frame = requestAnimationFrame(draw);
  };

  const visibility = () => {
    cancelAnimationFrame(frame);
    if (!document.hidden && !reduced.matches) {
      lastFrame = performance.now();
      frame = requestAnimationFrame(draw);
    }
  };
  window.addEventListener("pointermove", wake, { passive: true });
  document.documentElement.addEventListener("pointerleave", leave);
  document.addEventListener("focusin", onFocus);
  document.addEventListener("click", onClick);
  document.addEventListener("visibilitychange", visibility);
  reduced.addEventListener("change", visibility);
  mascotOutcomes.addEventListener("reaction", onOutcome);
  react("wave");
  visibility();

  return {
    play,
    react: reactToContext,
    stop() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("pointermove", wake);
      document.documentElement.removeEventListener("pointerleave", leave);
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("click", onClick);
      document.removeEventListener("visibilitychange", visibility);
      reduced.removeEventListener("change", visibility);
      mascotOutcomes.removeEventListener("reaction", onOutcome);
    },
  };
}
