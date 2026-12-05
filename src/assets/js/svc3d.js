/* ======================================================================
   Juri Star Trading — service-page hero animations (Three.js)
   One short "video-like" loop per service, played step by step:
     epoxy    : grind → primer → zigzag pour → glossy top coat
     interior : measure → samples → ceiling + panels + marble → lights on
     maint    : find problems → mark them → fix them → all checked
   The 4 step chips in the page (.sv-flow li) light up in sync.
   Starts only when visible; pauses when scrolled away.
   ====================================================================== */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const host = document.querySelector('[data-s3d]');
const canvas = host && host.querySelector('canvas');
const kind = host && host.getAttribute('data-s3d');

function webgl() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
}
if (host && canvas && webgl()) init();

function init() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const chips = Array.from(host.querySelectorAll('.sv-flow li'));
  host.classList.add('is-live');

  /* ---------- renderer / scene ---------- */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 120);

  /* ---------- helpers ---------- */
  const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, envMapIntensity: 0.7, ...o });
  const glow = (color, o = {}) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...o });
  const world = new THREE.Group();
  scene.add(world);
  const add = (geo, material, pos, o = {}) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(...pos);
    if (o.rot) m.rotation.set(...o.rot);
    m.castShadow = o.cast !== false;
    m.receiveShadow = o.receive !== false;
    (o.parent || world).add(m);
    return m;
  };
  const rbox = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 3, r);
  const cyl = (r, h, s = 24) => new THREE.CylinderGeometry(r, r, h, s);
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const radial = (stops) => tex(256, 256, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); stops.forEach(([o, c]) => r.addColorStop(o, c)); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const back = (k) => { const c1 = 1.6, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };
  /** progress of a window [a,b] inside the loop time t */
  const P = (t, a, b) => clamp01((t - a) / (b - a));

  /* ---------- plinth (same look as the homepage villa) ---------- */
  add(rbox(9.2, 0.5, 8.2, 0.24), M('#063d32', { roughness: 0.32, metalness: 0.45, envMapIntensity: 1 }), [0, -0.25, 0], { cast: false });
  add(rbox(9.26, 0.03, 8.26, 0.014), glow('#3ff0b8'), [0, -0.04, 0], { cast: false, receive: false });
  add(rbox(8.8, 0.12, 7.8, 0.05), M('#eef4f1', { roughness: 0.85 }), [0, 0.04, 0], { cast: false });
  const G = 0.1;

  /* ---------- light ---------- */
  scene.add(new THREE.HemisphereLight('#e6fff4', '#16352d', 0.85));
  const sun = new THREE.DirectionalLight('#fff3dd', 2.3);
  sun.position.set(-5, 12, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(innerWidth < 700 ? 1024 : 2048, innerWidth < 700 ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 40 });
  sun.shadow.bias = -0.0008;
  sun.shadow.radius = 4;
  scene.add(sun);
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(13, 11), new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(0,24,16,.45)'], [0.6, 'rgba(0,24,16,.15)'], [1, 'rgba(0,24,16,0)']]), transparent: true, depthWrite: false }));
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = -0.6;
  scene.add(contact);

  /* ---------- a cut-away room used by all three scenes ---------- */
  const wallM = M('#f7f5f1', { roughness: 0.8 });
  const room = (w = 6.4, d = 5.4, h = 3.2) => {
    add(rbox(w, h, 0.22), wallM, [0, G + h / 2, -d / 2]);            // back wall
    add(rbox(0.22, h, d, 0.05), wallM, [-w / 2, G + h / 2, 0]);      // left wall
    return { w, d, h };
  };
  const tree = (x, z, s) => {
    const t = new THREE.Group();
    add(new THREE.CylinderGeometry(0.05 * s, 0.08 * s, 1.2 * s, 8), M('#6b5038'), [0, 0.6 * s, 0], { parent: t });
    add(new THREE.IcosahedronGeometry(0.6 * s, 1), M('#6fa36a', { flatShading: true }), [0, 1.45 * s, 0], { parent: t });
    add(new THREE.IcosahedronGeometry(0.42 * s, 1), M('#5a9058', { flatShading: true }), [0.28 * s, 1.2 * s, 0.15 * s], { parent: t });
    add(cyl(0.32 * s, 0.5 * s), M('#ffffff', { roughness: 0.4 }), [0, 0.25 * s, 0], { parent: t });
    t.position.set(x, G, z);
    world.add(t);
    return t;
  };
  const chair = (x, z, ry, color = '#efe9e1') => {
    const g = new THREE.Group();
    const m = M(color, { roughness: 0.9 });
    add(rbox(1.5, 0.45, 1.2, 0.18), m, [0, 0.45, 0], { parent: g });
    add(rbox(1.5, 0.9, 0.3, 0.14), m, [0, 0.85, -0.45], { parent: g });
    add(rbox(0.28, 0.65, 1.2, 0.12), m, [-0.62, 0.62, 0], { parent: g });
    add(rbox(0.28, 0.65, 1.2, 0.12), m, [0.62, 0.62, 0], { parent: g });
    [[-0.55, -0.45], [0.55, -0.45], [-0.55, 0.45], [0.55, 0.45]].forEach(([a, b]) => add(cyl(0.035, 0.24, 8), M('#c9a14a', { metalness: 0.8, roughness: 0.3 }), [a, 0.12, b], { parent: g }));
    g.position.set(x, G, z);
    g.rotation.y = ry;
    world.add(g);
    return g;
  };

  /* ---------- scenes ---------- */
  const LOOP = 10.5;            // seconds per loop
  const STEPS = [0, 2.2, 4.6, 7.4]; // step chip start times
  let update = () => {};
  let CAM = { r: 15.5, y: 9.6, a: 0.62, tx: 0, ty: 1.0, tz: 0 };

  if (kind === 'epoxy') {
    const R = room();
    // floor: concrete → primer → zigzag (revealed by a moving clip plane) → gloss
    const conc = tex(512, 512, (g, w, h) => {
      g.fillStyle = '#b7b9b6'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${90 + Math.random() * 60},${90 + Math.random() * 60},${90 + Math.random() * 60},.25)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      g.strokeStyle = 'rgba(60,60,60,.55)'; g.lineWidth = 2;
      [[60, 80, 220, 160, 300, 140], [380, 300, 300, 420, 340, 500], [120, 380, 200, 330, 260, 360]].forEach(([a, b, c, d, e, f]) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.lineTo(e, f); g.stroke(); });
    });
    const zig = tex(1024, 1024, (g, w, h) => {
      g.fillStyle = '#f4f6f5'; g.fillRect(0, 0, w, h);
      const band = 128;
      for (let y = -band; y < h + band; y += band * 2) {
        g.fillStyle = '#0e7a56';
        g.beginPath();
        for (let x = 0; x <= w; x += band) g.lineTo(x, y + ((x / band) % 2 ? band : 0));
        for (let x = w; x >= 0; x -= band) g.lineTo(x, y + band * 0.62 + ((x / band) % 2 ? band : 0));
        g.closePath(); g.fill();
      }
    });
    const FW = R.w - 0.22, FD = R.d - 0.22;
    const floorGeo = new THREE.PlaneGeometry(FW, FD);
    const base = add(floorGeo, M('#ffffff', { map: conc, roughness: 0.95 }), [0.11, G + 0.02, 0.11], { rot: [-Math.PI / 2, 0, 0], cast: false });
    const primerM = M('#d9a441', { roughness: 0.35, transparent: true, opacity: 0.0 });
    const primer = add(floorGeo, primerM, [0.11, G + 0.03, 0.11], { rot: [-Math.PI / 2, 0, 0], cast: false });
    const clip = new THREE.Plane(new THREE.Vector3(-1, 0, 0), -10);
    const zigM = new THREE.MeshPhysicalMaterial({ map: zig, roughness: 0.18, metalness: 0.05, clearcoat: 0, clearcoatRoughness: 0.05, envMapIntensity: 1.2, clippingPlanes: [clip] });
    const zigF = add(floorGeo, zigM, [0.11, G + 0.04, 0.11], { rot: [-Math.PI / 2, 0, 0], cast: false });
    // grinder
    const grinder = new THREE.Group();
    add(cyl(0.42, 0.16, 32), M('#2a3a35', { metalness: 0.5, roughness: 0.4 }), [0, 0.1, 0], { parent: grinder });
    add(cyl(0.26, 0.3, 24), M('#0a8a5f', { metalness: 0.3, roughness: 0.35 }), [0, 0.32, 0], { parent: grinder });
    add(cyl(0.04, 1.3, 8), M('#c9d2cf', { metalness: 0.8, roughness: 0.25 }), [0, 0.95, 0.4], { parent: grinder, rot: [0.6, 0, 0] });
    world.add(grinder);
    const dust = [];
    for (let i = 0; i < 18; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: radial([[0, 'rgba(255,255,255,.9)'], [1, 'rgba(255,255,255,0)']]), transparent: true, depthWrite: false, opacity: 0, color: '#d6d6d0' })); s.userData.ph = Math.random(); scene.add(s); dust.push(s); }
    // pour line + shine bar
    const pour = add(new THREE.BoxGeometry(0.06, 0.05, FD), glow('#3ff0b8', { transparent: true, opacity: 0 }), [0, G + 0.07, 0.11], { cast: false });
    const shineM = new THREE.MeshBasicMaterial({ map: tex(256, 8, (g, w) => { const l = g.createLinearGradient(0, 0, w, 0); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(0.5, 'rgba(255,255,255,.85)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, w, 8); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
    const shine = add(new THREE.PlaneGeometry(1.6, FD * 1.1), shineM, [0, G + 0.06, 0.11], { rot: [-Math.PI / 2, 0, 0.5], cast: false });
    const ch = chair(1.2, -1.2, -0.5); const pl = tree(-2.5, -1.9, 0.9);
    const left = -FW / 2 + 0.11, right = FW / 2 + 0.11;
    update = (t) => {
      // 1 grind (0–2.2)
      const g = P(t, 0.2, 2.2);
      grinder.visible = t < 2.4;
      const rows = 4, rr = g * rows, row = Math.floor(rr), fr = rr - row;
      const gx = left + 0.5 + (row % 2 ? 1 - fr : fr) * (FW - 1), gz = -FD / 2 + 0.6 + (row / (rows - 1)) * (FD - 1.2);
      grinder.position.set(gx, G, Math.min(gz, FD / 2 - 0.4));
      grinder.children[0].rotation.y += 0.6;
      base.material.color.setScalar(1 + g * 0.25);
      dust.forEach((s) => { const u = (s.userData.ph + t * 1.4) % 1; s.position.set(gx + Math.sin(u * 9 + s.userData.ph * 6) * 0.5, G + 0.2 + u * 0.8, grinder.position.z + Math.cos(u * 7) * 0.4); s.scale.setScalar(0.25 + u * 0.4); s.material.opacity = grinder.visible ? (1 - u) * 0.6 : 0; });
      // 2 primer (2.2–4.6)
      primerM.opacity = 0.75 * P(t, 2.3, 3.6) * (1 - P(t, 4.6, 5.0));
      // 3 zigzag pour sweep (4.6–7.4)
      const z = ease(P(t, 4.6, 7.2));
      const cx = left + z * FW;
      clip.constant = cx;
      zigF.visible = z > 0.001;
      pour.position.x = cx; pour.material.opacity = z > 0.01 && z < 0.995 ? 1 : 0;
      // 4 top coat gloss (7.4–10.5)
      const gl = P(t, 7.4, 8.6);
      zigM.clearcoat = gl; zigM.roughness = 0.18 - gl * 0.14;
      const sh = P(t, 7.6, 9.6);
      shine.position.x = left - 1 + sh * (FW + 2); shineM.opacity = sh > 0 && sh < 1 ? 0.9 : 0;
      ch.position.y = G + (1 - back(P(t, 8.2, 9.0))) * 3; ch.visible = t > 8.2;
      pl.visible = t > 8.5; pl.scale.setScalar(back(P(t, 8.5, 9.3)) || 0.001);
    };
  }

  if (kind === 'interior') {
    const R = room();
    const floorM = M('#d9c7ad', { roughness: 0.55 });
    add(new THREE.PlaneGeometry(R.w - 0.22, R.d - 0.22), floorM, [0.11, G + 0.02, 0.11], { rot: [-Math.PI / 2, 0, 0], cast: false });
    // 1 measure: tape line + pins
    const tape = add(new THREE.BoxGeometry(1, 0.03, 0.03), glow('#ffcf3f'), [0, G + 0.08, -R.d / 2 + 0.25], { cast: false });
    const pins = [-1, 1].map((sx) => add(new THREE.SphereGeometry(0.09, 16, 12), glow('#00a878'), [sx * (R.w / 2 - 0.5), G + 0.15, -R.d / 2 + 0.25], { cast: false }));
    // 2 samples
    const samples = ['#e9e1d3', '#b9894f', '#f1efeb'].map((c, i) => add(rbox(0.55, 0.06, 0.4, 0.02), M(c, { roughness: 0.4 }), [-1.2 + i * 0.7, G + 0.06, 1.4], { cast: true }));
    // 3 build: ceiling layers, fluted panels, marble sheet, sofa
    const ceilM = M('#ffffff', { roughness: 0.7 });
    const ceil1 = add(rbox(R.w - 0.5, 0.12, 1.0, 0.03), ceilM, [0.1, 0, -R.d / 2 + 0.6]);
    const ceil2 = add(rbox(1.0, 0.12, R.d - 1.6, 0.03), ceilM, [-R.w / 2 + 0.62, 0, 0.4]);
    const cove = [add(new THREE.BoxGeometry(R.w - 0.6, 0.03, 0.03), glow('#ffd9a0', { transparent: true, opacity: 0 }), [0.1, 0, -R.d / 2 + 1.12], { cast: false }),
      add(new THREE.BoxGeometry(0.03, 0.03, R.d - 1.7), glow('#ffd9a0', { transparent: true, opacity: 0 }), [-R.w / 2 + 1.14, 0, 0.4], { cast: false })];
    const fluteM = M('#b07a4f', { roughness: 0.55 });
    const flutes = [];
    for (let i = 0; i < 12; i++) flutes.push(add(rbox(0.16, 2.6, 0.12, 0.04), fluteM, [-2.6 + i * 0.2, 0, -R.d / 2 + 0.17]));
    const marble = tex(512, 512, (g, w, h) => {
      g.fillStyle = '#f3f1ee'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(${120 + Math.random() * 40},${110 + Math.random() * 30},${100 + Math.random() * 30},${0.15 + Math.random() * 0.35})`; g.lineWidth = 0.6 + Math.random() * 2.2; g.beginPath(); let x = Math.random() * w, y = 0; g.moveTo(x, y); while (y < h) { x += (Math.random() - 0.5) * 60; y += 30 + Math.random() * 40; g.lineTo(x, y); } g.stroke(); }
    });
    const marbleM = M('#ffffff', { map: marble, roughness: 0.2, metalness: 0.05, envMapIntensity: 1.3, transparent: true, opacity: 0 });
    const tv = add(new THREE.PlaneGeometry(2.6, 2.4), marbleM, [0.95, G + 1.45, -R.d / 2 + 0.13], { cast: false });
    const screen = add(rbox(1.5, 0.85, 0.06, 0.02), M('#141a19', { roughness: 0.2, metalness: 0.5 }), [0.95, G + 1.55, -R.d / 2 + 0.18]);
    const sofa = chair(0.6, 1.2, Math.PI, '#ece6dc');
    sofa.scale.set(1.7, 1, 1);
    const pend = add(new THREE.SphereGeometry(0.18, 24, 16), glow('#fff1d6', { transparent: true, opacity: 0.2 }), [0.6, G + 2.6, 0.9], { cast: false });
    const plant = tree(-2.4, 1.6, 0.85);
    const wall0 = new THREE.Color('#f7f5f1'), wall1 = new THREE.Color('#efe4d4');
    update = (t) => {
      const m = ease(P(t, 0.2, 1.8));
      const L = (R.w - 1) * m;
      tape.scale.x = Math.max(0.001, L); tape.position.x = -(R.w / 2 - 0.5) + L / 2; tape.visible = t < 2.4;
      pins.forEach((p, i) => { p.visible = t < 2.4 && (i === 0 || m > 0.98); });
      samples.forEach((s, i) => { const k = P(t, 2.3 + i * 0.25, 2.9 + i * 0.25); s.visible = t > 2.3 && t < 4.8; s.position.y = G + 0.06 + (1 - back(k)) * 1.5; });
      const c = back(P(t, 4.6, 5.4));
      ceil1.position.y = ceil2.position.y = G + 2.9 + (1 - c) * 2.4;
      ceil1.visible = ceil2.visible = t > 4.55;
      cove.forEach((cv) => { cv.position.y = ceil1.position.y - 0.08; });
      flutes.forEach((f, i) => { const k = back(P(t, 5.0 + i * 0.06, 5.6 + i * 0.06)); f.position.y = G + 1.3 - (1 - k) * 3; f.visible = k > 0; });
      marbleM.opacity = P(t, 5.8, 6.6); screen.visible = t > 6.4;
      sofa.visible = t > 6.6; sofa.position.y = G + (1 - back(P(t, 6.6, 7.3))) * 3;
      plant.visible = t > 6.9; plant.scale.setScalar(back(P(t, 6.9, 7.5)) || 0.001);
      const on = P(t, 7.5, 8.4);
      cove.forEach((cv) => { cv.material.opacity = on; });
      pend.material.opacity = 0.2 + on * 0.8;
      wallM.color.copy(wall0).lerp(wall1, on);
    };
    CAM = { r: 15, y: 8.6, a: 0.55, tx: 0, ty: 1.3, tz: 0 };
  }

  if (kind === 'maint') {
    const R = room(6.6, 5.2, 3.2);
    add(new THREE.PlaneGeometry(R.w - 0.22, R.d - 0.22), M('#e6e1d8', { roughness: 0.7 }), [0.11, G + 0.02, 0.11], { rot: [-Math.PI / 2, 0, 0], cast: false });
    // pipe with leak (left wall)
    const pipeM = M('#c98a55', { metalness: 0.8, roughness: 0.3 });
    add(cyl(0.07, 2.6), pipeM, [-R.w / 2 + 0.25, G + 1.6, -0.2]);
    add(cyl(0.07, 1.4), pipeM, [-R.w / 2 + 0.25 + 0.7, G + 0.35, -0.2], { rot: [0, 0, Math.PI / 2] });
    const joint = add(cyl(0.11, 0.18), M('#9b6a40', { metalness: 0.8, roughness: 0.35 }), [-R.w / 2 + 0.25, G + 1.2, -0.2]);
    const drops = []; for (let i = 0; i < 5; i++) { const d = add(new THREE.SphereGeometry(0.05, 12, 8), M('#4fb6ff', { roughness: 0.1, transparent: true, opacity: 0.9 }), [joint.position.x + 0.12, 0, -0.2], { cast: false }); d.userData.ph = i / 5; drops.push(d); }
    const puddle = add(new THREE.CircleGeometry(0.45, 24), M('#7cc6ff', { roughness: 0.05, transparent: true, opacity: 0.6 }), [joint.position.x + 0.3, G + 0.03, -0.1], { rot: [-Math.PI / 2, 0, 0], cast: false });
    // AC unit on back wall
    const ac = add(rbox(1.5, 0.45, 0.32, 0.06), M('#f6f8f7', { roughness: 0.3, metalness: 0.2 }), [1.4, G + 2.55, -R.d / 2 + 0.28]);
    const acVent = add(new THREE.BoxGeometry(1.3, 0.05, 0.05), M('#26332f'), [1.4, G + 2.38, -R.d / 2 + 0.45]);
    const breeze = []; for (let i = 0; i < 6; i++) { const b = add(new THREE.BoxGeometry(0.9, 0.015, 0.015), glow('#8fe7ff', { transparent: true, opacity: 0 }), [1.4, G + 2.25, -R.d / 2 + 0.6], { cast: false }); b.userData.ph = i / 6; breeze.push(b); }
    // ceiling bulb
    const bulbM = glow('#555c5a');
    const bulb = add(new THREE.SphereGeometry(0.16, 20, 14), bulbM, [-0.4, G + 2.7, 0.2], { cast: false });
    add(cyl(0.015, 0.4, 6), M('#26332f'), [-0.4, G + 2.98, 0.2]);
    const bulbLight = new THREE.PointLight('#ffd9a0', 0, 6); bulbLight.position.copy(bulb.position); scene.add(bulbLight);
    // wall crack + paint
    const crack = add(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshBasicMaterial({ map: tex(256, 256, (g) => { g.strokeStyle = '#4a4a46'; g.lineWidth = 4; g.beginPath(); g.moveTo(40, 30); g.lineTo(110, 110); g.lineTo(90, 150); g.lineTo(180, 230); g.stroke(); g.lineWidth = 2; g.beginPath(); g.moveTo(110, 110); g.lineTo(170, 90); g.stroke(); }), transparent: true, opacity: 1, depthWrite: false }), [-0.9, G + 1.5, -R.d / 2 + 0.12], { cast: false });
    const paint = add(new THREE.PlaneGeometry(1.4, 1.4), M('#e8f5ee', { roughness: 0.8 }), [-0.9, G + 1.5, -R.d / 2 + 0.125], { cast: false });
    const roller = new THREE.Group();
    add(cyl(0.1, 0.6, 16), M('#0a8a5f'), [0, 0, 0], { parent: roller, rot: [0, 0, Math.PI / 2] });
    add(cyl(0.025, 0.7, 8), M('#26332f'), [0, -0.35, 0.05], { parent: roller });
    world.add(roller);
    // markers: red → green
    const spots = [[joint.position.x + 0.3, G + 1.9, -0.2], [1.4, G + 3.2, -R.d / 2 + 0.4], [-0.4, G + 3.25, 0.2], [-0.9, G + 2.5, -R.d / 2 + 0.3]];
    const red = new THREE.Color('#ff5a4f'), amber = new THREE.Color('#ffb02e'), green = new THREE.Color('#00c389');
    const marks = spots.map((p) => { const m = add(new THREE.SphereGeometry(0.16, 20, 14), glow('#ff5a4f'), p, { cast: false }); m.userData.y = p[1]; return m; });
    const scanM = new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(0,0,0,0)'], [0.66, 'rgba(0,0,0,0)'], [0.74, 'rgba(0,200,140,.95)'], [0.86, 'rgba(0,200,140,.2)'], [1, 'rgba(0,200,140,0)']]), transparent: true, depthWrite: false, toneMapped: false });
    const scan = add(new THREE.PlaneGeometry(2.2, 2.2), scanM, [0, G + 0.05, 0], { rot: [-Math.PI / 2, 0, 0], cast: false });
    const wrench = new THREE.Group();
    add(rbox(0.12, 0.7, 0.06, 0.03), M('#c9d2cf', { metalness: 0.9, roughness: 0.25 }), [0, -0.35, 0], { parent: wrench });
    add(new THREE.TorusGeometry(0.12, 0.04, 8, 16, Math.PI * 1.4), M('#c9d2cf', { metalness: 0.9, roughness: 0.25 }), [0, 0.05, 0], { parent: wrench });
    world.add(wrench);
    tree(2.3, 1.6, 0.85);
    update = (t) => {
      // 1 inspection: scan ring visits each problem
      const s = P(t, 0.2, 2.2);
      scan.visible = t < 2.4;
      const si = Math.min(3, Math.floor(s * 4)), sp = spots[si];
      scan.position.x += ((sp[0]) - scan.position.x) * 0.15; scan.position.z += ((sp[2] + 0.6) - scan.position.z) * 0.15;
      scan.scale.setScalar(1 + Math.sin(t * 6) * 0.06);
      // problems live until fixed
      const fixPipe = P(t, 4.8, 5.6), fixLight = P(t, 5.6, 6.2), fixAC = P(t, 6.0, 6.6), fixWall = P(t, 6.2, 7.3);
      drops.forEach((d) => { const u = (d.userData.ph + t * 0.9) % 1; d.position.y = joint.position.y - 0.1 - u * 1.05; d.visible = fixPipe < 1; d.material.opacity = 0.9 * (1 - u * 0.4); });
      puddle.material.opacity = 0.6 * (1 - fixPipe); puddle.scale.setScalar(0.7 + Math.min(1, t / 4) * 0.5);
      const flick = fixLight >= 1 ? 1 : (Math.sin(t * 23) > 0.6 ? 0.25 : 0);
      bulbM.color.set(flick > 0.5 ? '#fff1c9' : flick > 0 ? '#8a8f8d' : '#555c5a');
      bulbLight.intensity = fixLight >= 1 ? 6 : flick * 3;
      breeze.forEach((b) => { const u = (b.userData.ph + t * 0.8) % 1; b.position.set(1.4, G + 2.25 - u * 0.9, -R.d / 2 + 0.6 + u * 1.2); b.material.opacity = fixAC * (1 - u) * 0.8; });
      // paint roller sweeps over the crack
      roller.visible = t > 6.1 && t < 7.6;
      roller.position.set(-0.9, G + 2.1 - Math.abs(Math.sin(fixWall * Math.PI * 2.2)) * 1.2, -R.d / 2 + 0.32);
      paint.scale.set(1, Math.max(0.001, fixWall), 1); paint.position.y = G + 1.5 + (1 - fixWall) * 0.7;
      // wrench turns at the joint
      wrench.visible = t > 4.6 && t < 5.9;
      wrench.position.set(joint.position.x + 0.32, joint.position.y + 0.05, -0.05);
      wrench.rotation.z = Math.sin(P(t, 4.6, 5.8) * Math.PI * 3) * 0.6;
      // 2 plan: markers pop red → amber; 4 check: green
      const pop = P(t, 2.3, 3.0);
      marks.forEach((m, i) => {
        const k = back(P(t, 2.3 + i * 0.12, 2.9 + i * 0.12));
        m.visible = t > 2.3; m.scale.setScalar(Math.max(0.001, k));
        m.position.y = m.userData.y + Math.sin(t * 3 + i) * 0.05;
        const fixed = [fixPipe, fixAC, fixLight, fixWall][i] >= 1;
        m.material.color.copy(red).lerp(amber, P(t, 3.6, 4.4)).lerp(green, fixed ? 1 : 0);
      });
      void pop; void acVent; void ac;
    };
    CAM = { r: 15, y: 8.8, a: 0.5, tx: 0, ty: 1.4, tz: 0 };
  }

  /* ---------- size ---------- */
  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 1 ? 38 : 30;
    camera.updateProjectionMatrix();
  }
  resize();
  new ResizeObserver(resize).observe(host);

  /* ---------- loop ---------- */
  let running = false, raf = 0, T = 0, last = 0, intro = 0, step = -1;
  const look = { x: 0, y: 0 }, lookT = { x: 0, y: 0 };
  if (window.matchMedia('(pointer: fine)').matches) {
    host.addEventListener('pointermove', (e) => { const r = host.getBoundingClientRect(); lookT.x = (e.clientX - r.left) / r.width - 0.5; lookT.y = (e.clientY - r.top) / r.height - 0.5; });
    host.addEventListener('pointerleave', () => { lookT.x = lookT.y = 0; });
  }
  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    T = reduce ? LOOP - 0.5 : (T + dt) % LOOP;
    intro = Math.min(1, intro + dt / 1.4);
    update(T);
    const s = STEPS.filter((x) => T >= x).length - 1;
    if (s !== step) { step = s; chips.forEach((c, i) => { c.classList.toggle('is-on', i === s); c.classList.toggle('is-done', i < s); }); }
    look.x += (lookT.x - look.x) * 0.06; look.y += (lookT.y - look.y) * 0.06;
    const fit = camera.aspect < 1.15 ? 1.26 : 1.04, k = ease(intro), r = CAM.r * fit * (1.5 - 0.5 * k), a = CAM.a + (1 - k) * 0.9 + Math.sin(now / 5200) * 0.08 + look.x * 0.25;
    camera.position.set(Math.sin(a) * r, CAM.y * fit * (1.3 - 0.3 * k) - look.y * 0.8, Math.cos(a) * r);
    camera.lookAt(CAM.tx, CAM.ty, CAM.tz);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  new IntersectionObserver((es) => {
    running = es[0].isIntersecting;
    cancelAnimationFrame(raf);
    if (running) { last = 0; host.classList.add('is-3d'); canvas.style.opacity = '1'; raf = requestAnimationFrame(frame); }
  }, { threshold: 0.05 }).observe(host);
}
