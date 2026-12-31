/* Rythem Bangia portfolio: a night-time desk drawn with three.js. */
(function () {
'use strict';

const PROJECTS = [
  { n: 'Maison Forshia', tag: 'Live at forshia.com', c: '#c9a227', d: 'A fashion store I built and run: storefront, admin CMS and REST API in one monorepo, with Playwright end-to-end tests and 40+ automated test files for checkout, payments, shipping and referrals.', s: ['Next.js', 'TypeScript', 'Turborepo', 'Prisma', 'Supabase', 'Playwright'], u: 'https://forshia.com', g: 'Visit forshia.com' },
  { n: 'HandoverQA', tag: 'QA automation', c: '#3fb27f', d: 'A QA release command center. Enter a URL and it finds the Jira epic, runs the test suite and builds the handover checklist from real run evidence.', s: ['TypeScript', 'Playwright', 'Prisma', 'Jira API'] },
  { n: 'Jarvis', tag: 'AI agent', c: '#6c7bff', d: 'A voice assistant for the Mac. Say "Hey Jarvis" and it runs commands, controls apps, reads files and adds reminders, using Claude or a local model.', s: ['Swift', 'Node.js', 'Claude', 'Ollama'] },
  { n: 'Forshia Studio', tag: 'AI store builder', c: '#e0795b', d: 'A store builder for Indian boutiques. Six questions and some photos become a live shop, a back office and a daily AI briefing.', s: ['Next.js', 'Prisma', 'PostgreSQL', 'Claude API'], u: 'https://github.com/Rythem-Bangia/Forshia-Studio', g: 'View the code' },
  { n: 'Flow Space', tag: 'QA tool', c: '#e5484d', d: 'A workspace for features, bugs and test flows: a Kanban board, a 16-status bug workflow, screen recording and an automatic step log.', s: ['React', 'Vite', 'Express', 'libSQL'], u: 'https://github.com/Rythem-Bangia/feature-flow-manager', g: 'View the code' },
  { n: 'Smart water leak detection', tag: 'IoT', c: '#2fa4d8', d: 'Moisture sensors spot a leak, the valve shuts off, an email alert goes out and a mobile app shows live readings.', s: ['React Native', 'Expo', 'Supabase'], u: 'https://github.com/Rythem-Bangia/2210990752_RythemBangia_IOT_System', g: 'View the code' }
];

/* ---------- project stops (HTML, works without WebGL too) ---------- */
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const holder = document.getElementById('projects');
if (holder) {
  holder.outerHTML = '<div id="projects">' + PROJECTS.map((p, i) =>
    '<section class="stop p' + (i % 2 ? ' r' : '') + '" data-k="laptop" data-p="' + i + '"><div class="card pc">' +
    (i === 0 ? '<h2>Projects</h2>' : '') +
    '<p class="k">' + esc(p.tag) + '</p><h3>' + esc(p.n) + '</h3><p class="d">' + esc(p.d) + '</p>' +
    '<p class="chips">' + p.s.map(x => '<span>' + esc(x) + '</span>').join('') + '</p>' +
    (p.u ? '<a class="go" href="' + esc(p.u) + '">' + esc(p.g) + '</a>' : '') +
    '</div></section>').join('') + '</div>';
}

const root = document.documentElement;
const done = () => document.body.classList.add('ready');
const T = window.THREE;
const canvas = document.getElementById('gl');
function fallback() { root.classList.add('nogl'); document.body.classList.add('nogl'); done(); }
if (!T || !canvas) { fallback(); return; }

let renderer;
try {
  renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (e) { fallback(); return; }

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const small = Math.min(innerWidth, innerHeight) < 700;
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight, false);
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;

const scene = new T.Scene();
const BG = 0x0b0f1a;
scene.background = new T.Color(BG);
scene.fog = new T.Fog(BG, 4.5, 9);

const camera = new T.PerspectiveCamera(40, innerWidth / innerHeight, 0.02, 30);

/* ---------- helpers ---------- */
function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(c, rep) {
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
function rnd(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function rrect(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
function wrap(x, text, a, b, maxW, lh, maxLines) {
  const words = text.split(' '); let line = '', n = 0;
  for (let i = 0; i < words.length; i++) {
    const t = line ? line + ' ' + words[i] : words[i];
    if (x.measureText(t).width > maxW && line) {
      if (maxLines && n === maxLines - 1) { x.fillText(line + '…', a, b + n * lh); return n + 1; }
      x.fillText(line, a, b + n * lh); n++; line = words[i];
    } else line = t;
  }
  if (line) { x.fillText(line, a, b + n * lh); n++; }
  return n;
}
function box(w, h, d, mat, x, y, z, parent) {
  const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  (parent || scene).add(m); return m;
}
function shadowAll(o) { o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); }

/* ---------- procedural textures ---------- */
function woodCanvas(base, dark, seed, w, h) {
  const c = cnv(w, h), x = c.getContext('2d'), r = rnd(seed);
  x.fillStyle = base; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    const y = r() * h, amp = 2 + r() * 6, f = 0.004 + r() * 0.01, ph = r() * 9;
    x.strokeStyle = dark; x.globalAlpha = 0.05 + r() * 0.12; x.lineWidth = 0.6 + r() * 2.2;
    x.beginPath();
    for (let a = 0; a <= w; a += 8) x.lineTo(a, y + Math.sin(a * f + ph) * amp);
    x.stroke();
  }
  x.globalAlpha = 1;
  return c;
}
function floorCanvas() {
  const W = 1024, H = 1024, c = cnv(W, H), x = c.getContext('2d'), r = rnd(7);
  const rows = 8, rh = H / rows;
  for (let i = 0; i < rows; i++) {
    let off = -r() * 600;
    while (off < W) {
      const len = 380 + r() * 420, l = 26 + r() * 10;
      x.fillStyle = 'hsl(24,32%,' + l + '%)';
      x.fillRect(off, i * rh, len, rh);
      for (let k = 0; k < 18; k++) {
        const yy = i * rh + r() * rh;
        x.strokeStyle = 'rgba(30,16,8,' + (0.08 + r() * 0.15) + ')'; x.lineWidth = 1 + r() * 2;
        x.beginPath(); x.moveTo(off, yy); x.bezierCurveTo(off + len * 0.3, yy + (r() - 0.5) * 8, off + len * 0.6, yy + (r() - 0.5) * 8, off + len, yy); x.stroke();
      }
      x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(off + len - 2, i * rh, 2, rh);
      off += len;
    }
    x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(0, i * rh, W, 2);
  }
  return c;
}
function noiseCanvas(base, spread, seed, w, h) {
  const c = cnv(w, h), x = c.getContext('2d'), r = rnd(seed);
  x.fillStyle = base; x.fillRect(0, 0, w, h);
  for (let i = 0; i < w * h / 6; i++) {
    const v = (r() - 0.5) * spread;
    x.fillStyle = v > 0 ? 'rgba(255,255,255,' + v + ')' : 'rgba(0,0,0,' + (-v) + ')';
    x.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
  return c;
}

/* ---------- environment for reflections ---------- */
{
  const env = new T.Scene();
  env.add(new T.Mesh(new T.BoxGeometry(12, 6, 12), new T.MeshBasicMaterial({ color: 0x151a26, side: T.BackSide })));
  const panel = (w, h, col, x, y, z, ry) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: col, side: T.DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry || 0; env.add(m); };
  panel(3, 2, 0xffc890, -3, 2, 2, Math.PI / 3);
  panel(4, 2.5, 0x8fb4ff, 4, 2.4, -2, -Math.PI / 3);
  panel(6, 1, 0xffffff, 0, 2.9, 0, 0);
  const pm = new T.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(env, 0.04).texture;
  pm.dispose();
}

/* ---------- materials ---------- */
const M = {
  floor: new T.MeshStandardMaterial({ map: tex(floorCanvas(), [3, 3]), roughness: 0.55, metalness: 0, envMapIntensity: 0.6 }),
  wall: new T.MeshStandardMaterial({ map: tex(noiseCanvas('#3b4152', 0.06, 3, 512, 512), [4, 2]), roughness: 0.95, envMapIntensity: 0.3 }),
  desk: new T.MeshStandardMaterial({ map: tex(woodCanvas('#8a5a33', '#3a2010', 11, 1024, 512)), roughness: 0.38, metalness: 0, envMapIntensity: 0.9 }),
  deskEdge: new T.MeshStandardMaterial({ color: 0x6b4325, roughness: 0.45 }),
  metal: new T.MeshStandardMaterial({ color: 0x2a2c31, roughness: 0.32, metalness: 1, envMapIntensity: 1.2 }),
  alu: new T.MeshStandardMaterial({ color: 0xb9bcc2, roughness: 0.28, metalness: 1, envMapIntensity: 1.3 }),
  black: new T.MeshStandardMaterial({ color: 0x0e0f12, roughness: 0.45, metalness: 0.2 }),
  keycap: new T.MeshStandardMaterial({ color: 0x24262c, roughness: 0.6 }),
  ceramic: new T.MeshPhysicalMaterial({ color: 0xece6dc, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.15 }),
  coffee: new T.MeshStandardMaterial({ color: 0x2b170c, roughness: 0.15 }),
  pot: new T.MeshStandardMaterial({ color: 0xb3653f, roughness: 0.85 }),
  soil: new T.MeshStandardMaterial({ color: 0x2a1d14, roughness: 1 }),
  leaf: new T.MeshStandardMaterial({ color: 0x2f6b3a, roughness: 0.55, side: T.DoubleSide }),
  lampBody: new T.MeshStandardMaterial({ color: 0xd8d2c4, roughness: 0.35, metalness: 0.6 }),
  shadeIn: new T.MeshStandardMaterial({ color: 0xfff1d8, emissive: 0xffd29a, emissiveIntensity: 2.2, side: T.BackSide }),
  bulb: new T.MeshBasicMaterial({ color: 0xfff3dc }),
  paper: new T.MeshStandardMaterial({ color: 0xf2ede2, roughness: 0.9 }),
  cover: new T.MeshStandardMaterial({ color: 0x1d3a5f, roughness: 0.7 }),
  frame: new T.MeshStandardMaterial({ color: 0x4a3221, roughness: 0.6 }),
  glass: new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0, transparent: true, opacity: 0.12, envMapIntensity: 1.5 })
};

/* ---------- room ---------- */
const floor = new T.Mesh(new T.PlaneGeometry(10, 10), M.floor);
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const wall = new T.Mesh(new T.PlaneGeometry(10, 4), M.wall);
wall.position.set(0, 2, -0.62); wall.receiveShadow = true; scene.add(wall);
box(10, 0.1, 0.02, new T.MeshStandardMaterial({ color: 0x23262f, roughness: 0.6 }), 0, 0.05, -0.61);

/* window on the right wall area: a cool rectangle of night sky */
{
  const c = cnv(512, 640), x = c.getContext('2d'), r = rnd(21);
  const g = x.createLinearGradient(0, 0, 0, 640); g.addColorStop(0, '#0d1a3a'); g.addColorStop(1, '#25305a');
  x.fillStyle = g; x.fillRect(0, 0, 512, 640);
  for (let i = 0; i < 120; i++) { x.fillStyle = 'rgba(255,255,255,' + r() * 0.8 + ')'; x.fillRect(r() * 512, r() * 360, 1.5, 1.5); }
  for (let i = 0; i < 14; i++) {
    const bw = 30 + r() * 50, bh = 100 + r() * 220, bx = i * 38 - 20;
    x.fillStyle = '#0a0f22'; x.fillRect(bx, 640 - bh, bw, bh);
    for (let k = 0; k < 30; k++) if (r() < 0.35) { x.fillStyle = r() < 0.5 ? '#ffcf7a' : '#9ec6ff'; x.globalAlpha = 0.6; x.fillRect(bx + 4 + (k % 4) * (bw / 4.4), 640 - bh + 8 + Math.floor(k / 4) * 16, 5, 7); x.globalAlpha = 1; }
  }
  const win = new T.Group();
  const sky = new T.Mesh(new T.PlaneGeometry(0.8, 1.0), new T.MeshBasicMaterial({ map: tex(c), toneMapped: false }));
  win.add(sky);
  const g2 = new T.Mesh(new T.PlaneGeometry(0.8, 1.0), M.glass); g2.position.z = 0.01; win.add(g2);
  [[0.86, 0.04, 0, 0.52], [0.86, 0.04, 0, -0.52], [0.04, 1.08, 0.42, 0], [0.04, 1.08, -0.42, 0], [0.8, 0.025, 0, 0], [0.025, 1.0, 0, 0]].forEach(([w, h, px, py]) => box(w, h, 0.05, M.frame, px, py, 0.02, win));
  win.position.set(1.55, 1.55, -0.6);
  scene.add(win);
}

/* shelf with books */
{
  const shelf = new T.Group();
  box(0.9, 0.025, 0.2, M.desk, 0, 0, 0, shelf);
  box(0.02, 0.06, 0.16, M.metal, -0.36, -0.04, -0.01, shelf);
  box(0.02, 0.06, 0.16, M.metal, 0.36, -0.04, -0.01, shelf);
  const r = rnd(5), cols = [0x8c2f39, 0x1f4e79, 0xd9a441, 0x2e6b4f, 0xe7e1d4, 0x3b3355, 0xb85c38, 0x22313f];
  let x = -0.4;
  for (let i = 0; i < 13; i++) {
    const w = 0.022 + r() * 0.02, h = 0.15 + r() * 0.07;
    const b = box(w, h, 0.13 + r() * 0.03, new T.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.7 }), x + w / 2, 0.0125 + h / 2, 0, shelf);
    if (i === 9) { b.rotation.z = 0.32; b.position.x += 0.03; b.position.y -= 0.01; x += 0.04; }
    x += w + 0.003;
  }
  shelf.position.set(0.25, 1.62, -0.5);
  scene.add(shelf);
}

