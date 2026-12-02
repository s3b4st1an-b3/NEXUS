export const metals = [
  { dark: "#351372", color: "#9652ff", light: "#e1c6ff" },
  { dark: "#550e71", color: "#dd48ff", light: "#ffd1ff" },
  { dark: "#102974", color: "#397fff", light: "#b3ecff" },
  { dark: "#773911", color: "#ffb651", light: "#fff0b9" },
  { dark: "#483965", color: "#c1abef", light: "#fffaff" },
] as const;

export const tile = 72;
export const angles = 20;
export const shape = { ribbon: 0, foil: 1, star: 2 } as const;
const tau = 2 * Math.PI;
type Metal = (typeof metals)[number];

function drawRibbon(ctx: CanvasRenderingContext2D, metal: Metal, turn: number) {
  // Each strip follows both edges of the same helix. The reverse face catches less light.
  const slices = 26;
  const edge = (i: number) => {
    const t = i / slices;
    const angle = turn + t * tau * 1.42;
    const center = Math.sin(angle) * 8 + 4 * (t - 0.5);
    const half = Math.cos(angle) * (4.6 - 1.3 * t);
    return { left: center - half, right: center + half, y: (t - 0.5) * 64 };
  };
  let a = edge(0);
  for (let i = 1; i <= slices; i++) {
    const b = edge(i);
    const reflection = Math.cos(turn + ((i - 0.5) / slices) * tau * 1.42 - 0.5);
    ctx.fillStyle = reflection < -0.12 ? metal.dark : metal.color;
    ctx.beginPath();
    ctx.moveTo(a.left, a.y);
    ctx.lineTo(a.right, a.y);
    ctx.lineTo(b.right, b.y + 0.26);
    ctx.lineTo(b.left, b.y + 0.26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = metal.light;
    ctx.globalAlpha = 0.94 * Math.pow(Math.max(0, reflection), 7);
    ctx.fill();
    ctx.globalAlpha = 1;
    a = b;
  }
}

function drawFoil(ctx: CanvasRenderingContext2D, metal: Metal, turn: number) {
  const width = 16 * (0.12 + 0.88 * Math.abs(Math.cos(turn)));
  const stripe = 0.47 + 0.28 * Math.sin(turn);
  const sheen = ctx.createLinearGradient(-width, 10, width, -10);
  sheen.addColorStop(0, metal.dark);
  sheen.addColorStop(stripe - 0.16, metal.color);
  sheen.addColorStop(stripe, metal.light);
  sheen.addColorStop(stripe + 0.12, metal.color);
  sheen.addColorStop(1, metal.dark);
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.moveTo(-width, -8);
  ctx.lineTo(width, -14);
  ctx.lineTo(width * 0.92, 9);
  ctx.lineTo(-width * 0.85, 14);
  ctx.closePath();
  ctx.fill();
}

function drawStar(ctx: CanvasRenderingContext2D, metal: Metal, turn: number) {
  ctx.scale(0.35 + 0.65 * Math.abs(Math.cos(turn)), 1);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * tau - Math.PI / 2;
    const b = a + tau / 10;
    const inner = i % 2 === 1;
    const light = Math.cos(a + turn);
    ctx.fillStyle =
      light > 0.62 ? metal.light : light < -0.3 ? metal.dark : metal.color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(
      Math.cos(a) * (inner ? 10 : 24),
      Math.sin(a) * (inner ? 10 : 24),
    );
    ctx.lineTo(
      Math.cos(b) * (inner ? 24 : 10),
      Math.sin(b) * (inner ? 24 : 10),
    );
    ctx.closePath();
    ctx.fill();
  }
}

// Bake the shimmer once per visit. The live scene only samples camera-facing sprites.
export function makeMaterials() {
  const sheet = document.createElement("canvas");
  sheet.width = tile * angles;
  sheet.height = tile * metals.length * 3;
  const ctx = sheet.getContext("2d")!;
  const brushes = [drawRibbon, drawFoil, drawStar];
  for (const [row, draw] of brushes.entries()) {
    for (const [index, metal] of metals.entries()) {
      for (let frame = 0; frame < angles; frame++) {
        ctx.save();
        ctx.translate(
          tile * (frame + 0.5),
          tile * (row * metals.length + index + 0.5),
        );
        draw(ctx, metal, (tau * frame) / angles);
        ctx.restore();
      }
    }
  }
  const glow = document.createElement("canvas");
  glow.width = tile * metals.length;
  glow.height = tile;
  const light = glow.getContext("2d")!;
  metals.forEach((metal, index) => {
    const center = tile * (index + 0.5);
    const bloom = light.createRadialGradient(
      center,
      tile / 2,
      0,
      center,
      tile / 2,
      tile / 2,
    );
    bloom.addColorStop(0, "#ffffff");
    bloom.addColorStop(0.05, metal.light);
    bloom.addColorStop(0.16, metal.color + "c9");
    bloom.addColorStop(0.43, metal.color + "3b");
    bloom.addColorStop(1, metal.color + "00");
    light.fillStyle = bloom;
    light.fillRect(index * tile, 0, tile, tile);
  });
  return { sheet, glow };
}
