// Every material needs its own small program on the graphics card for each way it is lit and drawn: lamps on or off, cut open, dissolving, straight to the screen.
// Made at the moment of use, the 25 or so of a new kind stop the picture for four seconds. So they are made here, a few at a time, while the graphics card works on its own;
// and a button that needs a kind which is not ready waits for it, with the old picture still moving, instead of stopping everything.
import * as THREE from 'three';
import { lamps } from '../interior.js';
import { ENTRY_LAMPS } from '../entrance.js';
import { phone } from '../device.js';
import { allPhotos } from '../materials.js';
import { engine } from './engine';
import { ghostOf } from './lift';
import { calm, model, persp, quiet } from './rig';
import { S, set } from './store';

export const FEW_LAMPS = [0, 1, 5].map((i) => ENTRY_LAMPS[i]);      // phones: front porch, back porch and lobby; each light costs time on every point of the picture
interface Kind { lamps: number; cut?: boolean; ghost?: boolean; screen?: boolean }
interface Task { kind: Kind; left: THREE.Object3D[]; done: Promise<void>; finish: () => void; ready: boolean; urgent: boolean }
type Made = { isReady(): boolean; getUniforms(): unknown; getAttributes(): unknown };
const tasks = new Map<string, Task>(), plane = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), 1e4)], wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
const outside = () => (phone ? FEW_LAMPS : ENTRY_LAMPS).length, name = (k: Kind) => [k.lamps, !!k.cut, !!k.ghost, !!k.screen || !target()].join();
const lampsAt = (floor: number | null, evening: boolean) => (!evening ? 0 : floor === null ? outside() : (lamps as unknown as number[][])[floor].length ? 6 : 0);
let target: () => THREE.WebGLRenderTarget | null = () => null, bulbs: () => THREE.PointLight[] = () => []; export const drawsWith = (t: typeof target, b: typeof bulbs) => { target = t; bulbs = b; };

