import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

export type WardrobeProduct = { id: number; name: string; images: string[] };

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function woodTexture(base: string, streak: string) {
  const c = document.createElement("canvas"); c.width = 512; c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) {
    g.strokeStyle = streak; g.globalAlpha = 0.05 + Math.random() * 0.16;
    g.lineWidth = 1 + Math.random() * 5;
    const x = Math.random() * 512;
    g.beginPath(); g.moveTo(x, 0);
    g.bezierCurveTo(x + 14 - Math.random() * 28, 170, x + 14 - Math.random() * 28, 340, x + 8 - Math.random() * 16, 512);
    g.stroke();
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function loadTexture(url: string, onLoad: (t: THREE.Texture, aspect: number) => void) {
  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin("anonymous");
  loader.load(url, (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    const img = t.image as { width?: number; height?: number } | undefined;
    onLoad(t, img?.width && img?.height ? img.width / img.height : 0.75);
  }, undefined, () => { /* leave placeholder material */ });
}

function hangerMesh(metal: THREE.Material) {
  const grp = new THREE.Group();
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.016, 10, 24, Math.PI * 1.25), metal);
  hook.position.y = 0.1; hook.rotation.z = Math.PI * 0.85;
  grp.add(hook);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.14, 8), metal);
  neck.position.y = -0.03; grp.add(neck);
  const barLen = 0.92;
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, barLen / 2 + 0.06, 8), metal);
    arm.position.set(s * barLen / 4, -0.17, 0);
    arm.rotation.z = s * (Math.PI / 2 - 0.32);
    grp.add(arm);
  }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, barLen, 8), metal);
  bar.rotation.z = Math.PI / 2; bar.position.y = -0.315; grp.add(bar);
  return grp;
}

