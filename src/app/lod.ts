// Lighter drawing: fewer separate meshes, shared corners, and simplified shapes when seen from far away.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { M } from '../materials.js';
import { phone } from '../device.js';
import type { LodJob, LodResult } from './lod.worker';

const FAR = 16, ERROR = phone ? 0.02 : 0.008, FINE = 0.001;   // metres. FINE: used while walking, less than a pixel from 1 m away. ERROR: beyond FAR one pixel covers more than a centimetre, so 8 mm of error cannot be seen (2 cm on a phone's small screen)
type Detail = 'near' | 'mid' | 'far';                // near: every triangle, for Photo
type Shapes = Record<Detail, THREE.BufferGeometry>;
interface Level { mesh: THREE.Mesh; shapes: Shapes }
interface Lod { root: THREE.Object3D; from: number; levels: Level[]; centre: THREE.Vector3; at: Detail }
const sets: Lod[] = [], own = new Set<unknown>(Object.values(M));
let next = 0;
// Several workers, each with one shape at a time; a shape is copied only when its turn comes, so the page never stops for long.
const crew = Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 2) >> 1)), free: Worker[] = [], queue: ((w: Worker) => void)[] = []; let hired = 0;
const hire = () => new Promise<Worker>((ok) => { if (free.length) ok(free.pop()!); else if (hired < crew) { hired++; ok(new Worker(new URL('./lod.worker.ts', import.meta.url), { type: 'module' })); } else queue.push(ok); });
const release = (w: Worker) => { const q = queue.shift(); if (q) q(w); else free.push(w); };
const ask = (w: Worker, job: LodJob) => new Promise<LodResult>((ok, no) => { w.onmessage = (e) => ok(e.data); w.onerror = (e) => no(new Error(e.message)); w.postMessage(job, [...new Set([job.pos.buffer, ...job.attrs.map((a) => a.array.buffer), ...(job.index ? [job.index.buffer] : [])])] as Transferable[]); });

