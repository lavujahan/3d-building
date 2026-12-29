import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import data from './building.json';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SoftShading } from './shading.js';
import { buildModel } from './model.js';
import { volume, M, cutOn } from './materials.js';
import { lamps, solids } from './interior.js';
import { SHOTS } from './tour.js';
import { assemble, openFloor, useRoom, spaces, forget } from './realrooms.js';
import { SPACE } from './spaces.js';
import { ENTRANCES, ENTRY_LAMPS, DOOR, groundAt, outSolids } from './entrance.js';
import { detailsHTML } from './details.js';
import { buildSurroundings, facade, places } from './surroundings.js';

const $ = (q) => document.querySelector(q), canvas = $('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene(), overlay = new THREE.Scene();   // overlay: room labels, drawn on top
const sky = (stops) => { const c = document.createElement('canvas'); c.width = 4; c.height = 512; const g = c.getContext('2d'), l = g.createLinearGradient(0, 0, 0, 512); stops.forEach(([o, k]) => l.addColorStop(o, k)); g.fillStyle = l; g.fillRect(0, 0, 4, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const SKY = { day: sky([[0, '#86b4d6'], [0.55, '#d6e6ea'], [1, '#e9e6d6']]), eve: sky([[0, '#1c2747'], [0.5, '#5b4a70'], [0.8, '#d98254'], [1, '#e9a561']]) };
scene.fog = new THREE.Fog('#d9e4e0', 150, 330);
const pm = new THREE.PMREMGenerator(renderer); const studio = scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
const hemi = new THREE.HemisphereLight('#ffffff', '#d8c8ac', 1.1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff3df', 2.6); sun.position.set(38, 52, 34); sun.target.position.set(10, 10, -11); sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 5, far: 130 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
scene.add(sun, sun.target);
const bulbs = Array.from({ length: 6 }, () => { const l = new THREE.PointLight('#ffb765', 0, 11, 1.7); scene.add(l); return l; });

const model = buildModel(data, true), around = buildSurroundings(data.site.plot[0]);
scene.add(around, model.site, model.cover, ...model.floors, model.roof);

// ---- labels ---------------------------------------------------------------
function label({ name, sub, x, y }, z) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), f = (s, w) => `${w} ${s}px "Segoe UI",system-ui,sans-serif`;
  g.font = f(44, 650); let w = g.measureText(name).width; g.font = f(32, 400); w = Math.ceil(Math.max(w, sub ? g.measureText(sub).width : 0)) + 44;
  c.width = w; c.height = sub ? 116 : 72;
  g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.roundRect(0, 0, w, c.height, 14); g.fill();
  g.textAlign = 'center'; g.fillStyle = '#1d2a30'; g.font = f(44, 650); g.fillText(name, w / 2, 51);
  if (sub) { g.fillStyle = '#5a6a70'; g.font = f(32, 400); g.fillText(sub, w / 2, 95); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, depthWrite: false, sizeAttenuation: false, toneMapped: false, fog: false }));
  s.userData.px = [w * 0.31, c.height * 0.31]; s.position.set(x, z, -y); s.renderOrder = 9; return s;
}
const labels = data.floors.map((f, k) => { const g = new THREE.Group(); f.labels.forEach((l) => g.add(label(l, f.level + (k === 4 && l.x > 14.2 ? 2 : 1.3)))); g.visible = false; overlay.add(g); return g; });

const spots = new THREE.Group(); places.filter((p, i) => places.findIndex((q) => Math.hypot(q.x - p.x, q.y - p.y) < 12) === i && Math.hypot(p.x - 10, p.y - 10) < 260).forEach((p) => spots.add(label(p, 16))); spots.add(label({ name: 'Your building', x: 10, y: 10 }, 40), label({ name: 'NH66', sub: 'Kannur–Calicut bypass', x: 62, y: -19 }, 3)); spots.visible = false; overlay.add(spots);