export function Wardrobe3D({ products, category, onProduct }: { products: WardrobeProduct[]; category: string; onProduct: (id: number) => void }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const stateRef = useRef({ open: false, products, onProduct });
  stateRef.current = { open, products, onProduct };
  const toggleRef = useRef<() => void>(() => {});
  toggleRef.current = () => setOpen((o) => !o);

  useEffect(() => { setOpen(false); }, [category]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch { setFailed(true); return; }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.domElement.style.touchAction = "none";
    renderer.domElement.style.cursor = "grab";
    renderer.domElement.setAttribute("aria-label", `دولاب ${category} ثلاثي الأبعاد — دوس عليه عشان يفتح`);
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x1a140d, 16, 30);
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);

    scene.add(new THREE.AmbientLight(0xfff2dd, 0.75));
    const key = new THREE.DirectionalLight(0xffe9c4, 2.2);
    key.position.set(5, 8, 7); key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xbfd4ff, 0.5);
    fill.position.set(-6, 3, 6); scene.add(fill);
    const inside = new THREE.PointLight(0xffd98a, 0, 7, 1.6);
    inside.position.set(0, 2.1, 0.4); scene.add(inside);

    // Room: wall + floor + rug
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(34, 16), new THREE.MeshStandardMaterial({ color: 0x2a2118, roughness: 0.95 }));
    wall.position.set(0, 3, -2.4); wall.receiveShadow = true; scene.add(wall);
    const floorTex = woodTexture("#4a3420", "#2c1d10"); floorTex.repeat.set(6, 6);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(34, 20), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.8 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -2.85; floor.receiveShadow = true; scene.add(floor);
    const rug = new THREE.Mesh(new THREE.CircleGeometry(3.4, 40), new THREE.MeshStandardMaterial({ color: 0x7a1f1f, roughness: 1 }));
    rug.rotation.x = -Math.PI / 2; rug.position.set(0, -2.84, 2.6); rug.receiveShadow = true; scene.add(rug);
    const rugRing = new THREE.Mesh(new THREE.RingGeometry(3.0, 3.35, 40), new THREE.MeshStandardMaterial({ color: 0xc9962e, roughness: 1 }));
    rugRing.rotation.x = -Math.PI / 2; rugRing.position.set(0, -2.835, 2.6); scene.add(rugRing);

    // Wardrobe body
    const W = 4.7, H = 5.7, D = 1.55, T = 0.17;
    const wood = new THREE.MeshStandardMaterial({ map: woodTexture("#6e4a26", "#3d2712"), roughness: 0.55, metalness: 0.05 });
    const woodDark = new THREE.MeshStandardMaterial({ map: woodTexture("#54371c", "#2e1c0c"), roughness: 0.6 });
    const interior = new THREE.MeshStandardMaterial({ map: woodTexture("#8a6238", "#5a3d1e"), roughness: 0.75 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xf5b301, roughness: 0.25, metalness: 1 });
    const chrome = new THREE.MeshStandardMaterial({ color: 0xd9dee6, roughness: 0.22, metalness: 1 });
    const box = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true;
      return mesh;
    };
    const wardrobe = new THREE.Group(); scene.add(wardrobe);
    wardrobe.add(box(T, H, D, wood, -W / 2 + T / 2, 0, 0));
    wardrobe.add(box(T, H, D, wood, W / 2 - T / 2, 0, 0));
    wardrobe.add(box(W, T, D, wood, 0, H / 2 - T / 2, 0));
    wardrobe.add(box(W, T, D, wood, 0, -H / 2 + T / 2, 0));
    wardrobe.add(box(W - T * 2, H - T * 2, 0.07, interior, 0, 0, -D / 2 + 0.1));
    // Cornice + plinth + feet
    wardrobe.add(box(W + 0.34, 0.26, D + 0.3, woodDark, 0, H / 2 + 0.1, 0));
    wardrobe.add(box(W + 0.2, 0.2, D + 0.18, woodDark, 0, -H / 2 - 0.06, 0));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.24, 12), woodDark);
      foot.position.set(sx * (W / 2 - 0.25), -H / 2 - 0.26, sz * (D / 2 - 0.22));
      foot.castShadow = true; wardrobe.add(foot);
    }
    // Shelf + folded clothes stacks + rod
    wardrobe.add(box(W - T * 2, 0.08, D - 0.25, interior, 0, H / 2 - 1.05, 0));
    const stackColors = [0x9b2226, 0x1d4e6b, 0xc9962e, 0x386641, 0x5a189a, 0xbc6c25];
    stackColors.forEach((col, i) => {
      const m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.95 });
      const x = -W / 2 + 0.75 + i * ((W - 1.5) / 5);
      wardrobe.add(box(0.62, 0.17, 0.85, m, x, H / 2 - 0.92, 0));
      wardrobe.add(box(0.56, 0.15, 0.8, m, x, H / 2 - 0.76, 0.02));
    });
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, W - T * 2 - 0.15, 16), chrome);
    rod.rotation.z = Math.PI / 2; rod.position.set(0, H / 2 - 1.45, 0.08); wardrobe.add(rod);

    // Doors on hinge pivots
    const makeDoor = (side: -1 | 1) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * (W / 2 - T / 2), 0, D / 2);
      const dw = W / 2 - T / 2;
      const panel = box(dw, H - T * 2, 0.09, wood, -side * dw / 2, 0, 0);
      pivot.add(panel);
      const trimM = woodDark;
      const inset = (cy: number, hh: number) => {
        const g = new THREE.Group();
        const iw = dw - 0.55;
        g.add(box(iw, 0.07, 0.05, trimM, -side * dw / 2, cy + hh / 2, 0.06));
        g.add(box(iw, 0.07, 0.05, trimM, -side * dw / 2, cy - hh / 2, 0.06));
        g.add(box(0.07, hh, 0.05, trimM, -side * dw / 2 - iw / 2, cy, 0.06));
        g.add(box(0.07, hh, 0.05, trimM, -side * dw / 2 + iw / 2, cy, 0.06));
        return g;
      };
      pivot.add(inset(1.35, 2.2)); pivot.add(inset(-1.35, 2.2));
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.09, 20, 16), gold);
      knob.position.set(-side * (dw - 0.22), 0, 0.14); knob.castShadow = true; pivot.add(knob);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 10), gold);
      stem.rotation.x = Math.PI / 2; stem.position.set(-side * (dw - 0.22), 0, 0.06); pivot.add(stem);
      pivot.traverse((o) => { o.userData.door = true; });
      wardrobe.add(pivot);
      return pivot;
    };
    const doorL = makeDoor(-1), doorR = makeDoor(1);

    // Hangers with product photos
    const hangers = new THREE.Group(); wardrobe.add(hangers);
    const sway: { g: THREE.Group; phase: number }[] = [];
    const rebuild = () => {
      while (hangers.children.length) hangers.remove(hangers.children[0]!);
      sway.length = 0;
      const list = stateRef.current.products.filter((p) => p.images[0]).slice(0, 5);
      const n = Math.max(1, list.length);
      list.forEach((p, i) => {
        const x = n === 1 ? 0 : -((W - 1.35) / 2) + i * ((W - 1.35) / (n - 1));
        const g = new THREE.Group();
        g.position.set(x, H / 2 - 1.45, 0.08 + (i % 2) * 0.05);
        g.add(hangerMesh(chrome));
        const edge = new THREE.MeshStandardMaterial({ color: 0xf3ead8, roughness: 0.9 });
        const face = new THREE.MeshStandardMaterial({ color: 0xe8e0cc, roughness: 0.9 });
        const card = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.35, 0.035), [edge, edge, edge, edge, face, face]);
        card.position.y = -1.28; card.castShadow = true;
        card.userData.productId = p.id;
        g.add(card);
        loadTexture(p.images[0]!, (tex, aspect) => {
          const h = 2.1, w = Math.min(1.28, Math.max(0.7, h * aspect));
          card.scale.set(w / 0.92, h / 1.35, 1);
          const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 });
          card.material = [edge, edge, edge, edge, mat, mat];
        });
        hangers.add(g);
        sway.push({ g, phase: i * 0.9 });
      });
    };
    rebuild();

    // Camera orbit (drag) + click raycast
    let yaw = 0.32, pitch = 0.06, tYaw = 0.32, tPitch = 0.06, dist = 10.4;
    let dragging = false, moved = 0, lastX = 0, lastY = 0, downX = 0, downY = 0;
    const el = renderer.domElement;
    const onDown = (e: PointerEvent) => { dragging = true; moved = 0; lastX = downX = e.clientX; lastY = downY = e.clientY; el.setPointerCapture(e.pointerId); };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      moved = Math.max(moved, Math.hypot(e.clientX - downX, e.clientY - downY));
      tYaw = THREE.MathUtils.clamp(tYaw - (e.clientX - lastX) * 0.004, -0.85, 0.85);
      tPitch = THREE.MathUtils.clamp(tPitch + (e.clientY - lastY) * 0.003, -0.18, 0.42);
      lastX = e.clientX; lastY = e.clientY;
    };
    const ray = new THREE.Raycaster();
    const onUp = (e: PointerEvent) => {
      dragging = false;
      if (moved > 7) return;
      const rect = el.getBoundingClientRect();
      const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      if (!stateRef.current.open) { toggleRef.current(); return; }
      const hits = ray.intersectObjects([hangers, doorL, doorR], true);
      for (const h of hits) {
        let o: THREE.Object3D | null = h.object;
        while (o) {
          if (typeof o.userData.productId === "number") { stateRef.current.onProduct(o.userData.productId as number); return; }
          if (o.userData.door) { toggleRef.current(); return; }
          o = o.parent;
        }
      }
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);

    const resize = () => {
      const w = mount.clientWidth || 360, h = mount.clientHeight || 480;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      dist = camera.aspect < 0.85 ? 11.6 : camera.aspect < 1.2 ? 10.2 : 9.2;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(mount);

    let raf = 0; const clock = new THREE.Clock();
    let doorAngle = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const t = clock.getElapsedTime();
      const target = stateRef.current.open ? 1.78 : 0;
      doorAngle += (target - doorAngle) * 0.055;
      doorL.rotation.y = -doorAngle;
      doorR.rotation.y = doorAngle;
      inside.intensity = doorAngle * 14;
      if (!reducedMotion()) sway.forEach(({ g, phase }) => { g.rotation.z = Math.sin(t * 1.1 + phase) * 0.022 * (doorAngle / 1.78); });
      yaw += (tYaw - yaw) * 0.07; pitch += (tPitch - pitch) * 0.07;
      const idleYaw = reducedMotion() || dragging ? 0 : Math.sin(t * 0.25) * 0.05;
      camera.position.set(Math.sin(yaw + idleYaw) * dist, 0.5 + pitch * dist * 0.55, Math.cos(yaw + idleYaw) * dist);
      camera.lookAt(0, 0.1, 0);
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) { o.geometry.dispose(); const m = o.material as THREE.Material | THREE.Material[]; (Array.isArray(m) ? m : [m]).forEach((x) => { (x as THREE.MeshStandardMaterial).map?.dispose(); x.dispose(); }); }
      });
      renderer.dispose();
      mount.removeChild(el);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, products.map((p) => p.id).join(",")]);

  if (failed) return (
    <div className="grid h-[420px] place-items-center rounded-3xl bg-[#1a140d] p-6 text-center text-[#fff6e3]">
      <div><p className="text-5xl">🚪</p><p className="mt-3 font-black">الدولاب ثلاثي الأبعاد مش شغال على المتصفح ده</p>
      <p className="mt-1 text-sm text-white/70">هتلاقي منتجات {category} تحت بصورها الكاملة.</p></div>
    </div>
  );

  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-[#241a10] to-[#120d08] ring-1 ring-[#c9962e]/40 shadow-2xl">
      <div ref={mountRef} className="h-[480px] w-full md:h-[580px]" role="img" aria-label={`دولاب ${category} ثلاثي الأبعاد`} />
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-4">
        <span className="rounded-full bg-black/60 px-4 py-1.5 font-black text-[#f5b301] backdrop-blur">🚪 دولاب {category}</span>
        <span className="rounded-full bg-black/60 px-3 py-1.5 text-xs font-bold text-white/85 backdrop-blur">3D حقيقي</span>
      </div>
      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 p-4">
        <button type="button" onClick={() => setOpen(!open)} aria-label={open ? `اقفل دولاب ${category}` : `افتح دولاب ${category}`}
          className={`rounded-full px-6 py-3 font-black text-black shadow-xl transition active:scale-95 ${open ? "bg-white" : "bg-[#f5b301] animate-pulse"}`}>
          {open ? "اقفل الدولاب 🚪" : `افتح دولاب ${category} 🚪`}
        </button>
        <p className="rounded-full bg-black/55 px-4 py-1 text-center text-xs font-bold text-white/90 backdrop-blur">
          {open ? "اسحب عشان تلف المشهد · دوس على أي منتج متعلّق عشان تشوفه وتلفه 360°" : "دوس على الدولاب نفسه أو على الزر عشان يفتح على الشماعات"}
        </p>
      </div>
    </div>
  );
}

