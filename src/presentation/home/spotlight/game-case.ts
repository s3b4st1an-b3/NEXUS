import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { Product } from "@/domain/catalog";

export function makeGameCase() {
  const group = new THREE.Group();
  const shell = new THREE.Mesh(
    new RoundedBoxGeometry(1.94, 2.86, 0.25, 3, 0.055),
    new THREE.MeshPhysicalMaterial({
      color: 0x1f182a,
      metalness: 0.28,
      roughness: 0.34,
      clearcoat: 0.55,
    }),
  );
  group.add(shell);
  const front = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    toneMapped: false,
  });
  const back = front.clone();
  const spine = front.clone();
  const panel = (
    width: number,
    height: number,
    material: THREE.Material,
    x: number,
    z: number,
    angle: number,
  ) => {
    const side = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      material,
    );
    side.position.set(x, 0, z);
    side.rotation.y = angle;
    group.add(side);
  };
  panel(1.84, 2.74, front, 0, 0.126, 0);
  panel(1.84, 2.74, back, 0, -0.126, Math.PI);
  panel(0.17, 2.73, spine, -0.971, 0, -Math.PI / 2);
  return { group, materials: [front, back, spine] as const };
}

function image(path: string) {
  const element = new Image();
  element.src = path;
  return element.decode().then(() => element);
}

function texture(source: HTMLImageElement | HTMLCanvasElement) {
  const map = new THREE.Texture(source);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

function label(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d")!;
  draw(context);
  return texture(canvas);
}

export async function loadCaseArt(product: Product, accent: string) {
  const [cover, screenshot] = await Promise.all([
    image(product.cover!),
    image(product.gallery[0].path).catch(() => null),
  ]);
  return [
    texture(cover),
    label(512, 768, (ctx) => {
      ctx.fillStyle = "#10101c";
      ctx.fillRect(0, 0, 512, 768);
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, 512, 8);
      ctx.font = "bold 22px system-ui";
      ctx.fillStyle = "#eeccff";
      ctx.fillText("NEXUS  /  COLECCIÓN DIGITAL", 30, 67);
      if (screenshot) {
        const scale = Math.max(452 / screenshot.width, 270 / screenshot.height);
        ctx.save();
        ctx.beginPath();
        ctx.rect(30, 115, 452, 270);
        ctx.clip();
        ctx.drawImage(
          screenshot,
          256 - (screenshot.width * scale) / 2,
          250 - (screenshot.height * scale) / 2,
          screenshot.width * scale,
          screenshot.height * scale,
        );
        ctx.restore();
      }
      ctx.fillStyle = "#fff";
      ctx.font = "bold 38px system-ui";
      ctx.fillText(product.title, 30, 462, 452);
      ctx.font = "23px system-ui";
      ctx.fillStyle = "#d5bfe7";
      ctx.fillText(product.genres.join(" / "), 30, 514, 452);
      ctx.fillText(product.platforms.slice(0, 2).join(" · "), 30, 556, 452);
      ctx.strokeStyle = accent;
      ctx.strokeRect(30, 623, 452, 3);
      ctx.fillText("Concepto de exhibición", 30, 693);
    }),
    label(64, 1024, (ctx) => {
      ctx.fillStyle = "#181122";
      ctx.fillRect(0, 0, 64, 1024);
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, 64, 34);
      ctx.fillRect(0, 990, 64, 34);
      ctx.translate(24, 168);
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = "#fff";
      ctx.font = "bold 34px system-ui";
      ctx.fillText(product.title, 0, 0, 690);
    }),
  ] as const;
}