// ---- state ----------------------------------------------------------------
const S = { floor: null, doll: false, view: 'aerial', quad: false, walk: false, tour: null, evening: false, explode: 0, cut: null, cutPos: 50 };
const persp = new THREE.PerspectiveCamera(38, 1, 0.1, 2200);
const controls = new OrbitControls(persp, canvas); controls.enableDamping = true; controls.maxDistance = 900; controls.minDistance = 3; controls.maxPolarAngle = Math.PI * 0.55;
const FLAT = new Set(['front', 'pool', 'rear', 'ramp']);
const VIEWS = { aerial: ['Aerial 3D', [0.72, 0.62, 0.92]], iso: ['Isometric', [1, 1, 1]], area: ['Surroundings', [0.42, 0.62, 0.92]], front: ['Road front', [0, 0.04, 1]], pool: ['Pool side', [1, 0.04, 0]], rear: ['Rear', [0, 0.04, -1]], ramp: ['Ramp side', [-1, 0.04, 0]], top: ['Top', [0, 1, 0.0001]] };
let dirty = 3, fly = null;
// Isometric: a parallel camera that follows persp, so turning, zooming and panning work as in the other views.
const isoCam = new THREE.OrthographicCamera(), ISO_TILT = Math.acos(1 / Math.sqrt(3)), isoOn = () => S.view === 'iso' && !S.quad && !S.walk && !S.tour;
const halfHeight = () => persp.position.distanceTo(controls.target) * Math.tan(THREE.MathUtils.degToRad(persp.fov / 2));   // metres from the middle to the top of the picture
function syncIso() {
  const d = Math.max(400, persp.position.distanceTo(controls.target) * 1.7), hh = halfHeight(), hw = (hh * W) / H, dir = persp.position.clone().sub(controls.target).normalize();
  Object.assign(isoCam, { left: -hw, right: hw, top: hh, bottom: -hh, near: 1, far: d + 1400 }); isoCam.position.copy(controls.target).addScaledVector(dir, d); isoCam.lookAt(controls.target); isoCam.setViewOffset(W, H, 0, lift(), W, H); isoCam.updateMatrixWorld();
  scene.fog.near = d + 160; scene.fog.far = d + 900; return isoCam;
}
function isoPhotoCam() {                       // Photo needs a perspective camera: a very long lens from far away looks the same
  const c = new THREE.PerspectiveCamera(2, W / H, 1, 10), d = halfHeight() / Math.tan(THREE.MathUtils.degToRad(1)), near = persp.position.distanceTo(controls.target);
  c.position.copy(controls.target).addScaledVector(persp.position.clone().sub(controls.target).normalize(), d); c.lookAt(controls.target); c.near = Math.max(1, d - 600); c.far = d + 1400; c.userData.back = d - near; c.updateProjectionMatrix(); c.updateMatrixWorld(); return c;
}
function snapIso() {                           // after a turn, settle on the nearest of the four true isometric corners
  if (!isoOn() || fly) return; const from = controls.getAzimuthalAngle(), q = Math.PI / 2, to = Math.round((from - q / 2) / q) * q + q / 2; if (Math.abs(to - from) > 0.001) fly = { t: matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0, turn: [from, to] };
}
const touch = () => { dirty = 3; };
controls.addEventListener('change', touch); controls.addEventListener('end', snapIso);

function subject() {                          // what the camera should frame: centre and radius
  if (S.view === 'area') return { c: new THREE.Vector3(10, 0, 0), r: 112 };
  if (S.floor !== null) { const z = data.floors[S.floor].level, b = S.floor === 0; return { c: new THREE.Vector3(b ? 12 : 10, z + 1, b ? -13 : -11), r: b ? 18 : S.floor > 4 ? 14 : 15.5 }; }
  const top = 34 + S.explode * 9; return { c: new THREE.Vector3(10, top / 2 - 1, -11), r: Math.max(20, top / 2 + 3) };
}
const lift = () => (innerWidth < 760 ? 70 : 62);   // px the scene is raised so the toolbars don't cover it
function goto(name, instant) {
  S.view = name; controls.enableDamping = name !== 'iso'; controls.minPolarAngle = 0; controls.maxPolarAngle = Math.PI * 0.55; const { c, r } = subject(), d = new THREE.Vector3(...(name === 'aerial' && S.floor !== null ? [0.5, 1.25, 0.8] : VIEWS[name][1])).normalize(), asp = innerWidth / innerHeight, half = THREE.MathUtils.degToRad(persp.fov / 2);
  const dist = (r * (name === 'iso' && S.floor === null ? 1.24 : 1.08)) / Math.sin(Math.min(Math.atan(Math.tan(half) * (S.quad ? 0.68 : 1 - (2 * lift()) / innerHeight)), Math.atan(Math.tan(half) * asp)));
  const pos = c.clone().addScaledVector(d, Math.min(dist, 620));
  if (instant || matchMedia('(prefers-reduced-motion: reduce)').matches) { persp.position.copy(pos); controls.target.copy(c); controls.update(); }
  else fly = { t: 0, p0: persp.position.clone(), p1: pos, c0: controls.target.clone(), c1: c };
  ui();
}

const planes = { x: new THREE.Plane(new THREE.Vector3(-1, 0, 0)), y: new THREE.Plane(new THREE.Vector3(0, 0, -1)) };
const indoors = () => !outdoors() && (!S.tour || !SHOTS[S.tour.i]?.all);
const seen = (k) => !indoors() || Math.abs(k - S.floor) < 2 || (k === 4 && S.floor > 4);   // indoors: this floor, the slabs above and below, the pool deck below
function apply() {
  const inside = S.walk || S.tour, only = S.floor !== null && !inside, ex = inside ? 0 : S.explode;
  model.floors.forEach((g, k) => { g.visible = outdoors() ? k > 0 : inside ? seen(k) : !only || k <= S.floor; const real = k === S.floor ? spaces[SPACE[k]] : null; if (real && real.root.parent !== g) { g.add(real.root); real.root.position.y = data.levels[k]; } if (real) real.root.visible = true; g.userData.furniture.visible = !real && (!(inside && indoors()) || k === S.floor) && !(inside && S.floor === 1 && !indoors() && k > 3); g.position.y = k * ex; labels[k].visible = only && k === S.floor && !S.quad; labels[k].position.y = k * ex; });
  for (const s of Object.values(spaces)) if (S.floor === null || SPACE[S.floor] !== s.name) s.root.visible = false;
  if (S.floor !== null) openFloor(S.floor, data, ready);
  spots.visible = S.view === 'area' && !inside && !S.quad; around.userData.tall.visible = !S.quad && !S.cut; around.userData.next.forEach((t) => { t.visible = inside || !FLAT.has(S.view); });
  model.roof.visible = !only; model.roof.position.y = 10 * ex;
  model.cover.visible = !only || S.floor > 0; model.cover.position.y = ex;
  if (S.cut && !inside) {
    const t = S.cutPos / 100;
    planes.x.constant = -1.5 + t * 25; planes.y.constant = 1.5 - (1 - t) * 26;      // keep x < c, or z < c
    renderer.clippingPlanes = [planes[S.cut]]; cutOn.value = 1;
  } else { renderer.clippingPlanes = []; cutOn.value = 0; }
  document.body.classList.toggle('evening', S.evening); lighting(); renderer.shadowMap.needsUpdate = true; touch(); ui();
}

