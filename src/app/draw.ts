// Light, exposure and the drawing of one picture. The numbers match the view in every mode, so change them with care.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SoftShading } from '../shading.js';
import { cutOn, M, photosOf, volume } from '../materials.js';
import { lamps } from '../interior.js';
import { ENTRY_LAMPS } from '../entrance.js';
import { SHOTS } from '../tour.js';
import { useRoom, spaces } from '../realrooms.js';
import { SPACE } from '../spaces.js';
import { phone } from '../device.js';
import { facade } from '../surroundings.js';
import { engine } from './engine';
import { drawsWith, FEW_LAMPS } from './shaders';
import { chooseLevels } from './lod';
import { activeCamera, calm, data, FLAT, indoors, isoOn, labels, lift, live, overlay, persp, spots, subject, target, touch } from './rig';
import { isInside, outdoors, S } from './store';

export const lights = {} as { sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight; bulbs: THREE.PointLight[] };
const sky = (stops: [number, string][]) => { const c = document.createElement('canvas'); c.width = 4; c.height = 512; const g = c.getContext('2d')!, l = g.createLinearGradient(0, 0, 0, 512); stops.forEach(([o, k]) => l.addColorStop(o, k)); g.fillStyle = l; g.fillRect(0, 0, 4, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const SKY = { day: sky([[0, '#86b4d6'], [0.55, '#d6e6ea'], [1, '#e9e6d6']]), eve: sky([[0, '#3b4274'], [0.13, '#94628a'], [0.27, '#e8946a'], [0.5, '#f5c08a'], [1, '#f0b27a']]) }, FOG = new THREE.Fog('#d9e4e0', 150, 330);
const planes = { x: new THREE.Plane(new THREE.Vector3(-1, 0, 0)), y: new THREE.Plane(new THREE.Vector3(0, 0, -1)) };
const quadCams = [[0, 1, 0], [0, 0, 1], [1, 0, 0]].map((d, i) => { const c = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 300); c.userData.d = new THREE.Vector3(...d); if (!i) c.up.set(0, 0, -1); return c; });
export interface Room { name: string; lamps: number[][]; info: any; bright: number; fine: boolean }
export let room: Room | null = null;           // the realistic room whose calculated light is in use
let studio: THREE.Texture, composer: any = null, R = 0; const eye = { key: '', e: 1 };

export function begin(gl: THREE.WebGLRenderer, scene: THREE.Scene) {
  const pm = new THREE.PMREMGenerator(gl); studio = scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); scene.fog = FOG; gl.shadowMap.autoUpdate = false; live.shadows = () => { gl.shadowMap.needsUpdate = true; };
  gl.debug.checkShaderErrors = import.meta.env.DEV;   // reading the reports makes the page wait for the graphics card
  engineGL = gl; fit(); drawsWith(() => (composer && soft() ? composer.color : null), () => lights.bulbs);
}
let engineGL: THREE.WebGLRenderer; const soft = () => !phone && live.W > 760;
export function fit() { if (!composer && soft()) composer = new SoftShading(engineGL); composer?.setSize(live.W, live.H); }   // corner and contact shading (skipped on phones, also when held sideways)
export const scaled = (k: number) => { if (!composer || !soft()) return false; composer.use(k); return true; };   // draws the scene smaller and enlarges it; the page's own picture keeps its size, so nothing blinks
// Gets a floor's materials ready in the background, so opening it does not make the picture stop.
export async function warm(root: THREE.Object3D, most = 3000) {
  const { gl, scene } = engine; if (!gl) return; gl.setRenderTarget(composer && soft() ? composer.color : null); const done = gl.compileAsync(root, persp, scene); gl.setRenderTarget(null);
  await Promise.race([done, new Promise((ok) => setTimeout(ok, most))]);
}
// Sends shapes and pictures to the graphics card a few at a time. All at once, the first picture of a floor would take half a second.
export async function upload(root: THREE.Object3D, shapes: (m: THREE.Mesh) => THREE.BufferGeometry[], rest: () => Promise<void> = async () => {}) {
  const { gl } = engine; if (!gl) return; const plain = new THREE.MeshBasicMaterial(), tiny = new THREE.WebGLRenderTarget(1, 1), scene = new THREE.Scene(), cam = new THREE.Camera(), geos = new Set<THREE.BufferGeometry>(), maps = new Set<THREE.Texture>(), pause = () => new Promise((ok) => setTimeout(ok, 12)).then(rest);
  root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; shapes(m).forEach((g) => geos.add(g)); for (const v of Object.values(m.material)) if ((v as THREE.Texture)?.isTexture && (v as THREE.Texture).image) maps.add(v as THREE.Texture); });
  for (const t of maps) { gl.initTexture(t); await pause(); }
  let size = 0; const send = () => { const was = gl.getRenderTarget(), auto = gl.shadowMap.needsUpdate; gl.shadowMap.needsUpdate = false; gl.setRenderTarget(tiny); gl.render(scene, cam); gl.setRenderTarget(was); gl.shadowMap.needsUpdate = auto; scene.clear(); size = 0; };
  for (const g of geos) { const m = new THREE.Mesh(g, plain); m.frustumCulled = false; scene.add(m); size += g.attributes.position.count; if (size > 60000) { send(); await pause(); } }
  send(); plain.dispose(); tiny.dispose();
}
const byDistance = (a: number[], b: number[]) => Math.hypot(a[0] - persp.position.x, a[1] + persp.position.z) - Math.hypot(b[0] - persp.position.x, b[1] + persp.position.z);