export function Product360({ images, name }: { images: string[]; name: string }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const [front, setFront] = useState(0);
  const ctrlRef = useRef<{ spin: (d: number) => void; reset: () => void; zoom: (d: number) => void }>({ spin: () => {}, reset: () => {}, zoom: () => {} });

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || !images[0]) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); }
    catch { setFailed(true); return; }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.domElement.style.touchAction = "none";
    renderer.domElement.style.cursor = "grab";
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 50);
    scene.add(new THREE.AmbientLight(0xfff4e0, 0.9));
    const key = new THREE.DirectionalLight(0xffe9c4, 2.4);
    key.position.set(4, 6, 6); key.castShadow = true; scene.add(key);
    const rim = new THREE.DirectionalLight(0xf5b301, 1.1);
    rim.position.set(-5, 3, -5); scene.add(rim);

    const floor = new THREE.Mesh(new THREE.CircleGeometry(2.6, 40), new THREE.MeshStandardMaterial({ color: 0x2a2118, roughness: 1 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -1.85; floor.receiveShadow = true; scene.add(floor);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.55, 1.72, 48), new THREE.MeshStandardMaterial({ color: 0xc9962e, roughness: 0.6 }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = -1.84; scene.add(ring);

    const group = new THREE.Group(); scene.add(group);
    const chrome = new THREE.MeshStandardMaterial({ color: 0xd9dee6, roughness: 0.22, metalness: 1 });
    const hanger = hangerMesh(chrome); hanger.position.y = 1.72; hanger.scale.setScalar(1.25); group.add(hanger);
    const edge = new THREE.MeshStandardMaterial({ color: 0xc9962e, roughness: 0.45, metalness: 0.6 });
    const blank = new THREE.MeshStandardMaterial({ color: 0xe8e0cc, roughness: 0.9 });
    const card = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.1, 0.05), [edge, edge, edge, edge, blank, blank]);
    card.position.y = 0.18; card.castShadow = true; group.add(card);

    const frontUrl = images[front] ?? images[0]!;
    const backUrl = images[(front + 1) % images.length] ?? frontUrl;
    loadTexture(frontUrl, (tex, aspect) => {
      const h = 2.35, w = Math.min(1.9, Math.max(0.85, h * aspect));
      card.scale.set(w / 1.5, h / 2.1, 1);
      const frontMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 });
      const mats: THREE.MeshStandardMaterial[] = [edge, edge, edge, edge, frontMat, frontMat];
      card.material = mats;
      if (backUrl !== frontUrl) loadTexture(backUrl, (bt) => { mats[5] = new THREE.MeshStandardMaterial({ map: bt, roughness: 0.85 }); card.material = [...mats]; });
    });

    let rotY = 0.35, rotX = 0.03, tRotY = 0.35, tRotX = 0.03, dist = 6.4, tDist = 6.4;
    let dragging = false, lastX = 0, lastY = 0, interacted = false;
    ctrlRef.current = {
      spin: (d) => { interacted = true; tRotY += d; },
      reset: () => { tRotY = Math.round(tRotY / (Math.PI * 2)) * Math.PI * 2 + 0.35; tRotX = 0.03; tDist = 6.4; },
      zoom: (d) => { tDist = THREE.MathUtils.clamp(tDist + d, 4.2, 9); },
    };
    const el = renderer.domElement;
    const onDown = (e: PointerEvent) => { dragging = true; interacted = true; lastX = e.clientX; lastY = e.clientY; el.setPointerCapture(e.pointerId); el.style.cursor = "grabbing"; };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      tRotY += (e.clientX - lastX) * 0.012;
      tRotX = THREE.MathUtils.clamp(tRotX + (e.clientY - lastY) * 0.005, -0.45, 0.45);
      lastX = e.clientX; lastY = e.clientY;
    };
    const onUp = () => { dragging = false; el.style.cursor = "grab"; };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);

    const resize = () => {
      const w = mount.clientWidth || 340, h = mount.clientHeight || 420;
      renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(mount);

    let raf = 0; const clock = new THREE.Clock();
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const t = clock.getElapsedTime();
      if (!interacted && !reducedMotion()) tRotY += 0.006;
      rotY += (tRotY - rotY) * 0.09; rotX += (tRotX - rotX) * 0.09; dist += (tDist - dist) * 0.09;
      group.rotation.y = rotY; group.rotation.x = rotX;
      group.position.y = reducedMotion() ? 0 : Math.sin(t * 1.3) * 0.035;
      camera.position.set(0, 0.25, dist);
      camera.lookAt(0, 0.1, 0);
      renderer.render(scene, camera);
    };
    loop();
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) { o.geometry.dispose(); const m = o.material as THREE.Material | THREE.Material[]; (Array.isArray(m) ? m : [m]).forEach((x) => { (x as THREE.MeshStandardMaterial).map?.dispose(); x.dispose(); }); }
      });
      renderer.dispose(); mount.removeChild(el);
    };
  }, [images, front]);

  if (!images.length) return <div className="grid aspect-[4/3] place-items-center rounded-3xl bg-[#141414] text-7xl">👕</div>;
  if (failed) return <img src={images[front]} alt={name} className="aspect-[3/4] w-full rounded-3xl bg-[#141414] object-contain" />;

  return (
    <div>
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-[#241a10] to-[#120d08] ring-1 ring-[#c9962e]/40">
        <div ref={mountRef} className="h-[430px] w-full" role="img" aria-label={`${name} — اسحب عشان تلف المنتج 360 درجة`} />
        <span className="pointer-events-none absolute top-3 start-3 rounded-full bg-black/60 px-3 py-1.5 text-xs font-black text-[#f5b301] backdrop-blur">360° · اسحب بإصبعك عشان تلف المنتج</span>
        <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-center gap-1.5 p-3">
          <button type="button" aria-label="لف المنتج يمين" onClick={() => ctrlRef.current.spin(Math.PI / 2)} className="rounded-full bg-white px-3 py-2 text-sm font-black whitespace-nowrap text-black shadow active:scale-95">⟳ لف يمين</button>
          <button type="button" aria-label="لف المنتج شمال" onClick={() => ctrlRef.current.spin(-Math.PI / 2)} className="rounded-full bg-white px-3 py-2 text-sm font-black whitespace-nowrap text-black shadow active:scale-95">⟲ لف شمال</button>
          <button type="button" aria-label="تكبير المنتج" onClick={() => ctrlRef.current.zoom(-0.9)} className="rounded-full bg-[#f5b301] px-3 py-2 text-sm font-black whitespace-nowrap text-black shadow active:scale-95">＋ زوّم</button>
          <button type="button" aria-label="تصغير المنتج" onClick={() => ctrlRef.current.zoom(0.9)} className="rounded-full bg-[#f5b301] px-3 py-2 text-sm font-black whitespace-nowrap text-black shadow active:scale-95">－</button>
          <button type="button" aria-label="إعادة وضع المنتج" onClick={() => ctrlRef.current.reset()} className="rounded-full bg-black/70 px-3 py-2 text-sm font-black whitespace-nowrap text-white shadow backdrop-blur active:scale-95">إعادة</button>
        </div>
      </div>
      {images.length > 1 && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {images.map((src, j) => (
            <button key={j} type="button" aria-label={`زاوية ${j + 1} من ${name}`} onClick={() => setFront(j)}
              className={`overflow-hidden rounded-xl bg-[#141414] ring-2 ${j === front ? "ring-[var(--accent)]" : "ring-transparent"}`}>
              <img src={src} alt="" className="h-16 w-16 object-contain" />
            </button>
          ))}
          <p className="w-full text-xs font-bold text-[var(--dim)]">الصور التانية بتظهر على ضهر المنتج وانت بتلفه</p>
        </div>
      )}
    </div>
  );
}
