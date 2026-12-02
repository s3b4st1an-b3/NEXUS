import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const plastic = (color: number, roughness = 0.35, metalness = 0.12) =>
  new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness,
    clearcoat: 0.24,
  });
const neon = (color: number, intensity = 1.25) =>
  new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
  });

function parts(group: THREE.Group) {
  const add = (
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
  ) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };
  const box = (
    w: number,
    h: number,
    d: number,
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
    radius = 0.025,
  ) => add(new RoundedBoxGeometry(w, h, d, 2, radius), material, x, y, z);
  const disc = (
    radius: number,
    depth: number,
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
  ) => {
    const mesh = add(
      new THREE.CylinderGeometry(radius, radius, depth, 32),
      material,
      x,
      y,
      z,
    );
    mesh.rotation.x = Math.PI / 2;
    return mesh;
  };
  return { add, box, disc };
}

function surface(
  width: number,
  height: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
) {
  const image = document.createElement("canvas");
  image.width = width;
  image.height = height;
  const ctx = image.getContext("2d");
  if (ctx) paint(ctx);
  const texture = new THREE.CanvasTexture(image);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function controller() {
  const group = new THREE.Group();
  const { add, box, disc } = parts(group);
  const shell = plastic(0x332b41, 0.38, 0.16);
  const inner = plastic(0x1c1727, 0.39);
  const rubber = plastic(0x14121d, 0.67);
  const polished = plastic(0x756786, 0.28, 0.73);
  const led = neon(0x9f37ff);
  const grain = surface(128, 128, (ctx) => {
    const pixels = ctx.createImageData(128, 128);
    for (let y = 0; y < 128; y++)
      for (let x = 0; x < 128; x++) {
        const i = 4 * (y * 128 + x);
        const tooth =
          Math.cos(((x + y) * Math.PI) / 4) * Math.cos(((x - y) * Math.PI) / 4);
        pixels.data[i] = 125 + tooth * 29;
        pixels.data[i + 1] = 125 + Math.sin((y * Math.PI) / 4) * 21;
        pixels.data[i + 2] = 250;
        pixels.data[i + 3] = 255;
      }
    ctx.putImageData(pixels, 0, 0);
  });
  grain.colorSpace = THREE.NoColorSpace;
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.repeat.set(9, 10);
  rubber.normalMap = grain;
  rubber.normalScale.setScalar(0.48);
  const outline = new THREE.Shape();
  outline.moveTo(-0.83, 0.66);
  outline.bezierCurveTo(-1.33, 0.68, -1.48, 0.37, -1.56, 0.02);
  outline.bezierCurveTo(-1.77, -0.64, -1.82, -1.08, -1.58, -1.17);
  outline.bezierCurveTo(-1.28, -1.32, -1.02, -0.67, -0.86, -0.49);
  outline.bezierCurveTo(-0.61, -0.3, 0.61, -0.3, 0.86, -0.49);
  outline.bezierCurveTo(1.02, -0.67, 1.28, -1.32, 1.58, -1.17);
  outline.bezierCurveTo(1.82, -1.08, 1.77, -0.64, 1.56, 0.02);
  outline.bezierCurveTo(1.48, 0.37, 1.33, 0.68, 0.83, 0.66);
  outline.quadraticCurveTo(0, 0.55, -0.83, 0.66);
  const body = (depth: number, bevel: number) =>
    new THREE.ExtrudeGeometry(outline, {
      depth,
      bevelEnabled: true,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 5,
      curveSegments: 24,
    });
  add(body(0.23, 0.105), shell, 0, 0, -0.24);
  const seam = add(body(0.02, 0.052), led, 0, 0, -0.019);
  seam.scale.setScalar(0.987);
  // Mold the face as concentric sections of the perimeter, crowned through the
  // shoulders and relieved through the palm rests. A flat extrusion loses this silhouette.
  const perimeter = outline.getSpacedPoints(144).slice(0, -1);
  const verts: number[] = [],
    indices: number[] = [],
    tex: number[] = [];
  const rings = 18;
  for (let j = 0; j <= rings; j++) {
    const t = Math.max(0.001, j / rings);
    for (let i = 0; i < perimeter.length; i++) {
      const x = perimeter[i].x * t,
        y = 0.15 + (perimeter[i].y - 0.15) * t;
      const z =
        0.055 +
        0.078 * (1 - t * t) +
        0.022 * Math.cos(x * 2.2) * Math.cos(y * 2);
      verts.push(x, y, z);
      tex.push((x + 1.85) / 3.7, (y + 1.35) / 2.1);
      if (j) {
        const a = (j - 1) * perimeter.length + i,
          b = (j - 1) * perimeter.length + ((i + 1) % perimeter.length);
        indices.push(
          a,
          a + perimeter.length,
          b,
          b,
          a + perimeter.length,
          b + perimeter.length,
        );
      }
    }
  }
  const faceplate = new THREE.BufferGeometry();
  faceplate.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(verts, 3),
  );
  faceplate.setAttribute("uv", new THREE.Float32BufferAttribute(tex, 2));
  faceplate.setIndex(indices);
  faceplate.computeVertexNormals();
  inner.side = THREE.DoubleSide;
  add(faceplate, inner, 0, 0, 0);

  for (const side of [-1, 1]) {
    const wing = new THREE.Shape();
    wing.moveTo(side * 0.98, -0.43);
    wing.bezierCurveTo(side * 1.32, -0.2, side * 1.52, 0.23, side * 1.48, 0.37);
    wing.bezierCurveTo(
      side * 1.62,
      0.06,
      side * 1.83,
      -0.83,
      side * 1.67,
      -1.11,
    );
    wing.bezierCurveTo(
      side * 1.48,
      -1.38,
      side * 1.26,
      -1.01,
      side * 0.98,
      -0.43,
    );
    add(
      new THREE.ExtrudeGeometry(wing, {
        depth: 0.04,
        bevelSize: 0.026,
        bevelThickness: 0.025,
        bevelSegments: 4,
        curveSegments: 20,
      }),
      rubber,
      0,
      0,
      0.048,
    );
    // Cross-sections of the tapered palm swell follow the splay of each grip.
    const profile = [
      [0.01, -0.73],
      [0.16, -0.68],
      [0.26, -0.52],
      [0.3, -0.2],
      [0.31, 0.12],
      [0.28, 0.4],
      [0.18, 0.57],
      [0.01, 0.61],
    ];
    const grip = add(
      new THREE.LatheGeometry(
        profile.map(([r, h]) => new THREE.Vector2(r, h)),
        48,
      ),
      rubber,
      side * 1.36,
      -0.46,
      -0.26,
    );
    grip.scale.z = 0.8;
    grip.rotation.z = side * 0.32;
    const paddle = box(
      0.17,
      0.51,
      0.075,
      polished,
      side * 0.9,
      -0.12,
      -0.344,
      0.064,
    );
    paddle.rotation.z = side * 0.31;
    for (const yy of [-0.56, 0.38]) {
      disc(0.039, 0.018, polished, side * (yy < 0 ? 1.12 : 0.84), yy, -0.351);
      box(
        0.044,
        0.008,
        0.008,
        inner,
        side * (yy < 0 ? 1.12 : 0.84),
        yy,
        -0.364,
        0.003,
      ).rotation.z = 0.6;
    }
    box(0.68, 0.19, 0.22, rubber, side * 0.98, 0.69, -0.16, 0.072);
    box(0.44, 0.18, 0.36, shell, side * 1.05, 0.66, -0.34, 0.078);
    const x = side * 0.53;
    disc(0.248, 0.045, polished, x, -0.18, 0.135);
    disc(0.216, 0.06, rubber, x, -0.18, 0.17);
    disc(0.09, 0.12, inner, x, -0.18, 0.235);
    add(new THREE.TorusGeometry(0.162, 0.027, 12, 40), rubber, x, -0.18, 0.317);
    disc(0.151, 0.09, rubber, x, -0.18, 0.305);
    for (let i = 0; i < 18; i++) {
      const t = (i * Math.PI) / 9;
      disc(
        0.012,
        0.012,
        rubber,
        x + Math.cos(t) * 0.155,
        -0.18 + Math.sin(t) * 0.155,
        0.35,
      );
    }
  }

  disc(0.265, 0.055, shell, -1.02, 0.18, 0.137);
  box(0.41, 0.13, 0.08, rubber, -1.02, 0.18, 0.194, 0.028);
  box(0.13, 0.41, 0.08, rubber, -1.02, 0.18, 0.194, 0.028);
  const face = [
    [1.03, 0.37, 0xc796ff, "Y"],
    [1.2, 0.2, 0xe788d9, "B"],
    [1.03, 0.03, 0xd0a4ff, "A"],
    [0.86, 0.2, 0x8fb4ff, "X"],
  ] as const;
  for (const [x, y, color, glyph] of face) {
    disc(0.084, 0.056, polished, x, y, 0.142);
    disc(0.073, 0.055, plastic(color, 0.23), x, y, 0.18);
    const map = surface(64, 64, (ctx) => {
      ctx.fillStyle = "#1e1030";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "bold 41px monospace";
      ctx.fillText(glyph, 32, 33);
    });
    add(
      new THREE.PlaneGeometry(0.09, 0.09),
      new THREE.MeshBasicMaterial({ map, transparent: true }),
      x,
      y,
      0.21,
    );
  }
  box(0.78, 0.34, 0.058, shell, 0, 0.32, 0.15, 0.055);
  const badge = surface(256, 96, (ctx) => {
    ctx.fillStyle = "#e3c9ff";
    ctx.font = "bold 34px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("NEXUS", 128, 49);
  });
  add(
    new THREE.PlaneGeometry(0.5, 0.19),
    new THREE.MeshBasicMaterial({ map: badge, transparent: true }),
    0,
    0.32,
    0.184,
  );
  box(0.65, 0.014, 0.025, led, 0, 0.475, 0.182, 0.006);
  box(0.83, 0.47, 0.035, rubber, 0, 0.08, -0.35, 0.07);
  box(0.22, 0.018, 0.071, polished, 0, 0.689, -0.15, 0.008);
  box(0.16, 0.019, 0.042, inner, 0, 0.699, -0.15, 0.008);
  box(0.13, 0.072, 0.036, polished, 0, 0.16, 0.15, 0.012);
  for (let i = -2; i <= 2; i++) disc(0.012, 0.01, rubber, i * 0.05, 0.03, 0.14);
  return group;
}