// ---- daylight and evening -------------------------------------------------
function lighting() {
  const e = S.evening, inside = S.walk || S.tour, whole = !inside && S.floor === null;
  scene.background = e ? SKY.eve : SKY.day; scene.fog.color.set(e ? '#8d6a6c' : '#d9e4e0');
  sun.color.set(e ? '#ff9a5e' : '#ffe9c4'); sun.intensity = e ? 0.55 : 3.3; hemi.color.set(e ? '#7f8fc4' : '#ffffff'); hemi.groundColor.set(e ? '#5a4030' : '#d8c8ac');
  hemi.intensity = e ? 0.55 : inside ? 1.5 : 1.1; scene.environmentIntensity = e ? 0.14 : 0.42; renderer.toneMappingExposure = !inside ? 1 : indoors() ? 1.15 : 0.88;
  M.glow.emissiveIntensity = e ? 3 : 0.5; M.flame.emissiveIntensity = e ? 4 : 1.5; M.glass.emissiveIntensity = e && whole ? 0.75 : 0; M.glass.opacity = e && whole ? 0.55 : 0.3; M.water.emissiveIntensity = e ? 0.55 : 0; M.lampshade.emissiveIntensity = e ? 1.3 : 0.5; facade.emissiveIntensity = e ? 0.9 : 0;
}
// Slow machine: lower the drawing resolution one step at a time until movement is smooth.
const STEPS = [Math.min(devicePixelRatio, 2), 1, 0.8].filter((r, i, a) => !i || r < a[i - 1]); let step = 0, slow = 0, run = 0, beat = 1 / 60;   // beat: the screen's own frame time, measured while nothing is drawn
let sharp = false;                             // at rest the picture is always redrawn at full resolution
function setRatio(full) { sharp = full; renderer.setPixelRatio(STEPS[full ? 0 : step]); renderer.setSize(W, H, false); composer?.setSize(W, H); }
function pace(raw) {
  if (raw > 0.2) { run = slow = 0; return; } run++; if (raw > beat * 1.3 + 0.001) slow++;
  if (run >= 45) { if (slow > 25 && step < STEPS.length - 1) { step++; setRatio(false); } run = slow = 0; }
}
function placeBulbs() {                       // six real lights, moved to the lamps that matter most
  const k = S.floor, air = !S.quad && S.evening && (k === null || (k === 1 && (outdoors() || !indoors()))), list = air ? ENTRY_LAMPS : k === null || S.quad ? [] : lamps[k], power = room ? 0 : S.evening ? 13 : S.walk || S.tour ? 2.5 : 0; let use = [];
  if (power && list.length) {
    if (S.walk || S.tour) use = [...list].sort((a, b) => Math.hypot(a[0] - persp.position.x, a[1] + persp.position.z) - Math.hypot(b[0] - persp.position.x, b[1] + persp.position.z)).slice(0, 6);
    else { use = [list[0]]; while (use.length < Math.min(6, list.length)) { let best = null, bd = -1; for (const l of list) { const d = Math.min(...use.map((u) => Math.hypot(u[0] - l[0], u[1] - l[1]))); if (d > bd) { bd = d; best = l; } } use.push(best); } }
  }
  bulbs.forEach((l, i) => { const u = use[i]; l.visible = use.length > 0; l.intensity = u ? power : 0; if (u) l.position.set(u[0], (air ? 0 : data.floors[k].level) + u[2], -u[1]); });
}