/* ---------- desk ---------- */
const DESK_Y = 0.75;
box(1.7, 0.04, 0.78, [M.deskEdge, M.deskEdge, M.desk, M.deskEdge, M.deskEdge, M.deskEdge], 0, DESK_Y - 0.02, 0);
[[-0.8, -0.33], [0.8, -0.33], [-0.8, 0.33], [0.8, 0.33]].forEach(([x, z]) => box(0.04, DESK_Y - 0.04, 0.04, M.metal, x, (DESK_Y - 0.04) / 2, z));
box(1.6, 0.04, 0.03, M.metal, 0, DESK_Y - 0.08, -0.33);

/* desk mat */
box(0.8, 0.004, 0.36, new T.MeshStandardMaterial({ color: 0x1a1c22, roughness: 0.9 }), 0.0, DESK_Y + 0.002, 0.14);

/* ---------- screens ---------- */
const MON = { W: 1024, H: 600 };
const monC = cnv(MON.W, MON.H), monX = monC.getContext('2d'), monT = tex(monC);
const lapC = cnv(1024, 680), lapX = lapC.getContext('2d'), lapT = tex(lapC);
const phC = cnv(400, 820), phX = phC.getContext('2d'), phT = tex(phC);

/* monitor */
const monitor = new T.Group();
{
  box(0.26, 0.012, 0.18, M.alu, 0, 0.006, 0, monitor);
  const neck = box(0.05, 0.3, 0.025, M.alu, 0, 0.16, -0.05, monitor); neck.rotation.x = -0.08;
  box(0.66, 0.4, 0.03, M.black, 0, 0.33, -0.03, monitor);
  const scr = new T.Mesh(new T.PlaneGeometry(0.635, 0.372), new T.MeshBasicMaterial({ map: monT, toneMapped: false }));
  scr.position.set(0, 0.33, -0.0145); monitor.add(scr);
  monitor.position.set(0, DESK_Y, -0.2);
}
scene.add(monitor);
const monGlow = new T.PointLight(0x7aa2ff, 0.8, 2.2, 2); monGlow.position.set(0, DESK_Y + 0.33, 0.05); scene.add(monGlow);

