import { angles, makeMaterials, metals, shape, tile } from "./materials";

const end = 9.2;
const tau = 2 * Math.PI;
const rand = (min: number, max: number) => min + Math.random() * (max - min);
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const travel = (t: number) => 1 - Math.exp(-1.8 * t);

// Burst time, viewport position, depth/size, main and accent metals.
const cues = [
  [0.58, 0.18, 0.25, 0.78, 1, 0],
  [1.08, 0.83, 0.22, 0.82, 3, 4],
  [1.55, 0.5, 0.43, 1.2, 0, 1],
  [2.02, 0.12, 0.75, 0.62, 3, 1],
  [2.35, 0.86, 0.64, 0.76, 2, 4],
  [2.88, 0.33, 0.71, 0.71, 1, 3],
  [3.28, 0.68, 0.29, 0.63, 2, 0],
  [3.68, 0.58, 0.59, 0.93, 0, 3],
] as const;

function makeBursts(compact: boolean) {
  return cues.map(([time, x, y, depth, color, accent]) => {
    const count = Math.round((compact ? 48 : 81) * depth);
    const twist = rand(0, tau);
    const rays = Array.from({ length: count }, (_, i) => {
      // Project a spherical shell. Near and far sparks have different reach and weight.
      const z = ((i + 0.5) / count) * 2 - 1;
      const angle = i * 2.399963 + twist + rand(-0.065, 0.065);
      const reach = (Math.sqrt(1 - z * z) * rand(0.75, 1.18)) / (1 - 0.19 * z);
      return {
        dx: Math.cos(angle) * reach,
        dy: Math.sin(angle) * reach,
        thickness: rand(0.7, 1.6) * (1 + 0.35 * z),
        life: rand(1.22, 2.03),
        curl: rand(-0.048, 0.048),
        color: i % 5 === 0 ? accent : color,
        grain: rand(0, 1),
      };
    });
    return { time, x, y, depth, color, rays };
  });
}

function makeRain(compact: boolean) {
  const count = compact ? 155 : 335;
  return Array.from({ length: count }, (_, i) => {
    const depth = rand(0, 1);
    const kind =
      i % 11 === 0
        ? shape.ribbon
        : i % 7 === 0
          ? shape.star
          : i % 3 === 0
            ? shape.foil
            : -1;
    const size =
      kind === shape.ribbon
        ? rand(48, 86)
        : kind < 0
          ? rand(1.4, 4)
          : rand(16, 37);
    const palette = [0, 3, 1, 0, 2, 3, 4];
    return {
      kind,
      color: palette[i % palette.length],
      depth,
      birth: rand(3.42, 7.0),
      x: rand(-0.045, 1.045),
      speed: rand(0.145, 0.23) + depth * 0.055,
      wind: rand(0.6, 1.35),
      phase: rand(0, tau),
      spin: rand(0.45, 1.25),
      tilt: rand(-0.68, 0.68),
      size: size * (0.48 + depth * 0.8) * (compact ? 0.81 : 1),
    };
  }).sort((a, b) => a.depth - b.depth);
}

