import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { TrackballControls } from "three/addons/controls/TrackballControls.js";
import { useCommerce } from "@/presentation/store";

export function hardwareStage(
  host: HTMLDivElement,
  kind: "controller" | "arcade",
) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  if (!context) return;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: true,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.33;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setClearColor(0x000000, 0);
  canvas.setAttribute("aria-hidden", "true");
  const scene = new THREE.Scene();
  const isArcade = kind === "arcade";
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 30);
  camera.position.set(0, isArcade ? 0.62 : 0.36, isArcade ? 6.6 : 5.7);
  camera.lookAt(0, isArcade ? 0.02 : -0.22, 0);
  const room = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(room, 0.045);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.58;
  room.dispose();
  pmrem.dispose();

  const model = new THREE.Group();
  model.rotation.set(
    isArcade ? 0 : 0.29,
    isArcade ? -0.39 : -0.32,
    isArcade ? 0 : -0.08,
  );
  scene.add(model);
  const illumination = (
    color: number,
    power: number,
    position: [number, number, number],
  ) => {
    const key = new THREE.DirectionalLight(color, power);
    key.position.set(...position);
    if (power === 3) {
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.normalBias = 0.018;
    }
    scene.add(key);
  };
  illumination(0xeae4ff, 3.0, [-3.5, 4.5, 5]);
  illumination(0xb347ff, 2.8, [4, 2, -2]);
  illumination(0x757cff, 1.35, [-4, -0.6, 1.5]);
  illumination(0xf0b6ff, 0.65, [0, 4, -4]);

  const shadow = document.createElement("canvas");
  shadow.width = shadow.height = 128;
  const painter = shadow.getContext("2d");
  if (painter) {
    const fade = painter.createRadialGradient(64, 64, 3, 64, 64, 62);
    fade.addColorStop(0, "#000000f0");
    fade.addColorStop(0.56, "#080411b5");
    fade.addColorStop(1, "#00000000");
    painter.fillStyle = fade;
    painter.fillRect(0, 0, 128, 128);
  }
  const shadowMap = new THREE.CanvasTexture(shadow);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(isArcade ? 3.4 : 4.5, isArcade ? 2.8 : 2.2),
    new THREE.MeshBasicMaterial({
      map: shadowMap,
      transparent: true,
      depthWrite: false,
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = isArcade ? -1.66 : -1.43;
  ground.receiveShadow = true;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene.add(ground);

  host.append(canvas);
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  let visible = false;
  let lost = false;
  let frame = 0;
  let disposed = false;
  let loaded = false;
  let inspecting = false;
  const controls = new TrackballControls(camera, canvas);
  controls.target.set(0, isArcade ? 0 : -0.2, 0);
  controls.noPan = true;
  controls.staticMoving = true;
  controls.rotateSpeed = 2.2;
  controls.minDistance = isArcade ? 4.1 : 3.8;
  controls.maxDistance = 9;
  const paint = () => {
    if (lost || disposed || !loaded) return;
    renderer.render(scene, camera);
    host.dataset.ready = "true";
  };
  const step = (now: number) => {
    frame = 0;
    if (!visible || lost || document.hidden || disposed) return;
    controls.update();
    if (
      !isArcade &&
      loaded &&
      !inspecting &&
      useCommerce.getState().snapshot.profile.motion &&
      !preference.matches
    ) {
      model.position.y = Math.sin(now / 1700) * 0.042;
      paint();
      schedule();
    }
  };
  const schedule = () => {
    if (!frame && visible && !lost && !document.hidden && !disposed)
      frame = requestAnimationFrame(step);
  };
  const sync = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    schedule();
  };
  const inspect = () => {
    inspecting = true;
    schedule();
  };
  controls.addEventListener("start", inspect);
  controls.addEventListener("change", paint);
  const request = new AbortController();
  void fetch("/models/" + kind + ".glb", { signal: request.signal })
    .then((response) => {
      if (!response.ok) throw Error("Model unavailable");
      return response.arrayBuffer();
    })
    .then((buffer) => new GLTFLoader().parseAsync(buffer, ""))
    .then(({ scene: asset }) => {
      if (disposed) {
        release(asset);
        return;
      }
      asset.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      model.add(asset);
      loaded = true;
      paint();
      schedule();
    })
    .catch(() => {});
  const keyboard = (event: KeyboardEvent) => {
    const axis: Record<string, [number, number, number]> = {
      ArrowLeft: [0, 1, 0],
      ArrowRight: [0, -1, 0],
      ArrowUp: [1, 0, 0],
      ArrowDown: [-1, 0, 0],
    };
    const direction = axis[event.key];
    if (!direction) return;
    event.preventDefault();
    inspect();
    model.rotateOnWorldAxis(new THREE.Vector3(...direction), Math.PI / 12);
    paint();
  };
  host.addEventListener("keydown", keyboard);
  const resize = new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = host;
    if (!width || !height || lost) return;
    camera.aspect = width / height;
    camera.zoom = isArcade
      ? Math.min(1, camera.aspect / 0.69)
      : Math.min(1, camera.aspect / 1.23);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    controls.handleResize();
    paint();
  });
  const viewport = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      sync();
    },
    { rootMargin: "80px" },
  );
  const onLost = () => {
    lost = true;
    delete host.dataset.ready;
    sync();
  };
  resize.observe(host);
  viewport.observe(host);

  canvas.addEventListener("pointermove", schedule, { passive: true });
  canvas.addEventListener("pointerup", schedule, { passive: true });
  const unsubscribe = useCommerce.subscribe((next, previous) => {
    if (next.snapshot.profile.motion !== previous.snapshot.profile.motion)
      schedule();
  });
  canvas.addEventListener("webglcontextlost", onLost);
  document.addEventListener("visibilitychange", sync);
  preference.addEventListener("change", sync);
  return () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    viewport.disconnect();
    disposed = true;
    request.abort();
    controls.dispose();
    unsubscribe();
    canvas.removeEventListener("pointermove", schedule);
    canvas.removeEventListener("pointerup", schedule);
    host.removeEventListener("keydown", keyboard);
    canvas.removeEventListener("webglcontextlost", onLost);
    document.removeEventListener("visibilitychange", sync);
    preference.removeEventListener("change", sync);
    release(scene);
    environment.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
    delete host.dataset.ready;
  };
}

function release(root: THREE.Object3D) {
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      for (const value of Object.values(m))
        if (value instanceof THREE.Texture) value.dispose();
      m.dispose();
    }
  });
}