function lighting(gl: THREE.WebGLRenderer, scene: THREE.Scene) {
  const s = S(), e = s.evening, inside = isInside(s), whole = !inside && s.floor === null, { sun, hemi } = lights, m = M as Record<string, THREE.MeshStandardMaterial>;
  scene.background = e ? SKY.eve : SKY.day; scene.backgroundIntensity = 1; FOG.color.set(e ? '#c08a78' : '#d9e4e0');
  sun.color.set(e ? '#ff9a5e' : '#ffe9c4'); sun.intensity = e ? 0.55 : 3.3; hemi.color.set(e ? '#7f8fc4' : '#ffffff'); hemi.groundColor.set(e ? '#5a4030' : '#d8c8ac'); if (e && whole) { sun.color.set('#ffa468'); sun.intensity = 1.7; hemi.color.set('#b3a3bd'); }
  hemi.intensity = e ? (whole ? 0.8 : 0.55) : inside ? 1.5 : 1.1; scene.environmentIntensity = e ? 0.14 : 0.42; gl.toneMappingExposure = !inside ? 1 : indoors() ? 1.15 : 0.88;
  m.glow.emissiveIntensity = e ? 3 : 0.5; m.flame.emissiveIntensity = e ? 4 : 1.5; m.glass.emissiveIntensity = e && whole ? 0.75 : 0; m.glass.opacity = e && whole ? 0.55 : 0.3; m.water.emissiveIntensity = e ? 0.55 : 0; m.lampshade.emissiveIntensity = e ? 1.3 : 0.5; (facade as THREE.MeshStandardMaterial).emissiveIntensity = e ? 0.9 : 0;
  if (s.cut && !inside) { const t = s.cutPos / 100; planes.x.constant = -1.5 + t * 25; planes.y.constant = 1.5 - (1 - t) * 26; gl.clippingPlanes = [planes[s.cut]]; cutOn.value = 1; } else { if (gl.clippingPlanes.length) gl.clippingPlanes = []; cutOn.value = 0; }      // keep x < c, or z < c
}
export function roomLight(gl: THREE.WebGLRenderer, scene: THREE.Scene) {
  lighting(gl, scene); const s = S(), inside = isInside(s), base = gl.toneMappingExposure, { sun, hemi, bulbs } = lights, hemi0 = hemi.intensity; room = null;
  if (s.floor !== null && !s.quad && !s.explode && !(s.tour !== null && (SHOTS[s.tour] as any).all) && !outdoors(s)) { bulbs.forEach((l) => { l.intensity = 0; }); room = useRoom(gl, scene, persp, s.floor, data.levels, inside, s.evening, studio) as Room | null; }
  else { const near = s.floor === 1 && inside && !s.explode && (spaces as any)[SPACE[1] as string]; useRoom(gl, scene, persp, near ? 1 : -1, data.levels, false, s.evening, studio); if (near) { near.tops.forEach((o: THREE.Object3D) => { o.visible = true; }); volume.volGain.value *= s.evening ? 3 : 1.8; } }   // rooms glow through the open doors
  if (room) {                                 // exposed for what is around the camera, easing as you walk between rooms
    const mode = s.evening ? 'eve' : 'day', typical = room.info[mode], want = (room.fine ? 0.44 : 0.52) / Math.min(Math.max(room.bright, typical * 0.35), typical * 3.5), key = `${mode}${s.floor}${s.tour}${s.walk}`;
    if (key !== eye.key) { eye.key = key; eye.e = want; } else eye.e *= (want / eye.e) ** 0.07; if (Math.abs(want / eye.e - 1) > 0.02) touch(); const e = eye.e; gl.toneMappingExposure = e; hemi.intensity = (hemi0 * base) / e; if (s.evening) { sun.intensity *= base / e; scene.backgroundIntensity = base / e; }
  }
}
function placeBulbs() {                       // six real lights, moved to the lamps that matter most
  const s = S(), k = s.floor, ins = isInside(s), air = !s.quad && s.evening && (k === null || (k === 1 && (outdoors(s) || !indoors()))), list: number[][] = air ? (phone ? FEW_LAMPS : ENTRY_LAMPS) : k === null || s.quad ? [] : (lamps as unknown as number[][][])[k], power = room ? 0 : s.evening ? 13 : ins ? 2.5 : 0; let use: number[][] = [];
  if (power && list.length) { if (ins) use = [...list].sort(byDistance).slice(0, 6); else { use = [list[0]]; while (use.length < Math.min(6, list.length)) { let best = list[0], bd = -1; for (const l of list) { const d = Math.min(...use.map((u) => Math.hypot(u[0] - l[0], u[1] - l[1]))); if (d > bd) { bd = d; best = l; } } use.push(best); } } }
  lights.bulbs.forEach((l, i) => { const u = use[i]; l.visible = use.length > 0 && (!air || i < list.length); l.intensity = u ? power : 0; if (u) l.position.set(u[0], (air ? 0 : data.floors[k!].level) + u[2], -u[1]); });
}
function ranges(gl: THREE.WebGLRenderer) {    // shadows, depth and haze sized to the view; straight-on views leave out what stands between the camera and the plot
  const s = S(), ins = isInside(s), { sun } = lights, r = ins || s.floor !== null ? 34 : s.view === 'area' ? 190 : 80;
  if (r !== R) { R = r; Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: r > 34 ? -160 : 5, far: r > 34 ? 330 : 130 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias = r > 100 ? 0.12 : r > 34 ? 0.06 : 0.04; gl.shadowMap.needsUpdate = true; }
  const d = persp.position.distanceTo(target()); persp.near = ins ? 0.1 : FLAT.has(s.view) && !s.quad ? Math.max(0.3, Math.min(d - 46, d * 0.6)) : Math.max(0.3, d * 0.02); FOG.near = ins ? 160 : d + 160; FOG.far = ins ? 800 : d + 900;
}
function sizeLabels(cam: THREE.Camera, h: number) {
  const s = S(); if (isInside(s) || (s.floor === null && !spots.visible)) return; const o = cam as THREE.OrthographicCamera, flat = o.isOrthographicCamera, k = (2 * (flat ? o.top : Math.tan(THREE.MathUtils.degToRad((cam as THREE.PerspectiveCamera).fov / 2)))) / h, m = (live.W < 760 ? 0.72 : 1) * (flat ? 0.75 : 1);
  (spots.visible ? spots : labels[s.floor!]).children.forEach((l) => l.scale.set(l.userData.px[0] * k * m, l.userData.px[1] * k * m, 1));
}
// Before the first picture, behind the brown screen: photographs, shaders and shapes go to the graphics card without the page waiting for any of them.
export async function prepare() {
  const { gl, scene } = engine, seen = new Set<THREE.Texture>(), used: THREE.Object3D[] = []; ranges(gl); chooseLevels(persp.position, false, true); roomLight(gl, scene); placeBulbs();
  scene.traverseVisible((o) => { const m = o as THREE.Mesh; if (!m.isMesh || !m.layers.isEnabled(0)) return; used.push(m); for (const v of Object.values(m.material)) if ((v as THREE.Texture)?.isTexture) seen.add(v as THREE.Texture); });
  await Promise.all([warm(scene, 15000), photosOf(seen)]); const parts = { traverse: (f: (o: THREE.Object3D) => void) => used.forEach(f) } as THREE.Object3D; await upload(parts, (m) => [m.geometry]);
}
export function draw(gl: THREE.WebGLRenderer, scene: THREE.Scene) {
  if (!lights.sun || !live.controls) return; gl.info.autoReset = false; gl.info.reset(); const s = S(), { W, H } = live, ins = isInside(s);
  const aside = s.spec && !ins && !s.quad && W > 760 ? 190 : 0; if (live.side !== aside) { live.side = calm() || Math.abs(aside - live.side) < 1 ? aside : live.side + (aside - live.side) * 0.16; touch(); }
  ranges(gl); gl.setScissorTest(s.quad); persp.aspect = W / H; chooseLevels(persp.position, ins, !ins && s.floor === null); roomLight(gl, scene); placeBulbs(); if (ins) persp.clearViewOffset(); else persp.setViewOffset(W, H, -live.side, s.quad ? H * 0.12 : lift(), W, H); persp.updateProjectionMatrix();
  if (!s.quad) {
    const cam = activeCamera(); if (isoOn()) { FOG.near = cam.userData.d + 160; FOG.far = cam.userData.d + 900; } gl.setViewport(0, 0, W, H); sizeLabels(cam, H); if (composer && soft()) composer.render(scene, cam); else gl.render(scene, cam);
    if ((s.floor !== null || spots.visible) && !ins) { gl.autoClear = false; gl.render(overlay, cam); gl.autoClear = true; } live.after?.(cam); return;
  }
  const w = W / 2, h = H / 2, { c } = subject(), haze = [FOG.near, FOG.far]; FOG.near = 1e6; FOG.far = 2e6;   // no haze; taking it away altogether would need other programs
  quadCams.forEach((cam, i) => {
    const r = i ? 22 + s.explode * 5 : 19, a = w / h, hh = a < 1 ? r / a : r, u = (2 * hh) / h, sx = i === 1 || W < 760 ? 0 : 80 * u, sy = i === 2 ? 52 * u : 0, ctr = i ? new THREE.Vector3(10, 15 + s.explode * 5, -11) : c;   // shifted clear of the floor list and toolbars
    Object.assign(cam, { left: -hh * a - sx, right: hh * a - sx, top: hh - sy, bottom: -hh - sy }); cam.position.copy(ctr).addScaledVector(cam.userData.d, 120); cam.lookAt(ctr); cam.updateProjectionMatrix(); const x = i % 2 ? w : 0, y = i < 2 ? h : 0; gl.setViewport(x, y, w, h); gl.setScissor(x, y, w, h); gl.render(scene, cam);
  });
  [FOG.near, FOG.far] = haze; gl.setViewport(w, 0, w, h); gl.setScissor(w, 0, w, h); gl.render(scene, persp);
}