export function startCelebration(className: string) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { alpha: true });
  if (!context) return;
  const ctx = context;
  canvas.className = className;
  canvas.setAttribute("aria-hidden", "true");
  const compact = window.innerWidth < 740;
  const bursts = makeBursts(compact);
  const rain = makeRain(compact);
  const { sheet, glow } = makeMaterials();
  document.body.append(canvas);
  let width = 0,
    height = 0,
    scale = 1;
  let frame = 0,
    stopped = false;
  let start: number | undefined;
  let last = -Infinity;

  const resize = () => {
    const box = canvas.getBoundingClientRect();
    width = box.width;
    height = box.height;
    if (!width || !height) return;
    const dpr = Math.min(
      window.devicePixelRatio || 1,
      1.5,
      Math.sqrt(2000000 / (width * height)),
    );
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.lineCap = "round";
    scale = Math.min(width * 0.51, height * 0.31, 355);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  const shine = (x: number, y: number, size: number, color: number) =>
    ctx.drawImage(
      glow,
      color * tile,
      0,
      tile,
      tile,
      x - size / 2,
      y - size / 2,
      size,
      size,
    );

  function drawFireworks(time: number) {
    ctx.globalCompositeOperation = "lighter";
    for (const burst of bursts) {
      const age = time - burst.time;
      if (age < -0.65 || age > 2.08) continue;
      const cx = width * burst.x,
        cy = height * burst.y;
      const radius = scale * burst.depth;
      if (age < 0) {
        const p = clamp(1 + age / 0.65);
        const lift = Math.min(height * 0.53, radius * 1.85);
        const slant = (burst.x - 0.5) * radius * 0.7;
        for (let j = 0; j < 16; j++) {
          const k = Math.max(0, p - j * 0.017),
            remaining = 1 - k;
          const x = cx - slant * remaining,
            y = cy + lift * remaining ** 1.5;
          ctx.globalAlpha = (1 - j / 16) * Math.min(1, p * 6);
          shine(x, y, j === 0 ? 22 : 5 - j * 0.16, burst.color);
        }
        continue;
      }
      const flare = Math.exp(-age * 3.8);
      ctx.globalAlpha = 0.56 * flare;
      shine(cx, cy, radius * (1.02 + age * 0.25), burst.color);
      ctx.globalAlpha = Math.min(1, 2.8 * flare);
      shine(cx, cy, (18 + radius * 0.25) * (0.44 + flare), burst.color);

      const head = travel(age),
        fall = 0.13 * age * age;
      for (const ray of burst.rays) {
        if (age >= ray.life) continue;
        const tailAge = Math.max(0, age - 0.31 - ray.grain * 0.19);
        const tail = travel(tailAge),
          middleAge = (age + tailAge) * 0.5;
        const middle = travel(middleAge);
        const x = cx + radius * (ray.dx * head + ray.curl * age * age);
        const y = cy + radius * (ray.dy * head + fall);
        const tx = cx + radius * (ray.dx * tail + ray.curl * tailAge * tailAge);
        const ty = cy + radius * (ray.dy * tail + 0.13 * tailAge * tailAge);
        const mx =
          cx + radius * (ray.dx * middle + ray.curl * middleAge * middleAge);
        const my =
          cy + radius * (ray.dy * middle + 0.13 * middleAge * middleAge);
        const intensity = clamp((ray.life - age) * 1.45) * (0.94 - 0.29 * head);
        const metal = metals[ray.color];
        ctx.globalAlpha = intensity * 0.28;
        ctx.strokeStyle = metal.color;
        ctx.lineWidth = ray.thickness * 3;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.quadraticCurveTo(mx, my, x, y);
        ctx.stroke();
        ctx.globalAlpha = intensity;
        ctx.lineWidth = ray.thickness;
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.globalAlpha = intensity * 0.95;
        ctx.fillStyle = metal.light;
        ctx.fillRect(
          x - 0.8,
          y - 0.8,
          ray.thickness + 0.6,
          ray.thickness + 0.6,
        );
        if (ray.grain > 0.4) shine(x, y, 6 + ray.thickness * 4, ray.color);
        // Separate cooling grains linger beyond the bright, curved streak.
        for (let j = 1; j <= 5; j++) {
          const t = age - (j + ray.grain) * 0.087;
          if (t <= 0) break;
          const distance = travel(t);
          const gx =
            cx +
            radius * (ray.dx * distance + ray.curl * t * t) +
            Math.sin(j * 8 + ray.grain * 20) * j * 0.55;
          const gy =
            cy + radius * (ray.dy * distance + 0.13 * t * t) + j * j * 0.24;
          ctx.globalAlpha = intensity * (0.77 - j * 0.1);
          ctx.fillRect(gx, gy, 1.2, 1.65);
        }
      }
    }
  }

  function drawRain(time: number) {
    if (time < 3.42) return;
    ctx.globalCompositeOperation = "source-over";
    for (const bit of rain) {
      const age = time - bit.birth;
      if (age < 0) continue;
      const y = -bit.size + height * (age * bit.speed + 0.019 * age * age);
      if (y > height + bit.size) continue;
      const turn = bit.phase + age * bit.spin * 3;
      const sway = Math.sin(age * bit.wind + bit.phase);
      const x =
        bit.x * width +
        (sway - Math.sin(bit.phase)) * (16 + bit.depth * 25) +
        age * 8;
      if (bit.kind < 0) {
        const glint = Math.pow(0.5 + 0.5 * Math.cos(turn), 3);
        ctx.globalAlpha = 0.34 + 0.59 * glint;
        ctx.fillStyle =
          glint > 0.7 ? metals[bit.color].light : metals[bit.color].color;
        ctx.fillRect(x, y, bit.size * (0.45 + 0.55 * glint), bit.size);
        if (glint > 0.65) shine(x, y, bit.size * 4.2, bit.color);
      } else {
        const frameIndex = Math.floor(((turn / tau) % 1) * angles);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(
          bit.tilt + sway * 0.69 + (bit.kind === shape.star ? age * 0.5 : 0),
        );
        ctx.globalAlpha = 0.67 + bit.depth * 0.32;
        ctx.drawImage(
          sheet,
          frameIndex * tile,
          (bit.kind * metals.length + bit.color) * tile,
          tile,
          tile,
          -bit.size / 2,
          -bit.size / 2,
          bit.size,
          bit.size,
        );
        ctx.restore();
      }
    }
  }

  function stop() {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    document.removeEventListener("visibilitychange", visibility);
    canvas.remove();
    canvas.width = sheet.width = glow.width = 0;
  }
  function draw(now: number) {
    if (stopped) return;
    start ??= now;
    const t = (now - start) / 1000;
    if (t >= end) {
      stop();
      return;
    }
    if (now - last >= 1000 / 60 - 1) {
      last = now;
      ctx.clearRect(0, 0, width, height);
      drawFireworks(t);
      drawRain(t);
      if (t > end - 1.4) canvas.style.opacity = String(clamp((end - t) / 1.4));
    }
    frame = requestAnimationFrame(draw);
  }
  function visibility() {
    cancelAnimationFrame(frame);
    if (!document.hidden && !stopped) frame = requestAnimationFrame(draw);
  }
  document.addEventListener("visibilitychange", visibility);
  visibility();
  return stop;
}