// One object for each different material and shape of data: the others share its program.
function pieces(root: { traverse(f: (o: THREE.Object3D) => void): void }, ghost = false) {
  const seen = new Map<string, THREE.Object3D>();
  root.traverse((o) => { const m = o as THREE.InstancedMesh; if (!(m.isMesh || (o as any).isSprite || (o as any).isPoints || (o as any).isLine) || !m.material || Array.isArray(m.material)) return; const key = [(m.material as THREE.Material).uuid, !!m.isInstancedMesh, !!m.instanceColor, !!m.morphTargetInfluences, Object.keys(m.geometry.attributes).sort()].join(); if (!seen.has(key)) seen.set(key, ghost ? Object.create(o, { material: { value: ghostOf(m.material as THREE.Material) } }) : o); });
  return [...seen.values()];
}
const everything = (k: Kind) => pieces(k.ghost ? { traverse: (f) => [...model.floors, model.roof, model.cover].forEach((g) => g.traverse(f)) } : engine.scene, k.ghost);
// Asks for the programs of some objects. The settings are put back at once, before the next picture.
function ask(k: Kind, list: THREE.Object3D[]) {
  const { gl, scene } = engine, lights = bulbs(), were = lights.map((l) => l.visible), planes = gl.clippingPlanes, to = gl.getRenderTarget(), before = new Set(gl.info.programs as unknown as Made[]);
  try { lights.forEach((l, i) => { l.visible = i < k.lamps; }); gl.clippingPlanes = k.cut ? plane : []; gl.setRenderTarget(k.screen ? null : target()); gl.compile({ traverse: (f: (o: THREE.Object3D) => void) => list.forEach(f), traverseVisible() {} } as unknown as THREE.Object3D, persp, scene); }
  finally { lights.forEach((l, i) => { l.visible = were[i]; }); gl.clippingPlanes = planes; gl.setRenderTarget(to); }
  return (gl.info.programs as unknown as Made[]).filter((p) => !before.has(p));
}
async function make(k: Kind, list: THREE.Object3D[]) {
  const fresh = ask(k, list), from = performance.now(); while (fresh.some((p) => !p.isReady()) && performance.now() - from < 10000) await wait(15);
  for (const p of fresh) { p.getUniforms(); p.getAttributes(); await wait(0); }
}
let busy = false;
async function work() {
  if (busy) return; busy = true;
  for (let t: Task | undefined; (t = [...tasks.values()].filter((q) => q.left.length).sort((a, b) => +b.urgent - +a.urgent)[0]); ) {
    await make(t.kind, t.left.splice(0, t.urgent ? 6 : 3)).catch(console.warn); if (!t.left.length) t.finish(); await wait(t.urgent ? 0 : 30); await quiet(() => [...tasks.values()].some((q) => q.urgent && !q.ready));
  }
  busy = false;
}
function task(k: Kind, urgent = false) {
  let t = tasks.get(name(k)); if (!t) { let finish = () => {}; const done = new Promise<void>((ok) => { finish = () => { t!.ready = true; ok(); }; }); t = { kind: k, left: everything(k), done, finish, ready: false, urgent }; tasks.set(name(k), t); }
  if (urgent) t.urgent = true; work(); return t;
}
// After the opening: all kinds, the likeliest first.
export function makeRest() {
  const first = { lamps: outside() }, was = task(first); was.left = []; was.finish();   // the opening's own kind is there already
  const n = outside(), all: Kind[] = [{ lamps: 6, ghost: true }, { lamps: 0 }, { lamps: n, cut: true }, { lamps: 0, ghost: true }, { lamps: 0, cut: true }]; if (n !== 6) all.push({ lamps: 6 }, { lamps: n, ghost: true }); if (!phone) all.push({ lamps: 0, screen: true });
  all.forEach((k) => task(k)); if (!phone) sendPhotos();
}
// The photographed materials go to the graphics card one by one, or the first floor opened would bring them all in a single picture. A phone sends only what it shows, to save memory.
async function sendPhotos() { for (const p of allPhotos()) { await p.done; if ((p.t as THREE.Texture).image) engine.gl.initTexture(p.t); await wait(40); await quiet(() => false); } }
// A detailed floor that has just arrived: by day and in the evening.
export async function makeFor(root: THREE.Object3D, now: () => boolean, pause: () => Promise<void>) { const list = pieces(root); for (const n of S().evening ? [6, 0] : [0, 6]) for (let i = 0; i < list.length;) { const many = now() ? 10 : 3; await make({ lamps: n }, list.slice(i, i += many)); await pause(); } }

// What a change of the picture needs.
export const forEvening = (): Kind[] => { const s = S(), e = !s.evening; return s.walk || s.tour !== null ? [{ lamps: 0 }, { lamps: 6 }] : s.quad ? [{ lamps: 0, screen: true }] : [{ lamps: lampsAt(s.floor, e), cut: !!s.cut }]; };
export const forFloor = (k: number | null) => (): Kind[] => { const s = S(), n = lampsAt(k, s.evening), still = calm() || s.quad || !!s.explode || !!s.cut || s.walk || s.tour !== null || s.floor === k; return s.quad ? [{ lamps: 0, screen: true }] : [{ lamps: n }, ...(still ? [] : [{ lamps: n, ghost: true }])]; };
export const forWhole = (): Kind[] => [{ lamps: lampsAt(null, S().evening) }];
export const forCut = (): Kind[] => [{ lamps: lampsAt(null, S().evening), cut: !S().cut }];
export const forQuad = (): Kind[] => (S().quad ? [{ lamps: lampsAt(S().floor, S().evening) }] : [{ lamps: 0, screen: true }]);
export const forInside = (): Kind[] => [{ lamps: 0 }, { lamps: 6 }];
// Does something once its programs are there: at once if they are, else as soon as possible and in the order asked for.
let line: Promise<unknown> = Promise.resolve(), waiting = 0;
export function whenReady(needs: () => Kind[], go: () => void) {
  const open = () => needs().map((k) => task(k, true)).filter((t) => !t.ready); if (!waiting && !open().length) return go();
  waiting++; set({ busy: true }); line = line.then(() => Promise.race([Promise.all(open().map((t) => t.done)), wait(30000)])).then(go).catch(console.error).then(() => { if (!--waiting) set({ busy: false }); });
}