// ---- walking --------------------------------------------------------------
const keys = new Set(), look = { yaw: 0, pitch: 0 }, SPAWN = [[8, 12], [9.565, -5.9], [11, 3], [11, 3], [10.5, 3], [7.5, 7], [7.5, 7], [7.5, 7], [7.5, 7], [7.3, 3]];
const inside = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [d, e] = r[j]; if (b > y !== e > y && x < ((d - a) * (y - b)) / (e - b) + a) c = !c; } return c; };
const inPolys = (x, y, ps) => ps.some(([e, ...h]) => inside(x, y, e) && !h.some((q) => inside(x, y, q)));
const outdoors = () => S.walk && S.floor === 1 && !inside(persp.position.x, -persp.position.z, data.floors[1].slab[0][0]);   // walking in the grounds
const openAir = (x, y) => S.floor === 1 && !inside(x, y, data.floors[1].slab[0][0]) && inside(x, y, data.site.plot[0]) && !inPolys(x, y, data.site.rampPoly) && !inPolys(x, y, data.site.fence);
function blocked(x, y) {
  const f = data.floors[S.floor];
  if (S.floor === 1 && outSolids.some(([a, b, c, d]) => x > a - 0.18 && x < c + 0.18 && y > b - 0.18 && y < d + 0.18)) return true;
  for (let i = 0; i < 8; i++) {
    const px = x + Math.cos((i * Math.PI) / 4) * 0.22, py = y + Math.sin((i * Math.PI) / 4) * 0.22;
    if ((!inPolys(px, py, f.slab) && !openAir(px, py)) || inPolys(px, py, f.walls) || inPolys(px, py, f.wallsOut) || inPolys(px, py, f.cols) || (f.low && inPolys(px, py, f.low))) return true;
    if (S.floor === 4 && px > 14.15) return true;   // the raised deck is reached by steps
  }
  if (solids[S.floor].some(([a, b, c, d, h]) => h > 0.25 && x > a - 0.18 && x < c + 0.18 && y > b - 0.18 && y < d + 0.18)) return true;
  if (S.floor === 1 && Math.abs(y - 0.11) < 0.9 && x > DOOR[0] + 0.55 && x < DOOR[1] - 0.55) return false;   // through the main doors
  return f.win.some(([a, b, c, d]) => { const L2 = (c - a) ** 2 + (d - b) ** 2, t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / L2)); return Math.hypot(x - a - t * (c - a), y - b - t * (d - b)) < 0.3; });
}
function spawn() { const [x, y] = SPAWN[S.floor]; S.out = S.floor === 1; persp.position.set(x, (S.floor === 1 ? groundAt(x, y) : data.floors[S.floor].level) + 1.62, -y); look.yaw = 0; look.pitch = -0.04; }
function setWalk(on) {
  if (S.tour) endTour(); S.walk = on; controls.enabled = !on; keys.clear(); fly = null;
  if (on) { S.quad = false; S.cut = null; S.explode = 0; if (S.floor === null) S.floor = 1; persp.fov = 68; spawn(); }
  else persp.fov = 38;
  persp.updateProjectionMatrix(); apply(); if (!on) goto('aerial', true);
}
// ---- guided tour ----------------------------------------------------------
const TOTAL = SHOTS.reduce((a, q) => a + q.secs, 0), ease = (t) => t * t * (3 - 2 * t);
function startTour() { if (S.walk) setWalk(false); Object.assign(S, { quad: false, cut: null, explode: 0, tour: { i: -1, t: 0 } }); controls.enabled = false; fly = null; persp.fov = W < H ? 80 : 62; nextShot(); }
function nextShot() { const T = S.tour; T.i++; T.t = 0; if (T.i >= SHOTS.length) { endTour(); S.floor = null; apply(); goto('aerial', true); return; } S.floor = SHOTS[T.i].floor; $('#caption b').textContent = SHOTS[T.i].name; $('#caption span').textContent = data.floors[S.floor].name; apply(); for (const q of SHOTS.slice(T.i + 1, T.i + 5)) openFloor(q.floor, data, ready); }
function endTour() { S.tour = null; controls.enabled = true; persp.fov = 38; $('#fade').style.opacity = 0; }
function stopTour() { endTour(); S.floor = null; apply(); goto('aerial', true); }
function stepTour(dt) {
  const T = S.tour; T.t += dt; let q = SHOTS[T.i]; if (T.t >= q.secs) { nextShot(); if (!S.tour) return; q = SHOTS[S.tour.i]; }
  const u = S.tour.t / q.secs, e = 0.35 * u + 0.65 * ease(u), z = data.floors[q.floor].level, at = (a, b) => new THREE.Vector3(a[0] + (b[0] - a[0]) * e, z + a[2] + (b[2] - a[2]) * e, -(a[1] + (b[1] - a[1]) * e));
  persp.position.copy(at(q.from, q.to)); persp.lookAt(at(q.look, q.lookTo));
  $('#fade').style.opacity = Math.max(0, 1 - S.tour.t / 0.4, 1 - (q.secs - S.tour.t) / 0.4); $('#bar').style.width = `${(100 * (SHOTS.slice(0, S.tour.i).reduce((a, w) => a + w.secs, 0) + S.tour.t)) / TOTAL}%`; touch();
}
// ---- photo ------------------------------------------------------------------
let photo = null, photoOpen = false;
async function openPhoto() {
  if (photoOpen || S.quad) return; photoOpen = true; const box = $('#photo'), say = $('#photo span'), canvas = document.createElement('canvas'); document.querySelectorAll('#photo canvas').forEach((c) => c.remove()); box.prepend(canvas); box.hidden = false; $('#photo-save').hidden = true; say.textContent = 'Getting the room ready…'; roomLight();
  const f = Math.min(1, 1280 / W, 800 / H), lens = isoOn() ? isoPhotoCam() : persp, inside = !!(S.walk || S.tour), all = S.floor === null || S.quad ? [] : room ? [...room.lamps].sort((a, b) => Math.hypot(a[0] - persp.position.x, a[1] + persp.position.z) - Math.hypot(b[0] - persp.position.x, b[1] + persp.position.z)).slice(0, 8).map(([x, y, z, i]) => [x, data.levels[S.floor] + z, -y, i]) : lamps[S.floor].map(([x, y, z]) => [x, data.levels[S.floor] + z, -y, 0.9]);
  const windows = []; if (inside && !(S.tour && SHOTS[S.tour.i].all)) for (const [x0, y0, x1, y1, sill, head] of [...data.floors[S.floor].win, ...(S.floor === 1 ? [[14.05, 16.15, 14.05, 18.18, 0, 2.4]] : [])]) {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, h = (sill + head) / 2; if (Math.hypot(cx - persp.position.x, cy + persp.position.z) > 9) continue;
    let nx = y1 - y0, ny = x0 - x1; const len = Math.hypot(nx, ny); nx /= len; ny /= len; if (inPolys(cx + nx * 0.6, cy + ny * 0.6, data.floors[S.floor].slab) === false) { nx = -nx; ny = -ny; }
    const lv = data.floors[S.floor].level; windows.push({ width: len, height: head - sill, at: [cx - nx * 0.12, lv + h, -(cy - ny * 0.12)], to: [cx + nx, lv + h, -(cy + ny)] });
  }
  await new Promise((ok) => setTimeout(ok, 60)); const t0 = performance.now();
  try {
    const { takePhoto, thumb } = await import('./photo.js'); draw(); const look = inside ? thumb(renderer.domElement) : null;
    const p = await takePhoto({ renderer, scene, camera: lens, canvas, width: Math.round(W * f), height: Math.round(H * f), sun, evening: S.evening, lamps: all, windows, exposure: room ? renderer.toneMappingExposure : inside ? 5 : S.evening ? 4 : 1.15, look, samples: 64, onProgress: (stage, v) => {
      if (stage === 'done') { say.textContent = `Finished in ${Math.max(1, Math.round((performance.now() - t0) / 60000))} min`; $('#photo-save').hidden = false; }
      else if (stage === 'rendering') { say.textContent = `Taking the photo: ${Math.round((v ?? 0) * 100)}%`; $('#photo-save').hidden = false; } else if (stage === 'smoothing') { say.textContent = 'Smoothing the photo…'; $('#photo-save').hidden = true; } else if (stage !== 'denoising') say.textContent = 'Getting the room ready…'; } });
    if (photoOpen) photo = p; else p.stop();
  } catch (e) { console.error(e); say.textContent = e.message.startsWith('This browser') ? e.message : 'The photo could not be made on this device.'; }
}
function closePhoto() { photo?.stop(); photo = null; photoOpen = false; $('#photo').hidden = true; touch(); }
$('#photo-close').onclick = closePhoto;
$('#photo-save').onclick = async () => { const b = await photo?.save(); if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${(room?.name ?? 'building')}-photo.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
addEventListener('keydown', (e) => { if (S.walk && MOVE.includes(e.code)) { keys.add(e.code); e.preventDefault(); touch(); } if (e.code === 'Escape') { if (photoOpen) closePhoto(); else if (S.spec) showSpec(false); else if (S.walk) setWalk(false); else if (S.tour) stopTour(); } });
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
document.querySelectorAll('#walkpad button').forEach((b) => { b.onpointerdown = (e) => { b.setPointerCapture(e.pointerId); keys.add(b.dataset.k); touch(); }; b.onpointerup = b.onpointercancel = () => keys.delete(b.dataset.k); });
let drag = null;
canvas.addEventListener('pointerdown', (e) => { if (S.walk) { drag = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); } else fly = null; });
canvas.addEventListener('pointermove', (e) => { if (!S.walk || !drag) return; look.yaw += (e.clientX - drag[0]) * 0.004; look.pitch = Math.max(-1.2, Math.min(1.2, look.pitch + (e.clientY - drag[1]) * 0.004)); drag = [e.clientX, e.clientY]; touch(); });
canvas.addEventListener('pointerup', () => { drag = null; });
function stepWalk(dt) {
  const on = (a, b) => (keys.has(a) || keys.has(b) ? 1 : 0), f = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'), s = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft');
  if (f || s) {
    const v = (2.6 * dt) / Math.hypot(f, s), sn = Math.sin(look.yaw), cs = Math.cos(look.yaw), dx = (-sn * f + cs * s) * v, dy = (cs * f + sn * s) * v, x = persp.position.x, y = -persp.position.z;
    if (!blocked(x + dx, y)) persp.position.x += dx; if (!blocked(persp.position.x, y + dy)) persp.position.z -= dy; touch();
  }
  if (S.floor === 1) { const to = groundAt(persp.position.x, -persp.position.z) + 1.62, h = persp.position.y; if (Math.abs(to - h) > 0.002) { persp.position.y += (to - h) * Math.min(1, dt * 9); touch(); } const o = outdoors(); if (o !== S.out) { S.out = o; apply(); } }
  persp.rotation.set(look.pitch, look.yaw, 0, 'YXZ');
}