export function merge(root: THREE.Group, tops: THREE.Object3D[] = []) {     // one mesh per material for everything that stands only once
  const sort = new Map<string, THREE.Mesh[]>(), up = new Set(tops);
  for (const o of root.children) { const m = o as THREE.Mesh; if (!m.isMesh || (m as any).isInstancedMesh || !own.has(m.material) || (m.material as THREE.Material).transparent) continue; const key = [(m.material as THREE.Material).uuid, m.castShadow, up.has(m), !!m.geometry.index, Object.keys(m.geometry.attributes).sort()].join(); (sort.get(key) ?? sort.set(key, []).get(key)!).push(m); }
  for (const list of sort.values()) {
    if (list.length < 2) continue; const g = mergeGeometries(list.map((m) => { m.updateMatrix(); return m.geometry.clone().applyMatrix4(m.matrix); })); if (!g) continue;
    const a = list[0], one = new THREE.Mesh(g, a.material); one.castShadow = a.castShadow; one.receiveShadow = true; const top = up.has(a); list.forEach((m) => { root.remove(m); if (top) tops.splice(tops.indexOf(m), 1); }); root.add(one); if (top) tops.push(one);
  }
}
// The whole building as one mesh per material. The separate floors stay on layer 1: not drawn, but still clickable.
export function stack(floors: THREE.Group[]) {
  const g = new THREE.Group(), sort = new Map<string, THREE.Mesh[]>(), parts: THREE.Mesh[] = []; g.name = 'Whole building';
  floors.forEach((f, k) => { f.updateWorldMatrix(true, true); f.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || (m as any).isInstancedMesh || (!k && m.parent !== f)) return; const key = [(m.material as THREE.Material).uuid, m.castShadow, !!m.geometry.index, Object.keys(m.geometry.attributes).sort()].join(); (sort.get(key) ?? sort.set(key, []).get(key)!).push(m); parts.push(m); }); });
  for (const list of sort.values()) { const one = new THREE.Mesh(mergeGeometries(list.map((m) => m.geometry)), list[0].material); one.castShadow = list[0].castShadow; one.receiveShadow = true; one.raycast = () => {}; g.add(one); }
  return { group: g, use(on: boolean) { g.visible = on; parts.forEach((m) => m.layers.set(on ? 1 : 0)); } };
}
const plain = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => { const s = a.itemSize; if (!(a as any).isInterleavedBufferAttribute && a.array instanceof Float32Array && a.array.length === a.count * s) return a.array.slice(); const o = new Float32Array(a.count * s); for (let i = 0; i < a.count; i++) for (let c = 0; c < s; c++) o[i * s + c] = a.getComponent(i, c); return o; };
const shapes = new Map<THREE.BufferGeometry, Promise<Shapes | null>>();
function lighten(g: THREE.BufferGeometry, error: number, fine: number) {
  let p = shapes.get(g); if (p) return p;
  p = (async () => {
    const { position, ...rest } = g.attributes; if (Object.keys(g.morphAttributes).length || g.groups.length > 1) return null; const w = await hire(); let r: LodResult;
    try { r = await ask(w, { id: next++, pos: plain(position), attrs: Object.entries(rest).map(([name, a]) => ({ name, size: a.itemSize, array: plain(a) })), index: g.index ? Uint32Array.from(g.index.array) : null, error, fine }); } finally { release(w); }
    const make = (ix: Uint32Array, from?: THREE.BufferGeometry) => { const o = new THREE.BufferGeometry(); if (from) for (const [n, a] of Object.entries(from.attributes)) o.setAttribute(n, a); else { o.setAttribute('position', new THREE.BufferAttribute(r.pos, 3)); for (const a of r.attrs) o.setAttribute(a.name, new THREE.BufferAttribute(a.array, a.size)); } o.setIndex(new THREE.BufferAttribute(r.pos.length / 3 < 65535 ? new Uint16Array(ix) : ix, 1)); return o; };
    const near = make(r.near); near.computeBoundingSphere(); const mid = make(r.mid, near), far = make(r.far, near); mid.boundingSphere = far.boundingSphere = near.boundingSphere; return { near, mid, far };
  })().catch((e) => { console.warn('Kept the full shape:', e.message); return null; });
  shapes.set(g, p); return p;
}
export async function addLevels(root: THREE.Object3D, from = FAR, error = ERROR) {
  root.updateWorldMatrix(true, true); const box = new THREE.Box3().setFromObject(root), set: Lod = { root, from, levels: [], centre: box.getCenter(new THREE.Vector3()), at: 'mid' }, v = new THREE.Vector3(), m4 = new THREE.Matrix4(), jobs: Promise<void>[] = []; sets.push(set);
  root.traverse((o) => {
    const m = o as THREE.InstancedMesh; if (!m.isMesh || m.geometry.attributes.position.count < 300) return; let scale = m.getWorldScale(v).x; if (m.isInstancedMesh) { m.getMatrixAt(0, m4); scale *= m4.getMaxScaleOnAxis(); }
    const was = m.geometry; jobs.push(lighten(was, error / scale, Math.min(error, FINE) / scale).then((r) => { if (!r) return; set.levels.push({ mesh: m, shapes: r }); m.geometry = r[set.at]; was.dispose(); }));
  });
  await Promise.all(jobs);
}
export function shapesOf(m: THREE.Mesh) { for (const s of sets) for (const l of s.levels) if (l.mesh === m) return [l.shapes.far, l.shapes.mid]; return [m.geometry]; }
let forced = false; export const forceNear = (on: boolean) => { forced = on; };
export function chooseLevels(eye: THREE.Vector3, walking: boolean) {
  for (const s of sets) { const d = s.centre.distanceTo(eye), at: Detail = forced ? 'near' : d > s.from && !(walking && d < 30) ? 'far' : 'mid'; if (at !== s.at) { s.at = at; for (const l of s.levels) l.mesh.geometry = l.shapes[at]; } }
}
export const lodStats = () => sets.map((s) => ({ name: s.root.name, at: s.at, ...Object.fromEntries((['near', 'mid', 'far'] as const).map((d) => [d, Math.round(s.levels.reduce((n, l) => n + (l.shapes[d].index!.count / 3) * ((l.mesh as THREE.InstancedMesh).count ?? 1), 0))])) }));