/* laptop */
const laptop = new T.Group();
let lapScreen;
{
  box(0.32, 0.014, 0.22, M.alu, 0, 0.007, 0, laptop);
  box(0.28, 0.002, 0.1, M.keycap, 0, 0.0145, -0.035, laptop);
  box(0.1, 0.001, 0.06, new T.MeshStandardMaterial({ color: 0x9a9da3, roughness: 0.3, metalness: 0.8 }), 0, 0.0145, 0.065, laptop);
  const lid = new T.Group(); lid.position.set(0, 0.014, -0.11); lid.rotation.x = -0.32;
  box(0.32, 0.21, 0.007, M.alu, 0, 0.105, -0.0035, lid);
  box(0.304, 0.194, 0.001, M.black, 0, 0.105, 0.0005, lid);
  lapScreen = new T.Mesh(new T.PlaneGeometry(0.29, 0.183), new T.MeshBasicMaterial({ map: lapT, toneMapped: false }));
  lapScreen.position.set(0, 0.106, 0.0012); lid.add(lapScreen);
  laptop.add(lid);
  laptop.position.set(0.56, DESK_Y, 0.04); laptop.rotation.y = -0.42;
}
scene.add(laptop);
const lapGlow = new T.PointLight(0xffffff, 0.25, 1, 2); scene.add(lapGlow);