// ---- interface ------------------------------------------------------------
const SHORT = ['B', 'G', '1', '2', '3', '4', '5', '6', '7', 'T'];
function btn(parent, text, fn, attr = {}) { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = text; b.onclick = fn; Object.assign(b.dataset, attr); $(parent).append(b); return b; }
btn('#floors', '<span class="l">Whole building</span><span class="s">All</span>', () => { leave(); pick(null); }, { f: 'all' });
for (let k = 9; k >= 0; k--) btn('#floors', `<span class="l">${data.floors[k].name}</span><span class="s">${SHORT[k]}</span>`, () => { pick(k); if (!S.doll) showSpec(true); }, { f: k }).setAttribute('aria-label', data.floors[k].name);
for (const v in VIEWS) btn('#views', VIEWS[v][0], () => { leave(); if (S.quad) S.quad = false; if (v === 'area') Object.assign(S, { floor: null, cut: null, explode: 0 }); S.view = v; apply(); goto(v); }, { v });
btn('#tools', 'Dollhouse', () => {               // one floor with everything above it lifted off; the floor list then changes floors without opening the details
  leave(); const on = !S.doll; Object.assign(S, { quad: false, cut: null, explode: 0, doll: on, spec: false, floor: on ? S.floor ?? 5 : null }); apply(); goto('aerial');
}, { t: 'doll' });
btn('#tools', 'Tour', () => (S.tour ? stopTour() : startTour()), { t: 'tour' });
btn('#tools', 'Photo', () => openPhoto(), { id: 'photo-open' });
btn('#tools', 'Evening', () => { S.evening = !S.evening; apply(); }, { t: 'evening' });
btn('#tools', 'Section cut', () => { leave(); S.cut = S.cut ? null : 'x'; if (S.cut) { S.explode = 0; S.floor = null; S.cutPos = 25.4; } apply(); goto(S.cut ? 'pool' : 'aerial'); }, { t: 'cut' });
btn('#tools', 'Exploded', () => { leave(); S.explode = S.explode ? 0 : 3; if (S.explode) { S.cut = null; S.floor = null; } apply(); goto(S.view === 'iso' ? 'iso' : 'aerial'); }, { t: 'explode' });
btn('#tools', '4 views', () => { leave(); S.quad = !S.quad; apply(); goto('aerial', true); }, { t: 'quad' });
btn('#tools', 'Walk inside', () => setWalk(!S.walk), { t: 'walk' });
$('#stop').onclick = () => stopTour(); $('#tour-photo').onclick = () => openPhoto();
$('#axis').onclick = () => { S.cut = S.cut === 'x' ? 'y' : 'x'; S.cutPos = S.cut === 'x' ? 25.4 : 70; apply(); goto(S.cut === 'x' ? 'pool' : 'front'); };
$('#range').oninput = (e) => { if (S.cut) S.cutPos = +e.target.value; else S.explode = Math.max(0.3, +e.target.value / 16); apply(); };
function showSpec(on) { S.spec = on; ui(); if (on) { $('#spec-body').scrollTop = 0; } }
$('#spec-close').onclick = () => { showSpec(false); $(`[data-f="${S.floor}"]`)?.focus(); };
$('#info').addEventListener('click', (e) => { if (e.target.closest('button')) showSpec(true); });
let press = null; const ray = new THREE.Raycaster();                       // a click (not a drag) on the building opens that floor
canvas.addEventListener('pointerdown', (e) => { press = e.isPrimary && e.button === 0 ? [e.clientX, e.clientY] : null; });
canvas.addEventListener('pointerup', (e) => {
  if (!press || Math.hypot(e.clientX - press[0], e.clientY - press[1]) > 5 || S.walk || S.tour || S.quad || S.cut) return; press = null;
  ray.setFromCamera(new THREE.Vector2((e.clientX / W) * 2 - 1, 1 - (e.clientY / H) * 2), isoOn() ? syncIso() : persp); ray.near = isoOn() ? 0 : persp.near;
  const hit = ray.intersectObjects([...model.floors, model.roof].filter((g) => g.visible), true).find((h) => { for (let o = h.object; o; o = o.parent) if (!o.visible) return false; return true; }); if (!hit) return;
  let o = hit.object; while (o && o.userData.k === undefined) o = o.parent; const k = o ? o.userData.k : 9;
  if (S.floor === null) pick(k); showSpec(true);
});
function leave() { if (S.walk) setWalk(false); if (S.tour) stopTour(); }
function pick(k) { if (S.tour) stopTour(); S.floor = k; if (S.walk) { spawn(); apply(); return; } if (k !== null) { S.explode = 0; S.cut = null; } apply(); goto(k === null ? 'aerial' : S.view === 'top' || S.view === 'iso' ? S.view : 'aerial'); }
const n = (v, d = 2) => v.toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });
function ui() {
  if (S.floor === null || S.walk || S.tour || S.quad || S.cut || S.explode) S.doll = false;
  document.querySelectorAll('[data-f]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.f === (S.floor === null ? 'all' : String(S.floor))));
  document.querySelectorAll('[data-v]').forEach((b) => b.setAttribute('aria-pressed', !S.walk && !S.tour && !S.quad && b.dataset.v === S.view));
  document.querySelectorAll('[data-t]').forEach((b) => b.setAttribute('aria-pressed', !!S[b.dataset.t]));
  $('#quad').hidden = !S.quad; $('#walkpad').hidden = !S.walk; $('#caption').hidden = !S.tour; $('footer').hidden = !!S.tour; $('#floors').hidden = !!S.tour; $('#slider').hidden = !(S.cut || S.explode) || S.walk;
  $('#slider label').textContent = S.cut ? 'Move the cut' : 'Spacing'; $('#axis').hidden = !S.cut; $('#axis').textContent = 'Turn cut 90°'; $('#range').value = S.cut ? S.cutPos : S.explode * 16;
  const f = S.floor === null ? null : data.floors[S.floor];
  $('#info').innerHTML = f
    ? `<h2>${f.name}</h2><dl><dt>Area</dt><dd>${n(f.area)} m²</dd><dt></dt><dd>${n(f.sqft, 0)} sq ft</dd><dt>Floor level</dt><dd>${f.level > 0 ? '+' : '−'}${n(Math.abs(f.level))} m</dd><dt>Floor to floor</dt><dd>${n(f.height)} m</dd></dl><button type="button">Engineering details</button>`
    : '<h2>Whole building</h2><dl><dt>Floors</dt><dd>B + G + 7</dd><dt>Hotel rooms</dt><dd>32</dd><dt>Lifts / stairs</dt><dd>2 / 2</dd><dt>Terrace level</dt><dd>+27.75 m</dd></dl>';
  if (!f || S.walk || S.tour || S.quad) S.spec = false; $('#spec').hidden = !S.spec; if (S.spec && $('#spec').dataset.k !== String(S.floor)) { $('#spec').dataset.k = S.floor; $('#spec-name').textContent = f.name; $('#spec-body').innerHTML = detailsHTML(f, S.floor); }
  $('#info').hidden = S.quad || !!S.tour || S.spec;
}

// ---- drawing --------------------------------------------------------------
const ortho = [[0, 1, 0], [0, 0, 1], [1, 0, 0]].map((d, i) => { const c = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 300); c.userData.d = new THREE.Vector3(...d); if (!i) c.up.set(0, 0, -1); return c; });
let W = 0, H = 0, composer = null;
function makeComposer() { composer = new SoftShading(renderer); composer.setSize(W, H); }   // corner and contact shading (skipped on phones)
function resize() { const first = !W; W = innerWidth; H = innerHeight; renderer.setSize(W, H, false); composer?.setSize(W, H); setTimeout(touch, 50); if (!first && !S.walk && S.view) { persp.aspect = W / H; } touch(); }
addEventListener('resize', resize);
function sizeLabels(cam, h) { if (S.walk || S.tour || (S.floor === null && !spots.visible)) return; const k = (2 * (cam.isOrthographicCamera ? cam.top : Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)))) / h, m = (W < 760 ? 0.72 : 1) * (cam.isOrthographicCamera ? 0.75 : 1); (spots.visible ? spots : labels[S.floor]).children.forEach((s) => s.scale.set(s.userData.px[0] * k * m, s.userData.px[1] * k * m, 1)); }
const eye = { key: '', e: 1 };
let room = null;                              // the realistic room whose calculated light is in use
function roomLight() {
  lighting(); scene.backgroundIntensity = 1; const inside = !!(S.walk || S.tour), base = renderer.toneMappingExposure, hemi0 = hemi.intensity; room = null;
  if (S.floor !== null && !S.quad && !S.explode && !(S.tour && SHOTS[S.tour.i].all) && !outdoors()) { bulbs.forEach((l) => { l.intensity = 0; }); room = useRoom(renderer, scene, persp, S.floor, data.levels, inside, S.evening, studio); } else { const near = S.floor === 1 && inside && !S.explode && spaces[SPACE[1]]; useRoom(renderer, scene, persp, near ? 1 : -1, data.levels, false, S.evening, studio); if (near) { near.tops.forEach((o) => { o.visible = true; }); volume.volGain.value *= S.evening ? 3 : 1.8; } }   // rooms glow through the open doors
  if (room) {                                 // exposed for what is around the camera, easing as you walk between rooms
    const mode = S.evening ? 'eve' : 'day', typical = room.info[mode], want = (room.fine ? 0.44 : 0.52) / Math.min(Math.max(room.bright, typical * 0.35), typical * 3.5), key = `${mode}${S.floor}${S.tour?.i}${S.walk}`;
    if (key !== eye.key) { eye.key = key; eye.e = want; } else eye.e *= (want / eye.e) ** 0.07; if (Math.abs(want / eye.e - 1) > 0.02) touch(); const e = eye.e; renderer.toneMappingExposure = e; hemi.intensity = (hemi0 * base) / e; if (S.evening) { sun.intensity *= base / e; scene.backgroundIntensity = base / e; } }   // exposed for the room, as a camera would be
}
function depthRange() {                       // in the straight-on views, neighbours between the camera and the plot are left out
  const inside = S.walk || S.tour, d = persp.position.distanceTo(controls.target); persp.near = inside ? 0.1 : FLAT.has(S.view) && !S.quad ? Math.max(0.3, Math.min(d - 46, d * 0.6)) : Math.max(0.3, d * 0.02);
  scene.fog.near = inside ? 160 : d + 160; scene.fog.far = inside ? 800 : d + 900;
}
function shadowRange() { const c = sun.shadow.camera, R = S.walk || S.tour || S.floor !== null ? 34 : S.view === 'area' ? 190 : 80; if (c.right === R) return; Object.assign(c, { left: -R, right: R, top: R, bottom: -R, near: R > 34 ? -160 : 5, far: R > 34 ? 330 : 130 }); c.updateProjectionMatrix(); sun.shadow.normalBias = R > 100 ? 0.12 : R > 34 ? 0.06 : 0.04; renderer.shadowMap.needsUpdate = true; }
function draw() {
  shadowRange();
  renderer.setScissorTest(S.quad); persp.aspect = W / H; depthRange(); roomLight(); placeBulbs(); if (S.walk || S.tour) persp.clearViewOffset(); else if (S.quad) persp.setViewOffset(W, H, 0, H * 0.12, W, H); else persp.setViewOffset(W, H, 0, lift(), W, H); persp.updateProjectionMatrix();
  if (!S.quad) { const cam = isoOn() ? syncIso() : persp; renderer.setViewport(0, 0, W, H); sizeLabels(cam, H); if (composer && W > 760) composer.render(scene, cam); else renderer.render(scene, cam); if ((S.floor !== null || spots.visible) && !S.walk && !S.tour) { renderer.autoClear = false; renderer.render(overlay, cam); renderer.autoClear = true; } return; }
  const w = W / 2, h = H / 2, { c } = subject(), fog = scene.fog; scene.fog = null;
  ortho.forEach((cam, i) => {
    const R = i ? 22 + S.explode * 5 : 19, a = w / h, hh = a < 1 ? R / a : R, u = (2 * hh) / h, sx = i === 1 || W < 760 ? 0 : 80 * u, sy = i === 2 ? 52 * u : 0;   // shifted clear of the floor list and toolbars
    const ctr = i ? new THREE.Vector3(10, 15 + S.explode * 5, -11) : c;
    Object.assign(cam, { left: -hh * a - sx, right: hh * a - sx, top: hh - sy, bottom: -hh - sy }); cam.position.copy(ctr).addScaledVector(cam.userData.d, 120); cam.lookAt(ctr); cam.updateProjectionMatrix();
    const x = i % 2 ? w : 0, y = i < 2 ? h : 0; renderer.setViewport(x, y, w, h); renderer.setScissor(x, y, w, h); renderer.render(scene, cam);
  });
  scene.fog = fog; renderer.setViewport(w, 0, w, h); renderer.setScissor(w, 0, w, h); renderer.render(scene, persp);
}
let last = performance.now();
function frame(now) {
  const raw = (now - last) / 1000, dt = Math.min(raw, 0.05); last = now; if (photoOpen) { requestAnimationFrame(frame); return; }
  if (fly?.turn) { fly.t = Math.min(1, fly.t + Math.min(raw, 0.15) / 0.4); const a = fly.turn[0] + (fly.turn[1] - fly.turn[0]) * ease(fly.t); persp.position.setFromSphericalCoords(persp.position.distanceTo(controls.target), ISO_TILT, a).add(controls.target); if (fly.t === 1) fly = null; touch(); }
  else if (fly) { fly.t = Math.min(1, fly.t + Math.min(raw, 0.15) / 0.9); const e = fly.t < 0.5 ? 4 * fly.t ** 3 : 1 - (-2 * fly.t + 2) ** 3 / 2; persp.position.lerpVectors(fly.p0, fly.p1, e); controls.target.lerpVectors(fly.c0, fly.c1, e); if (fly.t === 1) fly = null; touch(); }
  if (S.tour) stepTour(Math.min(raw, 0.25)); else if (S.walk) stepWalk(Math.min(raw, 0.1)); else { if (isoOn() && !fly) controls.minPolarAngle = controls.maxPolarAngle = ISO_TILT; controls.update(); }
  if (dirty > 0) { if (sharp) setRatio(false); dirty--; draw(); pace(raw); } else { run = slow = 0; if (raw < 0.05) beat += (raw - beat) * 0.1; if (!sharp && step) { setRatio(true); draw(); } }
  requestAnimationFrame(frame);
}
renderer.shadowMap.autoUpdate = false;
resize(); if (W > 760) makeComposer(); goto('aerial', true); apply(); requestAnimationFrame(frame);
const refresh = () => { renderer.shadowMap.needsUpdate = true; forget(); touch(); };
function ready(k) { if (k === S.floor || SPACE[k] === SPACE[S.floor]) apply(); refresh(); }
{ const e = ENTRANCES(); Promise.all([assemble(e.gateway, 'gateway'), assemble(e.porches, 'porches')]).then(([g, p]) => { model.site.add(g.root); model.floors[1].add(p.root); p.root.position.y = 0; refresh(); }).catch(console.error); }
THREE.DefaultLoadingManager.onLoad = refresh;
if (import.meta.env.DEV) window.__app = { S, isoCam, controls, goto, apply, around, spaces, room: () => room, openPhoto, closePhoto, photo: () => photo, persp, renderer, scene, blocked, SPAWN, draw, solids, SHOTS, stepTour, startTour, stopTour, nextShot, ratio: () => STEPS[step], beat: () => beat, level: (n) => { step = n; setRatio(false); }, soft: () => composer };
