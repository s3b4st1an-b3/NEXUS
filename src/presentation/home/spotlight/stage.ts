import * as THREE from "three";
import type { Product } from "@/domain/catalog";
import { loadCaseArt, makeGameCase } from "./game-case";

function makePedestal() {
  const group = new THREE.Group();
  const graphite = new THREE.MeshStandardMaterial({
    color: 0x252438,
    metalness: 0.82,
    roughness: 0.25,
  });
  const ceramic = new THREE.MeshStandardMaterial({
    color: 0x100d18,
    metalness: 0.3,
    roughness: 0.41,
  });
  const led = new THREE.MeshStandardMaterial({
    color: 0xb332ff,
    emissive: 0xa822ff,
    emissiveIntensity: 2.2,
  });
  const layer = (
    top: number,
    bottom: number,
    height: number,
    y: number,
    material: THREE.Material,
    segments = 8,
  ) => {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(top, bottom, height, segments),
      material,
    );
    mesh.position.y = y;
    mesh.rotation.y = Math.PI / 8;
    group.add(mesh);
  };
  layer(1.68, 1.84, 0.22, -0.68, graphite);
  layer(1.76, 1.76, 0.033, -0.58, led);
  layer(1.73, 1.63, 0.12, -0.5, ceramic);
  layer(1.49, 1.69, 0.12, -0.4, graphite);
  layer(1.27, 1.29, 0.06, -0.33, ceramic, 48);
  const ring = (radius: number, size: number, y: number) => {
    const mesh = new THREE.Mesh(
      new THREE.TorusGeometry(radius, size, 8, 72),
      led,
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
    group.add(mesh);
  };
  ring(1.28, 0.017, -0.295);
  ring(0.93, 0.009, -0.296);
  const segment = new THREE.BoxGeometry(0.13, 0.018, 0.05);
  for (let i = 0; i < 16; i++) {
    const point = (Math.PI * i) / 8;
    const tick = new THREE.Mesh(segment, led);
    tick.position.set(Math.cos(point) * 1.08, -0.292, Math.sin(point) * 1.08);
    tick.rotation.y = -point;
    group.add(tick);
  }
  return { group, led };
}

export function createStage(host: HTMLDivElement, onLost: () => void) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  if (!context) throw new Error("WebGL2 unavailable");
  const renderer = new THREE.WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.55));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  canvas.setAttribute("aria-hidden", "true");
  host.append(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 28);
  camera.position.set(0.05, 2.25, 7.7);
  camera.lookAt(0, 1.04, 0);
  scene.add(new THREE.HemisphereLight(0xf2e9ff, 0x513075, 2.1));
  const key = new THREE.DirectionalLight(0xf5f2ff, 3);
  key.position.set(-3, 4.5, 4);
  scene.add(key);
  const rim = new THREE.PointLight(0xb026ff, 30, 9);
  rim.position.set(2, 1.9, -2);
  scene.add(rim);
  const underlight = new THREE.PointLight(0xa936ef, 13, 4);
  underlight.position.set(0, -0.14, 0.6);
  scene.add(underlight);

  const pedestal = makePedestal();
  const model = makeGameCase();
  scene.add(pedestal.group, model.group);
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = shadowCanvas.height = 128;
  const shadowContext = shadowCanvas.getContext("2d")!;
  const shade = shadowContext.createRadialGradient(64, 64, 0, 64, 64, 63);
  shade.addColorStop(0, "rgba(0,0,0,.72)");
  shade.addColorStop(1, "rgba(0,0,0,0)");
  shadowContext.fillStyle = shade;
  shadowContext.fillRect(0, 0, 128, 128);
  const shadowMap = new THREE.CanvasTexture(shadowCanvas);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.95, 1.22),
    new THREE.MeshBasicMaterial({
      map: shadowMap,
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -0.286;
  scene.add(shadow);
  model.group.visible = false;
  model.group.rotation.set(-0.06, -0.23, -0.085);
  model.group.position.y = 1.48;
  let yaw = -0.23;
  let manual = 0;
  let seconds = 0;
  let lastTime = 0;
  let motion = false;
  let visible = true;
  let disposed = false;
  let contextAvailable = true;
  let revision = 0;
  let current: Awaited<ReturnType<typeof loadCaseArt>> | undefined;
  let pending: typeof current;
  let transition = 0;

  const replace = () => {
    if (!pending) return;
    current?.forEach((map) => map.dispose());
    current = pending;
    pending = undefined;
    model.materials.forEach((material, index) => {
      material.map = current![index];
      material.needsUpdate = true;
    });
    model.group.visible = true;
  };
  const render = (timestamp: number) => {
    const delta = lastTime
      ? Math.min((timestamp - lastTime) / 1000, 0.15)
      : 1 / 60;
    lastTime = timestamp;
    if (motion) {
      seconds += delta;
      yaw = (yaw + delta * ((2 * Math.PI) / 15)) % (2 * Math.PI);
    }
    if (transition > 0) {
      transition = Math.max(0, transition - delta);
      if (transition <= 0.57) replace();
    }
    const pulse = transition ? Math.sin((Math.PI * transition) / 0.96) : 0;
    pedestal.led.emissiveIntensity = 2.2 + pulse * 2.6;
    model.group.scale.setScalar(1 - pulse * 0.34);
    model.group.position.y =
      1.48 + Math.sin(seconds * 1.55) * 0.115 - pulse * 0.29;
    model.group.rotation.y = yaw + manual + pulse * 0.75;
    renderer.render(scene, camera);
    if (!motion && !transition) {
      renderer.setAnimationLoop(null);
      lastTime = 0;
    }
  };
  const refresh = () => {
    if (disposed || !contextAvailable) return;
    if (visible && (motion || transition)) renderer.setAnimationLoop(render);
    else {
      renderer.setAnimationLoop(null);
      lastTime = 0;
      if (!visible) return;
      render(performance.now());
    }
  };
  const resize = new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.position.z = camera.aspect < 0.8 ? 8.6 : 7.7;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    refresh();
  });
  resize.observe(host);
  const contextLost = (event: Event) => {
    event.preventDefault();
    contextAvailable = false;
    renderer.setAnimationLoop(null);
    onLost();
  };
  canvas.addEventListener("webglcontextlost", contextLost);

  return {
    async show(product: Product, accent: string, cinematic: boolean) {
      const version = ++revision;
      const art = await loadCaseArt(product, accent);
      if (disposed || !contextAvailable || revision !== version) {
        art.forEach((map) => map.dispose());
        return false;
      }
      pending?.forEach((map) => map.dispose());
      pending = art;
      transition = cinematic ? 0.96 : 0;
      if (!current || !transition) replace();
      refresh();
      return true;
    },
    setPlayback(spinning: boolean, inView: boolean) {
      motion = spinning;
      visible = inView;
      refresh();
    },
    rotate(radians: number) {
      manual = (manual + radians) % (2 * Math.PI);
      refresh();
    },
    dispose() {
      disposed = true;
      canvas.removeEventListener("webglcontextlost", contextLost);
      renderer.setAnimationLoop(null);
      resize.disconnect();
      current?.forEach((map) => map.dispose());
      pending?.forEach((map) => map.dispose());
      shadowMap.dispose();
      const resources = new Set<THREE.BufferGeometry | THREE.Material>();
      scene.traverse((node) => {
        if (!(node instanceof THREE.Mesh)) return;
        resources.add(node.geometry);
        for (const material of [node.material].flat()) resources.add(material);
      });
      resources.forEach((resource) => resource.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