/* keyboard */
{
  const kb = new T.Group();
  box(0.42, 0.014, 0.135, M.black, 0, 0.007, 0, kb);
  const cap = new T.BoxGeometry(0.0165, 0.007, 0.0165);
  const cols = 22, rows = 6, inst = new T.InstancedMesh(cap, M.keycap, cols * rows), m4 = new T.Matrix4();
  let n = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (r === 5 && c > 5 && c < 12) { if (c === 6) { m4.makeScale(6.9, 1, 1); m4.setPosition(-0.2 + 8.5 * 0.0185, 0.017, -0.055 + r * 0.021); inst.setMatrixAt(n++, m4); } continue; }
    m4.makeScale(1, 1, 1); m4.setPosition(-0.2 + c * 0.0185, 0.017, -0.055 + r * 0.021); inst.setMatrixAt(n++, m4);
  }
  inst.count = n; inst.castShadow = true; inst.receiveShadow = true; kb.add(inst);
  kb.position.set(-0.04, DESK_Y + 0.004, 0.17);
  scene.add(kb);
}
/* mouse */
{
  const m = new T.Mesh(new T.SphereGeometry(0.03, 32, 16), M.black);
  m.scale.set(0.95, 0.5, 1.6); m.position.set(0.27, DESK_Y + 0.016, 0.18); m.castShadow = true; scene.add(m);
}
/* mug */
{
  const pts = [[0, 0], [0.036, 0], [0.04, 0.004], [0.041, 0.09], [0.037, 0.09], [0.036, 0.006], [0, 0.006]].map(p => new T.Vector2(p[0], p[1]));
  const mug = new T.Mesh(new T.LatheGeometry(pts, 48), M.ceramic);
  const handle = new T.Mesh(new T.TorusGeometry(0.024, 0.006, 12, 32, Math.PI * 1.2), M.ceramic);
  handle.rotation.z = -Math.PI * 0.6; handle.position.set(0.043, 0.048, 0);
  const coffee = new T.Mesh(new T.CircleGeometry(0.036, 32), M.coffee); coffee.rotation.x = -Math.PI / 2; coffee.position.y = 0.075;
  const g = new T.Group(); g.add(mug, handle, coffee); shadowAll(g);
  g.position.set(-0.42, DESK_Y, 0.08); g.rotation.y = 2.2; scene.add(g);
}
/* plant */
{
  const g = new T.Group();
  const pts = [[0, 0], [0.05, 0], [0.065, 0.12], [0.06, 0.12], [0.046, 0.01], [0, 0.01]].map(p => new T.Vector2(p[0], p[1]));
  g.add(new T.Mesh(new T.LatheGeometry(pts, 40), M.pot));
  const soil = new T.Mesh(new T.CircleGeometry(0.058, 24), M.soil); soil.rotation.x = -Math.PI / 2; soil.position.y = 0.11; g.add(soil);
  const r = rnd(9), leafGeo = new T.PlaneGeometry(0.05, 0.2, 1, 6);
  const pos = leafGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) + 0.1, t = y / 0.2; pos.setX(i, pos.getX(i) * Math.sin(Math.PI * Math.min(1, t * 1.05))); pos.setZ(i, t * t * 0.06); pos.setY(i, y); }
  leafGeo.computeVertexNormals();
  for (let i = 0; i < 16; i++) {
    const l = new T.Mesh(leafGeo, M.leaf);
    const a = r() * Math.PI * 2, tilt = 0.25 + r() * 0.6;
    l.position.y = 0.105; l.rotation.set(0, a, 0);
    l.rotateX(-tilt); l.scale.setScalar(0.8 + r() * 0.6);
    g.add(l);
  }
  shadowAll(g);
  g.position.set(0.74, DESK_Y, -0.25); scene.add(g);
}
/* notebook and pen */
{
  const g = new T.Group();
  box(0.15, 0.012, 0.21, M.cover, 0, 0.006, 0, g);
  box(0.145, 0.006, 0.205, M.paper, 0.002, 0.009, 0, g);
  const pen = new T.Mesh(new T.CylinderGeometry(0.004, 0.004, 0.14, 12), M.metal);
  pen.rotation.z = Math.PI / 2; pen.rotation.y = 0.3; pen.position.set(0.02, 0.019, 0.03); pen.castShadow = true; g.add(pen);
  g.position.set(-0.58, DESK_Y, 0.22); g.rotation.y = 0.25; scene.add(g);
}
/* phone */
const phone = new T.Group();
{
  box(0.075, 0.008, 0.155, M.black, 0, 0.004, 0, phone);
  const s = new T.Mesh(new T.PlaneGeometry(0.069, 0.149), new T.MeshBasicMaterial({ map: phT, toneMapped: false }));
  s.rotation.x = -Math.PI / 2; s.position.y = 0.0085; phone.add(s);
  phone.position.set(-0.26, DESK_Y, 0.24); phone.rotation.y = 0.35;
}
scene.add(phone);

