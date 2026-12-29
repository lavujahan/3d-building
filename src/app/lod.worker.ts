// Shares repeated corners of a mesh and works out a lighter version for viewing from a distance. Runs beside the page, so nothing freezes.
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';
export interface LodJob { id: number; pos: Float32Array; attrs: { name: string; size: number; array: Float32Array }[]; index: Uint32Array | null; error: number; fine: number }
export interface LodResult { id: number; pos: Float32Array; attrs: LodJob['attrs']; near: Uint32Array; mid: Uint32Array; far: Uint32Array }

function weld({ pos, attrs, index }: LodJob) {
  const n = pos.length / 3, all = [{ size: 3, array: pos }, ...attrs], bits = all.map((a) => new Uint32Array(a.array.buffer, a.array.byteOffset, a.array.length));
  let cap = 1; while (cap < n * 2) cap <<= 1; const table = new Int32Array(cap).fill(-1), remap = new Uint32Array(n), first: number[] = [];
  for (let i = 0; i < n; i++) {
    let h = 2166136261; for (let a = 0; a < all.length; a++) for (let c = 0, s = all[a].size; c < s; c++) { h = Math.imul(h ^ bits[a][i * s + c], 16777619); h ^= h >>> 15; }
    let q = h & (cap - 1); for (;;) { const v = table[q]; if (v < 0) { table[q] = first.length; remap[i] = first.length; first.push(i); break; } const j = first[v]; let same = true; for (let a = 0; a < all.length && same; a++) for (let c = 0, s = all[a].size; c < s; c++) if (bits[a][i * s + c] !== bits[a][j * s + c]) { same = false; break; } if (same) { remap[i] = v; break; } q = (q + 1) & (cap - 1); }
  }
  const pack = (src: Float32Array, s: number) => { const o = new Float32Array(first.length * s); first.forEach((j, i) => { for (let c = 0; c < s; c++) o[i * s + c] = src[j * s + c]; }); return o; }, m = index ? index.length : n, near = new Uint32Array(m); for (let i = 0; i < m; i++) near[i] = remap[index ? index[i] : i];
  return { pos: pack(pos, 3), attrs: attrs.map((a) => ({ ...a, array: pack(a.array, a.size) })), near };
}
self.onmessage = async (e: MessageEvent<LodJob>) => {
  await MeshoptSimplifier.ready; const w = weld(e.data), less = (error: number) => new Uint32Array(MeshoptSimplifier.simplify(w.near, w.pos, 3, Math.max(3, Math.floor(w.near.length * 0.08 / 3) * 3), error, ['ErrorAbsolute', 'Permissive', 'Prune'])[0]);
  const out: LodResult = { id: e.data.id, ...w, mid: less(e.data.fine), far: less(e.data.error) }; (self as unknown as Worker).postMessage(out, [out.pos.buffer, out.near.buffer, out.far.buffer, out.mid.buffer, ...out.attrs.map((a) => a.array.buffer)] as Transferable[]);
};