export function arcade() {
  const group = new THREE.Group();
  const { add, box, disc } = parts(group);
  const graphite = plastic(0x23192f, 0.42);
  const panels = plastic(0x2b2235, 0.36, 0.36);
  const black = plastic(0x120f18, 0.51);
  const steel = plastic(0x6c6078, 0.28, 0.79);
  const violet = neon(0xa039ff);
  const profile = new THREE.Shape();
  const side = [
    [-0.59, -1.56],
    [0.59, -1.56],
    [0.59, -0.34],
    [0.78, -0.19],
    [0.75, 0.03],
    [0.42, 0.16],
    [0.26, 0.98],
    [0.54, 1.24],
    [0.5, 1.6],
    [-0.56, 1.6],
    [-0.67, 1.43],
    [-0.67, -1.44],
  ];
  side.forEach(([z, y], i) =>
    i ? profile.lineTo(z, y) : profile.moveTo(z, y),
  );
  profile.closePath();
  const extrude = (depth: number) =>
    new THREE.ExtrudeGeometry(profile, {
      depth,
      bevelEnabled: true,
      bevelSize: 0.045,
      bevelThickness: 0.038,
      bevelSegments: 3,
    });
  add(extrude(1.26), graphite, 0.63, 0, 0).rotation.y = -Math.PI / 2;
  const sideArt = surface(256, 640, (ctx) => {
    const gradient = ctx.createLinearGradient(0, 620, 235, 20);
    gradient.addColorStop(0, "#6b26a300");
    gradient.addColorStop(0.55, "#a557f7a0");
    gradient.addColorStop(1, "#9551ff11");
    ctx.strokeStyle = gradient;
    for (let i = 0; i < 6; i++) {
      ctx.lineWidth = i % 2 ? 5 : 12;
      ctx.beginPath();
      ctx.moveTo(i * 27, 603);
      ctx.lineTo(i * 27 + 111, 313);
      ctx.lineTo(i * 27 + 72, 313);
      ctx.lineTo(i * 27 + 158, 58);
      ctx.stroke();
    }
    ctx.font = "bold 82px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "#e6b7ffb5";
    ctx.fillText("N", 128, 300);
  });
  const decal = new THREE.MeshBasicMaterial({
    map: sideArt,
    transparent: true,
    depthWrite: false,
  });
  for (const x of [-0.64, 0.665]) {
    const panel = add(extrude(0.025), panels, x, 0, 0);
    panel.rotation.y = -Math.PI / 2;
    const points = side
      .slice(1, 10)
      .map(([z, y]) => new THREE.Vector3(x < 0 ? x - 0.06 : x + 0.032, y, z));
    const rail = new THREE.CurvePath<THREE.Vector3>();
    points
      .slice(1)
      .forEach((point, i) => rail.add(new THREE.LineCurve3(points[i], point)));
    add(new THREE.TubeGeometry(rail, 48, 0.012, 7, false), violet, 0, 0, 0);
    const face = add(
      new THREE.PlaneGeometry(0.63, 2.13),
      decal,
      x < 0 ? -0.708 : 0.708,
      -0.21,
      -0.23,
    );
    face.rotation.y = x < 0 ? -Math.PI / 2 : Math.PI / 2;
  }

  const marquee = surface(512, 128, (ctx) => {
    const grad = ctx.createLinearGradient(0, 0, 512, 128);
    grad.addColorStop(0, "#2b113f");
    grad.addColorStop(0.55, "#591b91");
    grad.addColorStop(1, "#1c143c");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 128);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#f7e3ff";
    ctx.shadowBlur = 19;
    ctx.shadowColor = "#cf63ff";
    ctx.font = "900 75px monospace";
    ctx.fillText("NEXUS", 256, 57);
    ctx.shadowBlur = 0;
    ctx.font = "bold 20px monospace";
    ctx.fillText("B E Y O N D   G A M I N G", 256, 106);
  });
  box(1.19, 0.33, 0.09, black, 0, 1.4, 0.573, 0.035);
  add(
    new THREE.PlaneGeometry(1.11, 0.245),
    new THREE.MeshBasicMaterial({ map: marquee }),
    0,
    1.41,
    0.626,
  );
  box(1.12, 0.009, 0.02, violet, 0, 1.263, 0.628, 0.003);

  const crt = surface(640, 480, (ctx) => {
    const glow = ctx.createRadialGradient(330, 225, 15, 330, 225, 410);
    glow.addColorStop(0, "#41217f");
    glow.addColorStop(1, "#080514");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 640, 480);
    ctx.textAlign = "center";
    ctx.fillStyle = "#e9b9ff";
    ctx.font = "bold 64px monospace";
    ["LIFE IS", "A GAME", "AND LOVE", "IS THE NAME"].forEach((line, i) =>
      ctx.fillText(line, 320, 130 + i * 78),
    );
    ctx.fillStyle = "#05040b45";
    for (let y = 0; y < 480; y += 5) ctx.fillRect(0, y, 640, 2);
  });
  const monitor = new THREE.Group();
  monitor.position.set(0, 0.69, 0.353);
  monitor.rotation.x = -0.2;
  group.add(monitor);
  const screen = parts(monitor);
  screen.box(1.16, 0.99, 0.095, black, 0, 0, 0, 0.085);
  screen.box(1.02, 0.81, 0.04, steel, 0, 0.004, 0.049, 0.054);
  screen.add(
    new THREE.PlaneGeometry(0.93, 0.7),
    new THREE.MeshBasicMaterial({ map: crt }),
    0,
    0.004,
    0.073,
  );
  screen.box(
    0.98,
    0.76,
    0.04,
    new THREE.MeshPhysicalMaterial({
      color: 0x9682bf,
      transparent: true,
      opacity: 0.17,
      roughness: 0.14,
      metalness: 0.55,
    }),
    0,
    0.004,
    0.074,
    0.048,
  );

  const deck = box(1.22, 0.09, 0.49, black, 0, 0.116, 0.55, 0.036);
  deck.rotation.x = 0.16;
  const stick = add(
    new THREE.CylinderGeometry(0.032, 0.04, 0.17, 14),
    steel,
    -0.34,
    0.226,
    0.56,
  );
  stick.rotation.z = -0.11;
  add(
    new THREE.SphereGeometry(0.084, 24, 18),
    plastic(0xa23bed, 0.22),
    -0.33,
    0.326,
    0.56,
  );
  for (let i = 0; i < 6; i++) {
    const x = 0.03 + (i % 3) * 0.16;
    const z = 0.5 + Math.floor(i / 3) * 0.14;
    add(
      new THREE.CylinderGeometry(0.058, 0.06, 0.047, 22),
      plastic(i < 3 ? 0x8745c9 : 0x5145ab, 0.24),
      x,
      0.197 - (z - 0.5) * 0.16,
      z,
    );
  }
  box(1.07, 0.012, 0.014, violet, 0, -0.163, 0.774, 0.005);
  for (const x of [-0.38, 0.38]) {
    disc(0.112, 0.027, steel, x, -0.045, 0.782);
    disc(0.103, 0.03, black, x, -0.045, 0.797);
    for (let j = -3; j <= 3; j++)
      box(
        Math.sqrt(0.009 - j * j * 0.00062) * 2,
        0.009,
        0.012,
        graphite,
        x,
        -0.045 + j * 0.022,
        0.815,
        0.003,
      );
  }
  const plate = surface(512, 128, (ctx) => {
    ctx.fillStyle = "#121019";
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = "#765e89";
    ctx.strokeRect(4, 4, 504, 120);
    ctx.fillStyle = "#dfcfee";
    ctx.font = "bold 41px monospace";
    ctx.fillText("NEXUS  /  01", 20, 58);
    ctx.font = "21px monospace";
    ctx.fillText("ARCADE SYSTEM    NX-001", 20, 98);
  });
  add(
    new THREE.PlaneGeometry(0.51, 0.128),
    new THREE.MeshStandardMaterial({
      map: plate,
      roughness: 0.42,
      metalness: 0.33,
    }),
    0,
    -1.19,
    0.641,
  );
  box(0.51, 0.53, 0.062, black, 0, -0.71, 0.607, 0.045);
  box(0.175, 0.23, 0.035, steel, -0.11, -0.7, 0.647, 0.013);
  box(0.025, 0.122, 0.011, black, -0.11, -0.68, 0.67, 0.004);
  box(0.096, 0.059, 0.012, neon(0x8d4aca, 0.44), 0.12, -0.72, 0.66, 0.006);
  for (const x of [-0.2, 0.2]) {
    for (const y of [-0.91, -0.52]) disc(0.017, 0.011, steel, x, y, 0.65);
  }
  box(1.34, 0.12, 1.3, black, 0, -1.56, 0, 0.035);
  box(1.14, 2.58, 0.035, black, 0, -0.04, -0.711, 0.035);
  for (let row = 0; row < 8; row++) {
    for (const x of [-0.29, 0.29])
      box(0.41, 0.019, 0.035, graphite, x, 0.76 + row * 0.052, -0.74, 0.007);
  }
  for (const x of [-0.49, 0.49])
    for (const y of [-1.23, -0.08, 1.17]) {
      disc(0.024, 0.022, steel, x, y, -0.738);
      box(0.031, 0.006, 0.006, black, x, y, -0.752, 0.002).rotation.z = 0.75;
    }
  box(0.31, 0.14, 0.034, steel, 0, -1.09, -0.745, 0.012);
  box(0.13, 0.079, 0.043, black, -0.054, -1.09, -0.766, 0.009);
  box(0.05, 0.065, 0.044, panels, 0.075, -1.09, -0.77, 0.008);
  for (const x of [-0.48, 0.48])
    for (const z of [-0.45, 0.46]) {
      add(
        new THREE.CylinderGeometry(0.085, 0.1, 0.075, 24),
        black,
        x,
        -1.65,
        z,
      );
    }
  return group;
}