/* lamp */
let lampSpot;
{
  const g = new T.Group();
  const base = new T.Mesh(new T.CylinderGeometry(0.07, 0.08, 0.02, 40), M.lampBody); base.position.y = 0.01; g.add(base);
  const arm1 = new T.Group(); arm1.position.y = 0.02; arm1.rotation.z = -0.35; g.add(arm1);
  const a1 = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 0.42, 12), M.lampBody); a1.position.y = 0.21; arm1.add(a1);
  const joint = new T.Group(); joint.position.y = 0.42; arm1.add(joint);
  joint.add(new T.Mesh(new T.SphereGeometry(0.014, 16, 12), M.metal));
  const arm2 = new T.Group(); arm2.rotation.z = -1.55; joint.add(arm2);
  const a2 = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 0.27, 12), M.lampBody); a2.position.y = 0.135; arm2.add(a2);
  const head = new T.Group(); head.position.y = 0.27; head.rotation.z = 1.75; arm2.add(head);
  const shade = new T.Mesh(new T.ConeGeometry(0.075, 0.12, 40, 1, true), M.lampBody); shade.position.y = -0.04; head.add(shade);
  const inner = new T.Mesh(new T.ConeGeometry(0.073, 0.118, 40, 1, true), M.shadeIn); inner.position.y = -0.04; head.add(inner);
  const bulb = new T.Mesh(new T.SphereGeometry(0.022, 16, 12), M.bulb); bulb.position.y = -0.07; head.add(bulb);
  shadowAll(g); inner.castShadow = false; bulb.castShadow = false; shade.castShadow = false;
  g.position.set(-0.72, DESK_Y, -0.24); g.rotation.y = -0.25;
  scene.add(g);
  g.updateMatrixWorld(true);
  const p = new T.Vector3(); bulb.getWorldPosition(p);
  lampSpot = new T.SpotLight(0xffc887, 14, 3.5, 0.85, 0.65, 2);
  lampSpot.position.copy(p); lampSpot.position.y -= 0.02;
  lampSpot.target.position.set(-0.25, DESK_Y, 0.05); scene.add(lampSpot.target);
  lampSpot.castShadow = true; lampSpot.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  lampSpot.shadow.bias = -0.0004; lampSpot.shadow.normalBias = 0.01; lampSpot.shadow.radius = 4; lampSpot.shadow.camera.near = 0.05;
  scene.add(lampSpot);
  const fill = new T.PointLight(0xffb36b, 0.6, 2.5, 2); fill.position.copy(p); fill.position.y += 0.05; scene.add(fill);
}

/* cork board */
const boardC = cnv(1024, 720), boardX = boardC.getContext('2d');
let boardT;
{
  const g = new T.Group();
  box(0.72, 0.52, 0.02, M.frame, 0, 0, 0, g);
  boardT = tex(boardC);
  const cork = new T.Mesh(new T.PlaneGeometry(0.68, 0.48), new T.MeshStandardMaterial({ map: boardT, roughness: 0.9 }));
  cork.position.z = 0.011; cork.receiveShadow = true; g.add(cork);
  g.position.set(-0.6, 1.42, -0.6);
  scene.add(g);
}

