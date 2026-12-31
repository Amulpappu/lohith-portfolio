import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/** A pile of floating keyboard keys. The mouse pushes them; typing makes the matching key jump. */
const KEYS = [
  "L",
  "O",
  "H",
  "I",
  "T",
  "H",
  "K",
  "{",
  "}",
  "</>",
  "esc",
  "/",
  ";",
  "#",
  "ctrl",
  "tab",
  "_",
  "=>",
  "0",
  "1",
  "!",
  "&",
  "L",
  "K",
  "$",
  "?",
  "[",
  "]",
];
const SKINS = [
  { cap: "#17191f", ink: "#ffffff", gloss: 1 },
  { cap: "#dfe83a", ink: "#17191f", gloss: 1 },
  { cap: "#eceff0", ink: "#17191f", gloss: 0 },
  { cap: "#9fb3a7", ink: "#17191f", gloss: 0 },
] as const;
const PICK = [1, 2, 0, 1, 3, 0, 2, 0, 3, 1, 2, 0, 3, 2, 0, 3, 1, 0, 2, 3, 0, 1, 0, 2, 0, 3, 1, 0];

function legend(text: string, color: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d") as CanvasRenderingContext2D;
  g.fillStyle = color;
  g.font = `600 ${text.length > 1 ? (text.length > 3 ? 74 : 84) : 150}px "Hanken Grotesk Variable", sans-serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 128, 136);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export async function createKeys(canvas: HTMLCanvasElement, still: boolean) {
  await document.fonts.load('600 80px "Hanken Grotesk Variable"').catch(() => null);
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#24272e");
  scene.fog = new THREE.Fog("#24272e", 15, 25);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.42;
  const camera = new THREE.PerspectiveCamera(28, 1, 1, 60);
  camera.position.z = 16;
  const sun = new THREE.DirectionalLight("#ffffff", 2.3);
  sun.position.set(-5, 8, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(1024);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 });
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0008;
  const rim = new THREE.DirectionalLight("#cfe0ff", 1.4);
  rim.position.set(7, -3, -4);
  scene.add(sun, rim);

  // One cap shape for all: a rounded block that narrows towards the top.
  const geo = new RoundedBoxGeometry(1.7, 1.15, 1.7, 7, 0.24);
  const p = geo.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const k = 1 - 0.13 * (p.getY(i) / 1.15 + 0.5);
    p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
  }
  geo.computeVertexNormals();
  const face = new THREE.PlaneGeometry(0.95, 0.95).rotateX(-Math.PI / 2);

  let seed = 7;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const bodies = KEYS.map((label, i) => {
    const skin = SKINS[PICK[i] as number] as (typeof SKINS)[number];
    const g = new THREE.Group();
    const cap = new THREE.Mesh(
      geo,
      new THREE.MeshPhysicalMaterial({
        color: skin.cap,
        roughness: skin.gloss ? 0.28 : 0.62,
        clearcoat: skin.gloss,
        clearcoatRoughness: 0.08,
      }),
    );
    cap.castShadow = cap.receiveShadow = true;
    const top = new THREE.Mesh(
      face,
      new THREE.MeshBasicMaterial({
        map: legend(label, skin.ink),
        transparent: true,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    );
    top.position.y = 0.578;
    g.add(cap, top);
    const s = 0.82 + rand() * 0.42;
    g.scale.setScalar(s);
    g.position.set((rand() - 0.5) * 12, (rand() - 0.5) * 7, (rand() - 0.5) * 3);
    g.rotation.set(1.2 + (rand() - 0.5) * 0.9, (rand() - 0.5) * 0.9, (rand() - 0.5) * 0.9);
    scene.add(g);
    return {
      g,
      label: label.toLowerCase(),
      r: s * 1.1,
      v: new THREE.Vector3(),
      w: new THREE.Vector3((rand() - 0.5) * 0.5, (rand() - 0.5) * 0.5, (rand() - 0.5) * 0.5),
    };
  });

  const ptr = new THREE.Vector3(99, 99, 0);
  const old = new THREE.Vector3(99, 99, 0);
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const ndc = new THREE.Vector2();
  let wide = 1;
  const move = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    if (e.clientY < r.top || e.clientY > r.bottom) return void ptr.set(99, 99, 0);
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    ray.ray.intersectPlane(plane, ptr);
  };
  const burst = () => {
    for (const b of bodies) {
      const d = b.g.position.clone().sub(ptr);
      const f = 9 / (1 + d.length());
      b.v.addScaledVector(d.normalize(), f);
      b.w.add(new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(f));
    }
  };
  let seen = false;
  const type = (e: KeyboardEvent) => {
    if (!seen || e.ctrlKey || e.metaKey) return;
    const k = { escape: "esc", control: "ctrl" }[e.key.toLowerCase()] ?? e.key.toLowerCase();
    for (const b of bodies)
      if (b.label === k) {
        b.v.set((rand() - 0.5) * 4, 5, 5);
        b.w.set(7, (rand() - 0.5) * 6, (rand() - 0.5) * 6);
      }
  };
  addEventListener("pointermove", move, { passive: true });
  canvas.addEventListener("pointerdown", burst);
  addEventListener("keydown", type);

  const d = new THREE.Vector3();
  const spin = new THREE.Quaternion();
  const up = new THREE.Vector3();
  const front = new THREE.Vector3(-0.1, 0.3, 1).normalize();
  const north = new THREE.Vector3(0.06, 1, -0.2).normalize();
  const step = (dt: number) => {
    const speed = Math.min(d.copy(ptr).sub(old).length() / Math.max(dt, 0.001), 30);
    old.copy(ptr);
    for (const b of bodies) {
      const q = b.g.position;
      b.v.x += -q.x * (wide > 1.4 ? 0.34 : 1.5) * dt;
      b.v.y += -q.y * 2.1 * dt;
      b.v.z += -q.z * 2.2 * dt;
      // turn the letters gently towards the viewer
      up.set(0, 1, 0).applyQuaternion(b.g.quaternion);
      b.w.addScaledVector(up.cross(front), 2.4 * dt);
      up.set(0, 0, -1).applyQuaternion(b.g.quaternion);
      b.w.addScaledVector(up.cross(north), 1.3 * dt);
      d.copy(q).sub(ptr);
      d.z *= 0.5;
      const near = d.length();
      if (near < 2.3) b.v.addScaledVector(d.normalize(), (2.3 - near) * (9 + speed) * dt);
    }
    for (let i = 0; i < bodies.length; i++)
      for (let j = i + 1; j < bodies.length; j++) {
        const [a, b] = [bodies[i], bodies[j]] as [(typeof bodies)[0], (typeof bodies)[0]];
        d.copy(b.g.position).sub(a.g.position);
        const gap = a.r + b.r - d.length();
        if (gap <= 0) continue;
        d.normalize();
        a.g.position.addScaledVector(d, -gap * 0.25);
        b.g.position.addScaledVector(d, gap * 0.25);
        const hit = d.dot(a.v) - d.dot(b.v);
        if (hit > 0) {
          a.v.addScaledVector(d, -hit * 0.8);
          b.v.addScaledVector(d, hit * 0.8);
          a.w.y += hit * 0.12;
          b.w.x -= hit * 0.12;
        }
      }
    for (const b of bodies) {
      b.v.multiplyScalar(Math.exp(-dt * 1.3));
      b.w.multiplyScalar(Math.exp(-dt * 0.9));
      b.g.position.addScaledVector(b.v, dt);
      const w = b.w.length();
      if (w > 0.001)
        b.g.quaternion.premultiply(spin.setFromAxisAngle(d.copy(b.w).divideScalar(w), w * dt));
    }
  };
  for (let i = 0; i < 420; i++) step(1 / 60);

  const size = () => {
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.setSize(w, h, false);
    camera.aspect = wide = w / h;
    camera.fov = wide > 1.4 ? 28 : 44;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  };
  const ro = new ResizeObserver(size);
  ro.observe(canvas);
  let raf = 0;
  let last = 0;
  const loop = (t: number) => {
    raf = requestAnimationFrame(loop);
    step(Math.min((t - last) / 1000, 1 / 30));
    last = t;
    renderer.render(scene, camera);
  };
  const io = new IntersectionObserver(([e]) => {
    seen = !!e?.isIntersecting;
    cancelAnimationFrame(raf);
    if (seen && !still) {
      last = performance.now();
      raf = requestAnimationFrame(loop);
    }
  });
  io.observe(canvas);
  return () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    removeEventListener("pointermove", move);
    canvas.removeEventListener("pointerdown", burst);
    removeEventListener("keydown", type);
    pm.dispose();
    renderer.dispose();
  };
}
