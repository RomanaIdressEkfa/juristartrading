/* ======================================================================
   Juri Star Trading — "Water Comfort Systems" live 3D stage (Three.js)
   A modern villa on a floating plinth. The scene plays the three systems:
   1. central water heaters on the roof: hot water flows down to the taps,
      steam rises and the bathroom glows warm,
   2. the tank chiller: the fan spins up, the tank water turns cool blue
      and frost sparkles around the loop,
   3. the booster pump set: pressure climbs the riser and every floor
      lights up one by one.
   Driven by the step list in main.js through the `wc:stage` event.
   ====================================================================== */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const box = document.querySelector('[data-wc]');
const host = box && box.querySelector('[data-w3d]');
const canvas = host && host.querySelector('canvas');

function webgl() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { return false; }
}
if (host && canvas && webgl()) init();

function init() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ar = document.documentElement.lang === 'ar';

  /* ---------- tiny tween engine (no GSAP dependency) ---------- */
  const tweens = [];
  const ease = {
    out: (k) => 1 - Math.pow(1 - k, 3),
    inOut: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
    back: (k) => { const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); },
  };
  const tween = (obj, to, dur = 0.8, delay = 0, e = ease.out, group = 'x') => {
    const t = { obj, to, dur: reduce ? 0.001 : dur, delay: reduce ? 0 : delay, e, group, t: 0, from: null };
    tweens.push(t);
    return t;
  };
  const killGroup = (g) => { for (let i = tweens.length - 1; i >= 0; i--) if (tweens[i].group === g) tweens.splice(i, 1); };
  function runTweens(dt) {
    for (let i = tweens.length - 1; i >= 0; i--) {
      const t = tweens[i];
      t.t += dt;
      if (t.t < t.delay) continue;
      if (!t.from) { t.from = {}; for (const k in t.to) t.from[k] = t.obj[k]; }
      const k = Math.min(1, (t.t - t.delay) / t.dur), v = t.e(k);
      for (const p in t.to) t.obj[p] = t.from[p] + (t.to[p] - t.from[p]) * v;
      if (k >= 1) tweens.splice(i, 1);
    }
  }

  /* ---------- renderer / scene / camera ---------- */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, innerWidth < 700 ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 140);
  const CAMS = [
    { x: -12.5, y: 13.5, z: 19.5, tx: -1.0, ty: 2.7, tz: -0.4 },  // heaters on the roof
    { x: 11.5, y: 12.5, z: 20.0, tx: 0.8, ty: 2.5, tz: -0.6 },    // chiller on the terrace
    { x: 17.0, y: 9.5, z: 16.5, tx: 1.6, ty: 2.3, tz: -0.6 },     // pump set beside the villa
  ];
  const cam = { ...CAMS[0] };

  /* ---------- helpers ---------- */
  const toTex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const radial = (stops, size = 256) => {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    stops.forEach(([o, col]) => grd.addColorStop(o, col));
    g.fillStyle = grd;
    g.fillRect(0, 0, size, size);
    return toTex(c);
  };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const walnut = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#7a5434';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 60; i++) {
      g.strokeStyle = `rgba(40,22,8,${rnd(0.1, 0.3)})`;
      g.lineWidth = rnd(0.5, 2);
      g.beginPath();
      const x = rnd(0, 256);
      g.moveTo(x, 0);
      g.bezierCurveTo(x + rnd(-8, 8), 80, x + rnd(-8, 8), 170, x + rnd(-5, 5), 256);
      g.stroke();
    }
    return toTex(c);
  })();
  const dotTex = radial([[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,.8)'], [1, 'rgba(255,255,255,0)']], 64);
  const softTex = radial([[0, 'rgba(255,255,255,.9)'], [0.5, 'rgba(255,255,255,.35)'], [1, 'rgba(255,255,255,0)']], 128);

  /* ---------- materials ---------- */
  const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, envMapIntensity: 0.6, ...o });
  const glow = (color, o = {}) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...o });
  const mat = {
    plinth: M('#063d32', { roughness: 0.32, metalness: 0.45, envMapIntensity: 1 }),
    rim: glow('#3ff0b8'),
    deck: M('#eef4f1', { roughness: 0.85 }),
    lawn: M('#8cb986', { roughness: 1 }),
    wall: M('#fbfaf7', { roughness: 0.75 }),
    slab: M('#e4e1da', { roughness: 0.6 }),
    frame: M('#1b2b27', { roughness: 0.3, metalness: 0.6 }),
    wood: M('#ffffff', { map: walnut, roughness: 0.55 }),
    stone: M('#d9dedb', { roughness: 0.9 }),
    water: M('#46c9c0', { roughness: 0.05, metalness: 0.1, emissive: '#0aa294', emissiveIntensity: 0.35, envMapIntensity: 1.5 }),
    trunk: M('#6b5038', { roughness: 0.9 }),
    leaf: M('#6fa36a', { roughness: 0.8, flatShading: true }),
    leaf2: M('#5a9058', { roughness: 0.8, flatShading: true }),
    tank: M('#f4f6f5', { roughness: 0.25, metalness: 0.35, envMapIntensity: 1.3 }),
    steel: M('#c9d2cf', { roughness: 0.22, metalness: 0.85, envMapIntensity: 1.4 }),
    filter: M('#1f6fd6', { roughness: 0.3, metalness: 0.2, envMapIntensity: 1.2 }),
    cap: M('#1b2b27', { roughness: 0.4, metalness: 0.4 }),
    motor: M('#0a8a5f', { roughness: 0.35, metalness: 0.4, envMapIntensity: 1.2 }),
    copper: M('#c98a55', { roughness: 0.3, metalness: 0.85, envMapIntensity: 1.3 }),
    pvc: M('#e9efec', { roughness: 0.4, metalness: 0.1 }),
    glassTank: new THREE.MeshPhysicalMaterial({ color: '#dff6ff', transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0, transmission: 0, clearcoat: 1, envMapIntensity: 1.6, depthWrite: false }),
    tankWater: M('#6fc8ff', { roughness: 0.1, metalness: 0.05, emissive: '#2a8fd6', emissiveIntensity: 0.15, transparent: true, opacity: 0.88 }),
    unit: M('#f6f8f7', { roughness: 0.35, metalness: 0.2, envMapIntensity: 1.2 }),
    grille: M('#26332f', { roughness: 0.5, metalness: 0.5 }),
    blade: M('#9aa5a1', { roughness: 0.3, metalness: 0.7 }),
    screen: glow('#38e3b0'),
  };
  const winMat = () => M('#bfe3f2', { emissive: '#ffffff', emissiveIntensity: 0.0, roughness: 0.08, metalness: 0.4, envMapIntensity: 1.4 });

  /* ---------- builders ---------- */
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
  const rbox = (w, h, d, r = 0.06) => new RoundedBoxGeometry(w, h, d, 3, r);
  const cyl = (r, h, s = 24) => new THREE.CylinderGeometry(r, r, h, s);
  const G = 0.12;

  /* ---------- plinth ---------- */
  add(rbox(14, 0.6, 11, 0.28), mat.plinth, [0, -0.3, 0.5], { cast: false });
  add(rbox(14.08, 0.035, 11.08, 0.015), mat.rim, [0, -0.05, 0.5], { cast: false, receive: false });
  add(rbox(13.5, 0.14, 10.5, 0.06), mat.deck, [0, 0.05, 0.5], { cast: false });
  add(rbox(5.4, 0.06, 4.0, 0.03), mat.lawn, [-3.7, G + 0.03, 3.5], { cast: false });
  for (let i = 0; i < 4; i++) add(rbox(1.2, 0.04, 0.6, 0.03), mat.stone, [-0.2, G + 0.02, 1.2 + i * 1.05], { cast: false });
  add(rbox(4.4, 0.18, 3.2, 0.05), mat.wall, [3.2, G + 0.09, 3.5], { cast: false });
  add(new THREE.BoxGeometry(3.9, 0.04, 2.7), mat.water, [3.2, G + 0.19, 3.5], { cast: false });

  /* ---------- villa ---------- */
  // ground floor: x -4.4..3.6, front face z = -0.2 ; upper floor: x -4.5..1.1, front face z = 0.2
  add(rbox(8, 2.6, 4, 0.05), mat.wall, [-0.4, G + 1.3, -2.2]);
  add(rbox(8.4, 0.18, 4.4, 0.04), mat.slab, [-0.4, G + 2.69, -2.2]);
  add(rbox(5.6, 2.1, 4.4, 0.05), mat.wall, [-1.7, G + 3.83, -2.0]);
  add(rbox(6.0, 0.2, 4.8, 0.04), mat.slab, [-1.7, G + 4.98, -2.0]);
  for (let i = 0; i < 9; i++) add(cyl(0.045, 2.3, 10), mat.wood, [1.75 + i * 0.2, G + 1.25, -0.14]);
  const ROOF = G + 5.08, TERR = G + 2.78;

  const windows = [];
  const makeWindow = (L, R, B, T, zf, divs) => {
    const w = R - L, h = T - B, cx = (L + R) / 2, cy = (B + T) / 2;
    const m = winMat();
    add(new THREE.PlaneGeometry(w, h), m, [cx, cy, zf + 0.015], { cast: false });
    const bar = (bw, bh, x, y) => add(new THREE.BoxGeometry(bw, bh, 0.1), mat.frame, [x, y, zf + 0.05]);
    bar(w + 0.1, 0.09, cx, B); bar(w + 0.1, 0.09, cx, T); bar(0.09, h, L, cy); bar(0.09, h, R, cy);
    for (let i = 1; i < divs; i++) bar(0.06, h, L + (i * w) / divs, cy);
    windows.push({ m, glowOn: { v: 0 } });
    return m;
  };
  makeWindow(-3.8, 1.2, G + 0.35, G + 2.3, -0.2, 3); // ground floor  (0)
  makeWindow(-4.1, 0.7, G + 3.1, G + 4.5, 0.2, 4);   // upper floor   (1)

  // low-poly trees
  const tree = (x, z, s) => {
    const t = new THREE.Group();
    add(new THREE.CylinderGeometry(0.06 * s, 0.09 * s, 1.4 * s, 8), mat.trunk, [0, 0.7 * s, 0], { parent: t });
    add(new THREE.IcosahedronGeometry(0.75 * s, 1), mat.leaf, [0, 1.75 * s, 0], { parent: t });
    add(new THREE.IcosahedronGeometry(0.55 * s, 1), mat.leaf2, [0.35 * s, 1.45 * s, 0.2 * s], { parent: t });
    add(new THREE.IcosahedronGeometry(0.5 * s, 1), mat.leaf2, [-0.3 * s, 2.15 * s, -0.1 * s], { parent: t });
    t.position.set(x, G, z);
    world.add(t);
  };
  tree(-6.0, -1.0, 1.15);
  tree(-5.6, 2.2, 0.75);
  tree(6.2, 4.7, 0.7);

  /* ---------- 1. heaters on the main roof ---------- */
  const heaterG = new THREE.Group();
  heaterG.position.set(-2.6, ROOF, -2.4);
  world.add(heaterG);
  add(rbox(3.2, 0.12, 1.5, 0.05), mat.slab, [0, 0.06, 0], { parent: heaterG });
  [-1.0, -0.2].forEach((x) => {
    add(cyl(0.34, 1.55, 32), mat.tank, [x, 0.9, 0], { parent: heaterG });
    add(new THREE.SphereGeometry(0.34, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat.tank, [x, 1.675, 0], { parent: heaterG });
    add(cyl(0.05, 0.25), mat.copper, [x, 1.95, 0], { parent: heaterG });
    add(rbox(0.16, 0.22, 0.04, 0.02), mat.cap, [x, 1.1, 0.34], { parent: heaterG });
  });
  add(cyl(0.17, 1.15, 24), mat.filter, [0.6, 0.72, 0], { parent: heaterG });
  add(cyl(0.12, 0.18, 16), mat.cap, [0.6, 1.38, 0], { parent: heaterG });
  add(cyl(0.12, 0.3, 16), mat.motor, [1.15, 0.3, 0.1], { parent: heaterG, rot: [0, 0, Math.PI / 2] });
  add(new THREE.TorusGeometry(0.55, 0.035, 8, 40, Math.PI), mat.copper, [-0.6, 1.95, 0], { parent: heaterG });
  const heaterLed = add(new THREE.SphereGeometry(0.05, 12, 12), glow('#ff9a3c'), [-1.0, 1.1, 0.37], { parent: heaterG, cast: false });

  // hot-water pipe: from the tanks, over the parapet, down the facade into the house
  const hotPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-3.6, ROOF + 0.2, -2.0),
    new THREE.Vector3(-4.3, ROOF + 0.2, -0.6),
    new THREE.Vector3(-4.62, ROOF - 0.4, 0.28),
    new THREE.Vector3(-4.62, G + 2.85, 0.28),
    new THREE.Vector3(-4.52, G + 2.4, -0.1),
    new THREE.Vector3(-4.0, G + 1.7, -0.1),
  ], false, 'catmullrom', 0.2);
  add(new THREE.TubeGeometry(hotPath, 80, 0.06, 10, false), mat.copper, [0, 0, 0]);

  /* ---------- 2. chiller on the terrace ---------- */
  const chillG = new THREE.Group();
  chillG.position.set(2.35, TERR, -2.2);
  world.add(chillG);
  add(rbox(2.6, 0.1, 2.6, 0.04), mat.slab, [0, 0.05, 0], { parent: chillG });
  add(rbox(1.3, 1.1, 1.2, 0.06), mat.glassTank, [-0.45, 0.68, -0.5], { parent: chillG, cast: false });
  const tw = add(new THREE.BoxGeometry(1.18, 0.82, 1.08), mat.tankWater, [-0.45, 0.55, -0.5], { parent: chillG, cast: false });
  tw.scale.y = 0.9;
  add(rbox(1.36, 0.08, 1.26, 0.03), mat.steel, [-0.45, 1.25, -0.5], { parent: chillG });
  const unitG = new THREE.Group();
  unitG.position.set(0.55, 0.55, 0.55);
  chillG.add(unitG);
  add(rbox(1.15, 0.95, 0.6, 0.06), mat.unit, [0, 0, 0], { parent: unitG });
  add(new THREE.TorusGeometry(0.31, 0.03, 8, 40), mat.grille, [-0.12, 0, 0.31], { parent: unitG });
  const fan = new THREE.Group();
  fan.position.set(-0.12, 0, 0.3);
  unitG.add(fan);
  for (let i = 0; i < 4; i++) {
    const b = add(new THREE.BoxGeometry(0.1, 0.27, 0.02), mat.blade, [0, 0.14, 0], { parent: new THREE.Group(), cast: false });
    const p = b.parent;
    p.rotation.z = (i * Math.PI) / 2;
    b.rotation.y = 0.5;
    fan.add(p);
  }
  add(cyl(0.05, 0.05, 12), mat.grille, [0, 0, 0.02], { parent: fan, rot: [Math.PI / 2, 0, 0] });
  const chillScreen = add(new THREE.PlaneGeometry(0.16, 0.09), mat.screen, [0.38, 0.22, 0.305], { parent: unitG, cast: false });
  const coolPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.2, 0.45, 0.55), new THREE.Vector3(0.05, 0.3, 0.1), new THREE.Vector3(-0.4, 0.25, 0.15),
    new THREE.Vector3(-0.6, 0.35, 0.12), new THREE.Vector3(-0.45, 0.85, 0.12), new THREE.Vector3(0.0, 1.0, 0.25),
    new THREE.Vector3(0.45, 0.85, 0.5),
  ].map((v) => v.add(chillG.position)), true, 'catmullrom', 0.3);
  add(new THREE.TubeGeometry(coolPath, 90, 0.045, 10, true), mat.pvc, [0, 0, 0]);

  /* ---------- 3. booster pump set beside the villa ---------- */
  const pumpG = new THREE.Group();
  pumpG.position.set(5.0, G, -1.6);
  world.add(pumpG);
  add(rbox(2.2, 0.14, 1.3, 0.04), mat.slab, [0, 0.07, 0], { parent: pumpG });
  [-0.55, 0.0].forEach((x) => {
    add(cyl(0.17, 0.9, 24), mat.steel, [x, 0.6, 0], { parent: pumpG });
    add(cyl(0.19, 0.38, 24), mat.motor, [x, 1.22, 0], { parent: pumpG });
    add(cyl(0.12, 0.08, 16), mat.cap, [x, 1.45, 0], { parent: pumpG });
  });
  add(rbox(1.0, 0.12, 0.14, 0.04), mat.steel, [-0.28, 0.3, 0.3], { parent: pumpG });
  add(cyl(0.26, 0.6, 28), mat.tank, [0.7, 0.55, 0.05], { parent: pumpG });
  add(new THREE.SphereGeometry(0.26, 28, 14), mat.tank, [0.7, 0.85, 0.05], { parent: pumpG });
  add(new THREE.SphereGeometry(0.26, 28, 14), mat.tank, [0.7, 0.25, 0.05], { parent: pumpG });
  const panel = add(rbox(0.45, 0.6, 0.14, 0.03), mat.unit, [-0.3, 1.05, -0.48], { parent: pumpG });
  const pumpScreen = add(new THREE.PlaneGeometry(0.22, 0.12), mat.screen.clone(), [-0.3, 1.15, -0.405], { parent: pumpG, cast: false });
  void panel;
  // riser: from the pump set up the side wall to the terrace and the roof
  const riserPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(5.0, G + 0.9, -1.6),
    new THREE.Vector3(4.2, G + 0.9, -1.6),
    new THREE.Vector3(3.72, G + 1.2, -1.6),
    new THREE.Vector3(3.72, TERR - 0.1, -1.6),
    new THREE.Vector3(3.72, TERR + 0.3, -1.0),
    new THREE.Vector3(1.3, TERR + 0.3, -0.5),
    new THREE.Vector3(1.22, ROOF - 0.3, -0.5),
    new THREE.Vector3(0.6, ROOF + 0.25, -1.0),
  ], false, 'catmullrom', 0.15);
  add(new THREE.TubeGeometry(riserPath, 120, 0.06, 10, false), mat.pvc, [0, 0, 0]);

  /* ---------- light ---------- */
  scene.add(new THREE.HemisphereLight('#e6fff4', '#16352d', 0.8));
  const fill = new THREE.DirectionalLight('#d6f2ff', 0.55);
  fill.position.set(-10, 6, 8);
  scene.add(fill);
  const sun = new THREE.DirectionalLight('#fff0d6', 2.4);
  sun.position.set(-6, 16, 12);
  sun.target.position.set(0, 0, -1);
  sun.castShadow = true;
  const sm = innerWidth < 700 ? 1024 : 2048;
  sun.shadow.mapSize.set(sm, sm);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 50 });
  sun.shadow.bias = -0.0008;
  sun.shadow.radius = 4;
  scene.add(sun, sun.target);
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(20, 16), new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(0,24,16,.5)'], [0.6, 'rgba(0,24,16,.18)'], [1, 'rgba(0,24,16,0)']]), transparent: true, depthWrite: false }));
  contact.rotation.x = -Math.PI / 2;
  contact.position.set(0, -0.75, 0.6);
  scene.add(contact);

  /* ---------- flow particles ---------- */
  function flow(curve, n, colA, colB, size, loop) {
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.PointsMaterial({ map: dotTex, size, vertexColors: true, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, opacity: 0 });
    const pts = new THREE.Points(geo, m);
    pts.renderOrder = 5;
    scene.add(pts);
    const ph = Array.from({ length: n }, (_, i) => i / n + rnd(-0.01, 0.01));
    const a = new THREE.Color(colA), b = new THREE.Color(colB), c = new THREE.Color(), v = new THREE.Vector3();
    return {
      on: { v: 0 }, speed: 0.22,
      update(t) {
        m.opacity = this.on.v;
        pts.visible = this.on.v > 0.01;
        if (!pts.visible) return;
        for (let i = 0; i < n; i++) {
          let u = (ph[i] + t * this.speed) % 1;
          if (!loop) u = u * 0.999;
          curve.getPointAt(u, v);
          pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z;
          c.copy(a).lerp(b, loop ? 0.5 + 0.5 * Math.sin((u + t * 0.1) * Math.PI * 2) : u);
          col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
        }
        geo.attributes.position.needsUpdate = true;
        geo.attributes.color.needsUpdate = true;
      },
    };
  }
  const hotFlow = flow(hotPath, 46, '#ffb347', '#ff4d12', 0.3, false);
  const coolFlow = flow(coolPath, 40, '#4fc3ff', '#1f6bff', 0.24, true);
  const riseFlow = flow(riserPath, 56, '#19d3a0', '#00936a', 0.28, false);
  hotFlow.speed = 0.32; coolFlow.speed = 0.26; riseFlow.speed = 0.38;

  // steam above the heaters
  const steam = [];  // soft white puffs
  for (let i = 0; i < 10; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, transparent: true, depthWrite: false, opacity: 0, color: '#ffd9b0' }));
    s.userData = { x: -3.6 + rnd(-0.4, 0.8), z: -2.4 + rnd(-0.2, 0.2), ph: Math.random(), sp: rnd(0.25, 0.4) };
    scene.add(s);
    steam.push(s);
  }
  const steamOn = { v: 0 };

  // frost sparkles around the chiller
  const frost = [];
  for (let i = 0; i < 14; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, transparent: true, depthWrite: false, toneMapped: false, color: '#5cc8ff', opacity: 0 }));
    s.userData = { x: chillG.position.x + rnd(-1.1, 1.1), y: TERR + rnd(0.2, 1.6), z: chillG.position.z + rnd(-1.0, 1.2), ph: Math.random() };
    scene.add(s);
    frost.push(s);
  }
  const frostOn = { v: 0 };

  // focus ring under the active system
  const ringMat = new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(0,0,0,0)'], [0.62, 'rgba(0,0,0,0)'], [0.7, 'rgba(0,190,130,.95)'], [0.8, 'rgba(0,190,130,.25)'], [1, 'rgba(0,190,130,0)']], 256), transparent: true, depthWrite: false, toneMapped: false });
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.renderOrder = 4;
  scene.add(ring);
  const RINGS = [
    { x: -2.6, y: ROOF + 0.14, z: -2.4, s: 4.2 },
    { x: 2.35, y: TERR + 0.12, z: -2.2, s: 3.6 },
    { x: 5.0, y: G + 0.16, z: -1.6, s: 3.2 },
  ];
  const ringS = { x: RINGS[0].x, y: RINGS[0].y, z: RINGS[0].z, s: 0.01, o: 0 };

  const groups = [heaterG, chillG, pumpG];
  const fanSpin = { v: 0.6 };
  const waterCool = { v: 0 };
  const pumpBeat = { v: 0 };

  /* ---------- step callouts: numbered labels pinned to the 3D parts (decorative, aria-hidden) ---------- */
  const V = (g, x, y, z) => new THREE.Vector3(x, y, z).add(g.position);
  const T = (en, arT) => (ar ? arT : en);
  const TAGS = [
    [[V(heaterG, 0.75, 1.45, 0.2), T('Filter cleans the water', 'فلتر ينقّي المياه')],
     [V(heaterG, -1.1, 3.0, 0), T('Heater warms to 60°C', 'السخان يسخّن حتى 60°م')],
     [hotPath.getPointAt(1), T('Hot water to every tap', 'ماء ساخن لكل حنفية')]],
    [[V(chillG, -0.45, 1.45, -0.5), T('Roof tank water 35°C', 'مياه الخزان 35°م')],
     [V(chillG, 0.55, 1.15, 0.55), T('Chiller cools the loop', 'المبرد يبرّد الدورة')],
     [V(chillG, -0.2, 0.2, 1.3), T('Cool 22°C water to taps', 'مياه باردة 22°م للحنفيات')]],
    [[V(pumpG, 0.7, 1.25, 0.05), T('Pressure tank', 'خزان الضغط')],
     [V(pumpG, -0.28, 1.75, 0), T('Twin booster pumps', 'مضختان معززتان')],
     [riserPath.getPointAt(1), T('Steady pressure on every floor', 'ضغط ثابت في كل طابق')]],
  ];
  const tagLayer = document.createElement('div');
  tagLayer.className = 'w3d-tags';
  tagLayer.setAttribute('aria-hidden', 'true');
  host.appendChild(tagLayer);
  const tagEls = TAGS.map((set) => set.map(([, label], i) => {
    const el = document.createElement('span');
    el.className = 'w3d-tag';
    el.innerHTML = `<i>${i + 1}</i><b>${label}</b>`;
    tagLayer.appendChild(el);
    return el;
  }));
  let tagTimers = [];
  function showTags(a, first) {
    tagTimers.forEach(clearTimeout);
    tagTimers = [];
    tagEls.flat().forEach((el) => el.classList.remove('is-on'));
    tagEls[a].forEach((el, i) => tagTimers.push(setTimeout(() => el.classList.add('is-on'), reduce ? 0 : (first ? 300 : 650) + i * 380)));
  }
  const pv = new THREE.Vector3();
  function placeTags() {
    const w = host.clientWidth, h = host.clientHeight;
    TAGS.forEach((set, a) => set.forEach(([p], i) => {
      const el = tagEls[a][i];
      if (a !== act) return;
      pv.copy(p).project(camera);
      const x = Math.max(8, Math.min(w - 8, (pv.x + 1) / 2 * w)), y = Math.max(8, Math.min(h - 8, (1 - pv.y) / 2 * h));
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      el.classList.toggle('is-flip', x > w * 0.62);
    }));
  }

  /* ---------- acts ---------- */
  function play(a, first) {
    killGroup('act');
    // focus ring
    const R = RINGS[a];
    tween(ringS, { s: 0.01, o: 0 }, 0.25, 0, ease.out, 'act');
    tween(ringS, { x: R.x, y: R.y, z: R.z }, 0.01, 0.26, ease.out, 'act');
    tween(ringS, { s: R.s, o: 1 }, 0.5, 0.28, ease.back, 'act');
    // the active system pops, the others settle
    groups.forEach((g, i) => {
      if (i === a) {
        g.scale.setScalar(first ? 0.001 : 0.82);
        tween(g.scale, { x: 1, y: 1, z: 1 }, 0.6, 0.1, ease.back, 'act');
      } else tween(g.scale, { x: 1, y: 1, z: 1 }, 0.4, 0, ease.out, 'act');
    });
    // flows + effects
    tween(hotFlow.on, { v: a === 0 ? 1 : 0 }, 0.4, a === 0 ? 0.3 : 0, ease.out, 'act');
    tween(steamOn, { v: a === 0 ? 1 : 0 }, 0.5, a === 0 ? 0.7 : 0, ease.out, 'act');
    tween(windows[0].glowOn, { v: a === 0 ? 1 : 0 }, 0.5, a === 0 ? 0.8 : 0, ease.out, 'act');
    tween(coolFlow.on, { v: a === 1 ? 1 : 0 }, 0.4, a === 1 ? 0.3 : 0, ease.out, 'act');
    tween(fanSpin, { v: a === 1 ? 18 : 0.6 }, 0.9, a === 1 ? 0.2 : 0, ease.inOut, 'act');
    tween(waterCool, { v: a === 1 ? 1 : 0 }, 0.9, a === 1 ? 0.45 : 0, ease.inOut, 'act');
    tween(frostOn, { v: a === 1 ? 1 : 0 }, 0.5, a === 1 ? 0.6 : 0, ease.out, 'act');
    tween(riseFlow.on, { v: a === 2 ? 1 : 0 }, 0.4, a === 2 ? 0.3 : 0, ease.out, 'act');
    tween(pumpBeat, { v: a === 2 ? 1 : 0 }, 0.35, a === 2 ? 0.2 : 0, ease.out, 'act');
    if (a === 2) {
      tween(windows[0].glowOn, { v: 0.9 }, 0.45, 0.7, ease.out, 'act');
      tween(windows[1].glowOn, { v: 0.9 }, 0.45, 1.0, ease.out, 'act');
    } else tween(windows[1].glowOn, { v: 0 }, 0.5, 0, ease.out, 'act');
    // camera
    killGroup('cam');
    if (first && box.hasAttribute('data-wc-fixed')) {   // service hero: fly in like a short video
      Object.assign(cam, { x: CAMS[a].x * 1.9, y: CAMS[a].y * 1.7, z: CAMS[a].z * 1.9 });
      tween(cam, CAMS[a], 1.6, 0.1, ease.inOut, 'cam');
    } else tween(cam, CAMS[a], first ? 0.01 : 1.2, 0, ease.inOut, 'cam');
    showTags(a, first);
  }

  /* ---------- size ---------- */
  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 1 ? 40 : 31;
    camera.updateProjectionMatrix();
  }
  resize();
  new ResizeObserver(resize).observe(host);

  /* ---------- pointer parallax ---------- */
  const look = { x: 0, y: 0 }, lookT = { x: 0, y: 0 };
  if (window.matchMedia('(pointer: fine)').matches) {
    host.addEventListener('pointermove', (e) => {
      const r = host.getBoundingClientRect();
      lookT.x = (e.clientX - r.left) / r.width - 0.5;
      lookT.y = (e.clientY - r.top) / r.height - 0.5;
    });
    host.addEventListener('pointerleave', () => { lookT.x = 0; lookT.y = 0; });
  }

  /* ---------- render loop (only while visible) ---------- */
  let running = false, started = false, raf = 0, act = -1;
  const clock = new THREE.Clock();
  const hotC = new THREE.Color('#ffb36b'), warmE = new THREE.Color('#ff8a2a'), whiteE = new THREE.Color('#fff3cf');
  const waterWarm = new THREE.Color('#6fc8ff'), waterCold = new THREE.Color('#2f7dff');
  function frame() {
    if (!running) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    runTweens(dt);
    look.x += (lookT.x - look.x) * 0.06;
    look.y += (lookT.y - look.y) * 0.06;
    camera.position.set(cam.x + look.x * 1.6 + Math.sin(t * 0.16) * 0.5, cam.y - look.y * 1.0 + Math.sin(t * 0.5) * 0.08, cam.z + Math.cos(t * 0.16) * 0.35);
    camera.lookAt(cam.tx, cam.ty, cam.tz);

    // ring
    ring.position.set(ringS.x, ringS.y, ringS.z);
    ring.scale.set(ringS.s * (1 + Math.sin(t * 2.4) * 0.03), ringS.s * (1 + Math.sin(t * 2.4) * 0.03), 1);
    ringMat.opacity = ringS.o;

    // flows
    hotFlow.update(t); coolFlow.update(t); riseFlow.update(t);
    // heater glow
    heaterLed.material.color.setRGB(1, 0.45 + 0.25 * Math.sin(t * 4) * hotFlow.on.v, 0.15);
    // windows: ground floor warm when heating, white-ish when pumping
    windows.forEach((w, i) => {
      const k = w.glowOn.v;
      const warm = i === 0 ? hotFlow.on.v : 0;
      w.m.emissive.copy(whiteE).lerp(warmE, warm);
      w.m.color.set('#bfe3f2').lerp(hotC, warm * 0.6);
      w.m.emissiveIntensity = k * (0.55 + Math.sin(t * 3 + i) * 0.05);
    });
    // steam
    steam.forEach((s) => {
      const d = s.userData, u = (d.ph + t * d.sp) % 1;
      s.position.set(d.x + Math.sin(u * 6 + d.ph * 9) * 0.15, ROOF + 2.0 + u * 1.8, d.z);
      const sc = 0.35 + u * 0.9;
      s.scale.set(sc, sc, 1);
      s.material.opacity = steamOn.v * Math.sin(u * Math.PI) * 0.55;
    });
    // chiller
    fan.rotation.z -= fanSpin.v * dt;
    mat.tankWater.color.copy(waterWarm).lerp(waterCold, waterCool.v);
    mat.tankWater.emissiveIntensity = 0.15 + waterCool.v * (0.35 + Math.sin(t * 2) * 0.08);
    chillScreen.material.color.setRGB(0.2, 0.85 + 0.15 * Math.sin(t * 5) * waterCool.v, 0.7);
    frost.forEach((s) => {
      const d = s.userData, u = (d.ph + t * 0.5) % 1;
      s.position.set(d.x, d.y + u * 0.4, d.z);
      const sc = 0.12 + Math.sin(u * Math.PI) * 0.12;
      s.scale.set(sc, sc, 1);
      s.material.opacity = frostOn.v * Math.sin(u * Math.PI);
    });
    // pump: motors pulse, screen blinks
    pumpG.children.forEach((c) => { if (c.material === mat.motor) c.scale.x = c.scale.z = 1 + pumpBeat.v * Math.max(0, Math.sin(t * 18)) * 0.03; });
    pumpScreen.material.color.setRGB(0.15, 0.75 + 0.25 * pumpBeat.v * (Math.sin(t * 6) > 0 ? 1 : 0.4), 0.6);
    // gentle water shimmer
    mat.water.emissiveIntensity = 0.32 + Math.sin(t * 1.6) * 0.06;

    renderer.render(scene, camera);
    placeTags();
    raf = requestAnimationFrame(frame);
  }

  function onStage(d) {
    if (!d) return;
    if (d.active === act) return;
    const first = act === -1;
    act = d.active;
    play(act, first);
  }
  box.addEventListener('wc:stage', (e) => onStage(e.detail));

  new IntersectionObserver((entries) => {
    running = entries[0].isIntersecting;
    if (running) {
      if (!started) {
        started = true;
        host.classList.add('is-3d');
        canvas.style.opacity = '1';
        onStage(box.__wc || { active: +(box.getAttribute('data-wc-fixed') || 0) });
      }
      cancelAnimationFrame(raf);
      clock.getDelta();
      frame();
    }
  }, { threshold: 0.05 }).observe(host);
}