/* lights */
scene.add(new T.HemisphereLight(0x5a6a99, 0x1a120c, 0.55));
const moon = new T.DirectionalLight(0x9fb8ff, 1.3);
moon.position.set(2.4, 3.2, 1.6); moon.target.position.set(0, 0.7, -0.2); scene.add(moon.target);
moon.castShadow = true; moon.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
const sc = moon.shadow.camera; sc.left = -1.6; sc.right = 1.6; sc.top = 1.6; sc.bottom = -1.2; sc.near = 0.5; sc.far = 7;
moon.shadow.bias = -0.0005; moon.shadow.normalBias = 0.02; moon.shadow.radius = 3;
scene.add(moon);

/* ---------- screen drawing ---------- */
const CODE = [
  [['k', 'from'], ['', ' playwright.sync_api '], ['k', 'import'], ['', ' Page, expect']],
  [],
  [['k', 'def'], ['', ' '], ['f', 'test_checkout_applies_coupon'], ['', '(page: Page):']],
  [['', '    page.goto('], ['s', '"/cart"'], ['', ')']],
  [['', '    page.get_by_label('], ['s', '"Coupon code"'], ['', ').fill('], ['s', '"WELCOME10"'], ['', ')']],
  [['', '    page.get_by_role('], ['s', '"button"'], ['', ', name='], ['s', '"Apply"'], ['', ').click()']],
  [['c', '    # check what the shopper sees, not just the API']],
  [['', '    expect(page.get_by_test_id('], ['s', '"discount"'], ['', ')).to_have_text('], ['s', '"-₹100"'], ['', ')']]
];
const RUN = ['$ pytest -n 4 tests/', 'collected 128 items', '', 'tests/test_catalog.py ............................ PASSED', 'tests/test_cart.py ........................ PASSED', 'tests/test_checkout.py ................ PASSED', 'tests/test_orders.py ................................ PASSED', 'tests/test_api.py ............................ PASSED', '', '128 passed in 38.4s'];
const COL = { k: '#c792ea', f: '#82aaff', s: '#c3e88d', c: '#697098', '': '#d6deeb' };
function drawMonitor(t) {
  const x = monX, W = MON.W, H = MON.H;
  x.fillStyle = '#0f1322'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#151a2d'; x.fillRect(0, 0, 190, H);
  x.fillStyle = '#1b2138'; x.fillRect(0, 0, W, 34);
  ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.arc(20 + i * 20, 17, 6, 0, 7); x.fill(); });
  x.font = '600 15px "JetBrains Mono", monospace'; x.fillStyle = '#8a93b8'; x.fillText('test_checkout.py — wizcommerce-e2e', 360, 22);
  x.font = '15px "JetBrains Mono", monospace';
  ['tests', '  test_api.py', '  test_cart.py', '  test_checkout.py', '  test_orders.py', 'pages', 'conftest.py', 'pytest.ini'].forEach((f, i) => {
    if (i === 3) { x.fillStyle = '#26304f'; x.fillRect(0, 52 + i * 26 - 17, 190, 24); }
    x.fillStyle = i === 3 ? '#ffffff' : '#8a93b8'; x.fillText(f, 14, 52 + i * 26);
  });
  x.font = '17px "JetBrains Mono", monospace';
  CODE.forEach((row, i) => {
    let px = 250; const py = 70 + i * 27;
    x.fillStyle = '#4b5373'; x.fillText(String(i + 1).padStart(2, ' '), 205, py);
    row.forEach(([st, txt]) => { x.fillStyle = COL[st]; x.fillText(txt, px, py); px += x.measureText(txt).width; });
  });
  x.fillStyle = '#0a0d18'; x.fillRect(190, 300, W - 190, H - 300);
  x.fillStyle = '#1b2138'; x.fillRect(190, 300, W - 190, 30);
  x.font = '600 14px "JetBrains Mono", monospace'; x.fillStyle = '#8a93b8'; x.fillText('TERMINAL', 210, 320);
  x.font = '16px "JetBrains Mono", monospace';
  const shown = reduce.matches ? RUN.length : Math.min(RUN.length, Math.floor((t % 9) / 0.55) + 1);
  for (let i = 0; i < shown; i++) {
    const line = RUN[i];
    x.fillStyle = i === 0 ? '#d6deeb' : line.endsWith('PASSED') || line.includes('passed') ? '#5fd9a0' : '#8a93b8';
    x.fillText(line, 210, 356 + i * 24);
  }
  if (shown < RUN.length && Math.floor(t * 2) % 2) { x.fillStyle = '#d6deeb'; x.fillRect(210, 344 + shown * 24, 9, 16); }
  monT.needsUpdate = true;
}
function drawLaptop(i) {
  const p = PROJECTS[i], x = lapX, W = 1024, H = 680;
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#11162a'); g.addColorStop(1, '#1c2240');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = p.c; x.globalAlpha = 0.18; x.beginPath(); x.arc(W - 120, 120, 260, 0, 7); x.fill(); x.globalAlpha = 1;
  x.fillStyle = '#1e2442'; x.fillRect(0, 0, W, 44);
  x.fillStyle = '#2b3359'; rrect(x, 160, 10, 700, 24, 12); x.fill();
  x.fillStyle = '#9aa3c7'; x.font = '15px Manrope, sans-serif'; x.fillText(p.u ? p.u.replace('https://', '') : 'localhost:3000', 180, 27);
  x.fillStyle = p.c; rrect(x, 64, 100, x.measureText(p.tag).width * 1.45 + 40, 38, 19); x.fill();
  x.fillStyle = '#0f1322'; x.font = '700 20px Manrope, sans-serif'; x.fillText(p.tag, 84, 126);
  x.fillStyle = '#ffffff'; x.font = '800 ' + (p.n.length > 16 ? 58 : 76) + 'px Manrope, sans-serif'; x.fillText(p.n, 60, 240);
  x.fillStyle = '#c3c6d3'; x.font = '26px Manrope, sans-serif'; wrap(x, p.d, 62, 300, 880, 38, 5);
  x.font = '600 20px Manrope, sans-serif'; let cx = 62;
  p.s.forEach(s => { const w = x.measureText(s).width + 32; if (cx + w > W - 40) return; x.fillStyle = 'rgba(255,255,255,.1)'; rrect(x, cx, 560, w, 40, 20); x.fill(); x.fillStyle = '#e8e9f0'; x.fillText(s, cx + 16, 587); cx += w + 10; });
  x.fillStyle = 'rgba(255,255,255,.35)'; x.font = '600 18px Manrope, sans-serif'; x.fillText((i + 1) + ' of ' + PROJECTS.length, W - 110, H - 30);
  lapT.needsUpdate = true;
}
function drawPhone() {
  const x = phX, W = 400, H = 820;
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2b2140'); g.addColorStop(1, '#0f1424');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = '#000'; rrect(x, 150, 16, 100, 28, 14); x.fill();
  x.fillStyle = '#fff'; x.font = '700 22px Manrope, sans-serif'; x.fillText('20:24', 34, 40);
  x.font = '800 54px Manrope, sans-serif'; x.fillText("Let's talk", 34, 190); x.fillText('testing', 34, 250);
  x.fillStyle = '#c3c6d3'; x.font = '22px Manrope, sans-serif'; wrap(x, 'Test automation, AI testing or something you are building.', 34, 300, 330, 32);
  [['in', 'LinkedIn', '/in/rythem-bangia', '#0a66c2'], ['@', 'Email', 'rythembangia2004', '#ffb468'], ['{}', 'GitHub', 'Rythem-Bangia', '#6e7681']].forEach(([ic, a, b, c], i) => {
    const y = 430 + i * 104;
    x.fillStyle = 'rgba(255,255,255,.08)'; rrect(x, 26, y, 348, 84, 22); x.fill();
    x.fillStyle = c; rrect(x, 44, y + 16, 52, 52, 14); x.fill();
    x.fillStyle = '#fff'; x.font = '800 22px Manrope, sans-serif'; x.fillText(ic, 56, y + 50);
    x.font = '700 24px Manrope, sans-serif'; x.fillText(a, 114, y + 38);
    x.fillStyle = '#aab0c6'; x.font = '18px Manrope, sans-serif'; x.fillText(b, 114, y + 64);
  });
  x.fillStyle = 'rgba(255,255,255,.5)'; rrect(x, 140, H - 24, 120, 6, 3); x.fill();
  phT.needsUpdate = true;
}
function drawBoard() {
  const x = boardX, W = 1024, H = 720, r = rnd(31);
  x.fillStyle = '#a97c50'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 9000; i++) { x.fillStyle = 'rgba(' + (r() < 0.5 ? '60,35,15' : '230,200,150') + ',' + r() * 0.25 + ')'; x.fillRect(r() * W, r() * H, 2, 2); }
  const notes = [
    { t: 'Testing', b: ['Playwright', 'Pytest', 'API testing', 'End-to-end', 'Regression'], x: 40, y: 50, c: '#fdf3b5', r: -0.04 },
    { t: 'Code', b: ['Python', 'TypeScript', 'JavaScript', 'Java', 'SQL'], x: 370, y: 40, c: '#d9f1ff', r: 0.03 },
    { t: 'Ship', b: ['Next.js', 'Node.js', 'GitHub Actions', 'Docker', 'Supabase'], x: 690, y: 60, c: '#e3f9d8', r: -0.02 },
    { t: '8.64 CGPA', b: ['B.E. Computer Science', 'Chitkara University', '2022 to 2026'], x: 120, y: 380, c: '#ffffff', r: 0.035 },
    { t: 'AI', b: ['Claude API', 'Ollama', 'Agents that test', 'and fix'], x: 560, y: 390, c: '#ffd9cc', r: -0.03 }
  ];
  notes.forEach(n => {
    x.save(); x.translate(n.x + 140, n.y + 130); x.rotate(n.r); x.translate(-140, -130);
    x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(8, 10, 290, 270);
    x.fillStyle = n.c; x.fillRect(0, 0, 290, 270);
    x.fillStyle = '#1d2235'; x.font = '800 38px Manrope, sans-serif'; x.fillText(n.t, 24, 60);
    x.font = '26px Manrope, sans-serif'; n.b.forEach((s, i) => x.fillText(s, 24, 108 + i * 34));
    x.fillStyle = '#d33'; x.beginPath(); x.arc(145, 14, 11, 0, 7); x.fill();
    x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.arc(141, 10, 3.5, 0, 7); x.fill();
    x.restore();
  });
}

