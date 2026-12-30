// Loads a floor's detailed furniture and calculated light the first time it is opened, and lights the scene from it.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { M, lit, volume } from './materials.js';
import { flatten, roomFacts } from './rooms.js';
import { SPACE, SPACES } from './spaces.js';

const loader = new GLTFLoader(), cache = {}, light = {}, ready = {}, pending = {}; let info = null;
export const spaces = ready;                                // name -> { root, box, lamps, zones, light }
const get = (n) => (cache[n] ??= loader.loadAsync(`assets/models/${n}/${n}.gltf`).then((g) => { g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { if (o.isMesh) { o.material.side = THREE.DoubleSide; if (/lea|plant|pachira|calathea/.test(o.material.name) && !/bark/.test(o.material.name)) { o.material.transparent = false; o.material.depthWrite = true; o.material.alphaTest = 0.5; } if (!o.material.transparent) lit(o.material); } }); return g.scene; }));
async function getLight(name) {                             // half-float volume plus a brightness grid for the exposure
  return (light[name] ??= (async () => {
    info ??= fetch('assets/light/info.json').then((r) => r.json()); const i = (await info)[name], N = i.n[0] * i.n[1] * i.n[2];
    const vol = async (m) => { const d = new Uint16Array(await (await fetch(`assets/light/${name}-${m}.bin`)).arrayBuffer()), t = new THREE.Data3DTexture(d, i.n[0], i.n[1], i.n[2] * 4), lum = new Float32Array(N), h = THREE.DataUtils.fromHalfFloat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; for (let q = 0; q < N; q++) lum[q] = h(d[q * 4]) * 0.21 + h(d[q * 4 + 1]) * 0.72 + h(d[q * 4 + 2]) * 0.07; return { t, lum }; };
    const [day, eve] = await Promise.all([vol('day'), vol('eve')]); return { info: i, day, eve };
  })());
}
export async function assemble(s, name) {                   // turns a kit and everything placed in it into meshes
  const root = new THREE.Group(), sets = s.sets ?? flatten(s), fine = [], tops = []; root.name = name;
  const mesh = (g, m, mats, shadow) => { const o = mats.length > 1 ? new THREE.InstancedMesh(g, m, mats.length) : new THREE.Mesh(g, m); if (mats.length > 1) mats.forEach((w, i) => o.setMatrixAt(i, w)); else mats[0].decompose(o.position, o.quaternion, o.scale); o.castShadow = shadow && !m.transparent; o.receiveShadow = true; return o; };
  await Promise.all(sets.map(async ([kit, mats]) => {
    for (const [bin, list, shadow] of [[kit.b, null, true], [kit.fine, fine, false], [kit.top, tops, true]]) { kit.made ??= new Map(); if (!kit.made.has(bin)) kit.made.set(bin, bin.group('').children.map((c) => [c.geometry, c.material])); for (const [g, m] of kit.made.get(bin)) { const o = mesh(g, m, mats, shadow); list?.push(o); root.add(o); } }
    for (const o of kit.models) { const src = await get(o.name), at = new THREE.Matrix4().compose(new THREE.Vector3(o.x, o.z, -o.y), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), o.turn), new THREE.Vector3().setScalar(o.scale)), own = mats.map((w) => w.clone().multiply(at)); src.traverse((c) => { if (!c.isMesh || (o.only && !o.only.includes(c.name))) return; const rel = c.matrixWorld.clone(); if (o.only) rel.setPosition(0, 0, 0); root.add(mesh(c.geometry, c.material, own.map((w) => w.clone().multiply(rel)), true)); }); }
  }));
  return { root, tops };
}
function make(name, floor) {                                 // in a worker; on the page itself only if that fails
  return new Promise((ok, no) => {
    const w = new Worker(new URL('./floor.worker.js', import.meta.url), { type: 'module' }); w.onerror = (e) => { w.terminate(); no(new Error(e.message)); }; w.onmessageerror = w.onerror;
    w.onmessage = ({ data }) => {
      w.terminate(); const geo = ({ index, attrs }) => { const g = new THREE.BufferGeometry(); for (const [n, size, a] of attrs) g.setAttribute(n, new THREE.BufferAttribute(a, size)); if (index) g.setIndex(new THREE.BufferAttribute(index, 1)); return g; };
      data.sets = data.sets.map((q) => { const kit = { b: {}, fine: {}, top: {}, models: q.models, made: new Map() }; for (const n of ['b', 'fine', 'top']) kit.made.set(kit[n], q[n].map((p) => [geo(p), M[p.m]])); return [kit, q.mats.map((e) => new THREE.Matrix4().fromArray(e))]; }); ok(data);
    };
    w.postMessage({ name, floor });
  }).catch((e) => { console.warn('Furniture is made on the page instead:', e.message); return SPACES[name][1](floor); });
}
async function build(name, data, pause) {
  const s = await make(name, data.floors[SPACES[name][0]]); await pause(); const { root, tops } = await assemble(s, name);
  return { name, root, tops, box: s.box, lamps: s.lamps, zones: s.zones, light: await getLight(name), env: {} };
}
// Gets the floor ready and hands it over; until then the simple furniture stays in view. pause: waits for a moment when the work will not be noticed.
export async function openFloor(k, data, done, pause = async () => {}) {
  const name = SPACE[k]; if (!name || pending[name] || ready[name]) return; pending[name] = true;
  try { if (k >= 5 && k <= 8) await getLight('hotel'); if (k === 1) await getLight('reception'); [light.hotelNow, light.receptionNow] = [await light.hotel, await light.reception]; const built = await build(name, data, pause); await detail(); ready[name] = built; await pause(); done(k); } catch (e) { console.error(e); pending[name] = false; }
}
let DETAIL = null;                                           // rooms with their own finer light; known once a floor is open
const detail = () => (DETAIL ??= new Promise((ok, no) => { const w = new Worker(new URL('./floor.worker.js', import.meta.url), { type: 'module' }); w.onerror = (e) => { w.terminate(); no(new Error(e.message)); }; w.onmessage = (e) => { w.terminate(); ok(e.data); }; w.postMessage({ detail: true }); }).catch(() => roomFacts()).then((d) => { DETAIL = d; }));
const inBox = (b, p, level) => p.x > b[0] && p.x < b[3] && -p.z > b[1] && -p.z < b[4] && p.y > level && p.y < level + b[5];
const zoneOf = (s, p) => { const d = ([a, b, c, e]) => Math.hypot(Math.max(a - p.x, 0, p.x - c), Math.max(b + p.z, 0, -p.z - e)); return s.zones.reduce((m, z, i) => { const v = d(z); return v < m[1] ? [i, v] : m; }, [0, 1e9])[0]; };
function brightnessAt(v, lum, p, level) {                   // typical light within a few steps of the camera, favouring what is ahead
  const { min, size, n } = v, j = Math.max(0, Math.min(n[1] - 1, Math.round((1.4 / size[1]) * (n[1] - 1)))); let a = 0, w = 0;
  for (let z = 0; z < n[2]; z++) for (let x = 0; x < n[0]; x++) { const dx = min[0] + (size[0] * x) / (n[0] - 1) - p.x, dz = min[2] + (size[2] * z) / (n[2] - 1) - p.z, q = dx * dx + dz * dz; if (q > 9) continue; const e = Math.exp(-q / 3), l = Math.min(lum[x + n[0] * (j + n[1] * z)], 1.2); a += Math.log(l + 0.002) * e; w += e; } return w ? Math.exp(a / w) : 0.1;
}
// inside: the camera is walking or touring; returns what lights the room, or null
export function useRoom(renderer, scene, cam, k, levels, inside, evening, defaultEnv) {
  const mode = evening ? 'eve' : 'day', s = k >= 0 ? ready[SPACE[k]] : null; volume.volOn.value = s ? 1 : 0; if (!s) { scene.environment = defaultEnv; return null; }
  s.tops.forEach((o) => { o.visible = inside; }); const p = cam.position, sub = !inside ? null : k >= 5 && k <= 8 && inBox(DETAIL.hotel.box, p, levels[k]) ? 'hotel' : k === 1 && inBox(DETAIL.reception.box, p, levels[1]) ? 'reception' : null, L = sub ? light[sub + 'Now'] : s.light, v = L.info, at = levels[k] - levels[v.floor];
  volume.volTex.value = L[mode].t; volume.volMin.value.set(v.min[0], v.min[1] + at, v.min[2]); volume.volSize.value.fromArray(v.size); volume.volN.value.fromArray(v.n); volume.volGain.value = 1; volume.volOff.value = sub ? 0.13 : 0.2;
  if (!inside) { volume.volGain.value = (evening ? 0.16 : 0.2) / v[mode]; scene.environment = defaultEnv; return null; }   // seen from above
  M.lampshade.emissiveIntensity = evening ? 0.9 : 0.12; M.jaliGlow.emissiveIntensity = evening ? 0.9 : 0.12;
  const z = sub ?? zoneOf(s, p), key = `${k}${mode}${z}`;
  if (!s.env[key]) {                                        // what brass and polished wood reflect: the room itself
    const c = sub ? DETAIL[sub].centre : [(s.zones[z][0] + s.zones[z][2]) / 2, (s.zones[z][1] + s.zones[z][3]) / 2, 1.5], t = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: false }), cc = new THREE.CubeCamera(0.05, 200, t), pm = new THREE.PMREMGenerator(renderer), was = scene.environmentIntensity; cc.position.set(c[0], levels[k] + c[2], -c[1]);
    scene.environment = null; const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; cc.update(renderer, scene); renderer.toneMapping = tm; s.env[key] = pm.fromCubemap(t.texture).texture; scene.environmentIntensity = was; t.dispose(); pm.dispose();
  }
  scene.environment = s.env[key]; scene.environmentIntensity = 1; const lum = sub ? v[mode] : brightnessAt({ ...v, min: [v.min[0], 0.1, v.min[2]] }, L[mode].lum, p);
  return { name: sub ?? s.name, lamps: sub ? DETAIL[sub].lamps : s.lamps, info: v, bright: lum, fine: !!sub };
}
export const forget = () => Object.values(ready).forEach((s) => { s.env = {}; });