/* ---------- camera path ---------- */
const V = (a, b, c) => new T.Vector3(a, b, c);
const lapTarget = new T.Vector3(), lapNormal = new T.Vector3();
laptop.updateMatrixWorld(true);
lapScreen.getWorldPosition(lapTarget);
lapNormal.set(0, 0, 1).applyQuaternion(lapScreen.getWorldQuaternion(new T.Quaternion()));
lapGlow.position.copy(lapTarget).addScaledVector(lapNormal, 0.12);
const phTarget = new T.Vector3(); phone.getWorldPosition(phTarget);
const wide = innerWidth / innerHeight < 0.8;
const KEYS = {
  hero: { p: wide ? V(1.0, 1.75, 2.9) : V(1.35, 1.42, 1.7), l: wide ? V(0.05, 0.75, -0.15) : V(-0.32, 0.95, -0.15) },
  work: { p: V(0.16, 1.14, wide ? 1.05 : 0.78), l: V(wide ? 0.04 : 0.2, DESK_Y + (wide ? 0.2 : 0.31), -0.22) },
  laptop: { p: lapTarget.clone().addScaledVector(lapNormal, wide ? 0.75 : 0.56).add(V(-0.06, 0.06, 0)), l: lapTarget.clone().add(V(-0.04, wide ? -0.08 : 0, 0)) },
  board: { p: V(-0.42, 1.38, wide ? 1.05 : 0.58), l: V(wide ? -0.6 : -0.8, wide ? 1.25 : 1.4, -0.6) },
  phone: { p: phTarget.clone().add(V(0.12, wide ? 0.55 : 0.36, 0.22)), l: phTarget.clone().add(V(wide ? 0 : 0.1, wide ? -0.06 : 0, 0)) }
};
const stops = [...document.querySelectorAll('.stop')];
const camP = KEYS.hero.p.clone(), camL = KEYS.hero.l.clone();
const goalP = camP.clone(), goalL = camL.clone();
let projIdx = -1, current = 0;
const ease = t => t * t * (3 - 2 * t);
function measure() {
  const vh = innerHeight, y = scrollY + vh * 0.5;
  let a = 0;
  for (let i = 0; i < stops.length; i++) { const r = stops[i].getBoundingClientRect(); const c = r.top + scrollY + r.height / 2; if (c <= y) a = i; }
  const s0 = stops[a], s1 = stops[Math.min(a + 1, stops.length - 1)];
  const r0 = s0.getBoundingClientRect(), r1 = s1.getBoundingClientRect();
  const c0 = r0.top + scrollY + r0.height / 2, c1 = r1.top + scrollY + r1.height / 2;
  const f = c1 > c0 ? Math.min(1, Math.max(0, (y - c0) / (c1 - c0))) : 0;
  const k0 = KEYS[s0.dataset.k], k1 = KEYS[s1.dataset.k], e = ease(f);
  goalP.copy(k0.p).lerp(k1.p, e); goalL.copy(k0.l).lerp(k1.l, e);
  const near = f < 0.5 ? s0 : s1;
  current = a;
  if (near.dataset.p !== undefined) { const i = +near.dataset.p; if (i !== projIdx) { projIdx = i; drawLaptop(i); } }
}
addEventListener('scroll', measure, { passive: true });

let mx = 0, my = 0;
addEventListener('pointermove', e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight, false); measure();
});

/* ---------- start ---------- */
const start = () => {
  drawBoard(); drawPhone(); drawLaptop(0); projIdx = 0; drawMonitor(0);
  boardT.needsUpdate = true;
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  measure(); camP.copy(goalP); camL.copy(goalL);
  camera.position.copy(camP); camera.lookAt(camL);
  let last = 0, lastScreen = 0;
  const t0 = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) return;
    const t = (now - t0) / 1000, dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    const k = reduce.matches ? 1 : 1 - Math.pow(0.0025, dt);
    camP.lerp(goalP, k); camL.lerp(goalL, k);
    const par = reduce.matches ? 0 : 0.035;
    camera.position.set(camP.x + mx * par, camP.y - my * par * 0.6, camP.z);
    camera.lookAt(camL);
    if (now - lastScreen > 110) { drawMonitor(t); lastScreen = now; }
    if (!reduce.matches) lampSpot.intensity = 14 + Math.sin(t * 7.3) * 0.04;
    renderer.render(scene, camera);
  }
  try { renderer.render(scene, camera); } catch (e) { fallback(); return; }
  requestAnimationFrame(frame);
  done();
};
const fontsReady = document.fonts && document.fonts.load ? Promise.all(['16px "JetBrains Mono"', '800 40px Manrope', '20px Manrope'].map(f => document.fonts.load(f))).catch(() => 0) : Promise.resolve();
Promise.race([fontsReady, new Promise(r => setTimeout(r, 2500))]).then(start).catch(fallback);
})();
