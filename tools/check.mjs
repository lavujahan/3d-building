// Finds furniture that goes into a wall, a column or past the floor edge. Changes nothing.
// Run from the project folder after moving furniture:  npm run check   (or: node tools/check.mjs dine hotel5)
import fs from 'node:fs'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
const LIMIT = 0.01, STEP = 0.05;                       // metres: overlap that counts, and how finely surfaces are sampled
const SPLIT = [['shop1', 'dine'], ['shop2', 'terrace', 'blocks'], ['hotel5'], ['hotel6']];   // side by side

if (isMainThread) {
  const pick = process.argv.slice(2), known = SPLIT.flat(), odd = pick.filter((n) => !known.includes(n)); if (odd.length) { console.error(`Unknown floor: ${odd.join(', ')}. Use: ${known.join(', ')}`); process.exit(2); }
  const jobs = SPLIT.map((l) => l.filter((n) => !pick.length || pick.includes(n))).filter((l) => l.length);
  const all = (await Promise.all(jobs.map((names) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: names }); w.once('message', ok); w.once('error', no); })))).flat();
  let bad = 0; for (const r of all.sort((a, b) => known.indexOf(a.name) - known.indexOf(b.name))) { console.log(`${r.hits.length ? 'FIX' : 'ok '} ${r.title}: ${r.count} pieces, ${r.hits.length} overlapping`); r.hits.forEach((h) => console.log('      ' + h)); bad += r.hits.length; }
  console.log(bad ? `${bad} pieces overlap a wall or column.` : 'No furniture goes into a wall or column.'); process.exit(bad ? 1 : 0);
}

const any = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : any), set: () => true, apply: () => any });
globalThis.document = { createElement: () => ({ getContext: () => any, width: 1, height: 1 }), createElementNS: () => ({ addEventListener() {}, removeEventListener() {} }) };
const THREE = await import('three'), { flatten } = await import('../src/rooms.js'), { SPACES } = await import('../src/spaces.js');
const data = JSON.parse(fs.readFileSync(new URL('../src/building.json', import.meta.url)));

const inside = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [d, e] = r[j]; if (b > y !== e > y && x < ((d - a) * (y - b)) / (e - b) + a) c = !c; } return c; };
const toEdge = (x, y, [a, b], [c, d]) => { const L = (c - a) ** 2 + (d - b) ** 2, t = L ? Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / L)) : 0; return Math.hypot(x - a - t * (c - a), y - b - t * (d - b)); };
const obstacles = (f) => [['wall', [...f.walls, ...f.wallsOut], 99], ['column', f.cols, 99], ['low wall', f.low ?? [], 1.1]].flatMap(([kind, ps, top]) => ps.map((p) => { const X = p[0].map((q) => q[0]), Y = p[0].map((q) => q[1]); return { kind, p, top, b: [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)] }; }));
function depth(O, x, y, z) {                           // how far a point is inside a wall or column
  let m = 0, kind = ''; if (z < 0.03) return [0, ''];
  for (const o of O) { if (z > o.top || x < o.b[0] || x > o.b[2] || y < o.b[1] || y > o.b[3]) continue; const [e, ...holes] = o.p; if (!inside(x, y, e) || holes.some((q) => inside(x, y, q))) continue; let d = 9; for (const r of o.p) for (let i = 0; i < r.length; i++) d = Math.min(d, toEdge(x, y, r[i], r[(i + 1) % r.length])); if (d > m) { m = d; kind = o.kind; } } return [m, kind];
}
const models = {};
function gltf(name, only) {                            // positions only, in the model's own space
  const dir = new URL(`../public/assets/models/${name}/`, import.meta.url), j = JSON.parse(fs.readFileSync(new URL(`${name}.gltf`, dir))), bin = j.buffers.map((b) => fs.readFileSync(new URL(b.uri, dir))), out = [];
  const acc = (i) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], [size, read] = { 5126: [4, 'readFloatLE'], 5125: [4, 'readUInt32LE'], 5123: [2, 'readUInt16LE'], 5121: [1, 'readUInt8'] }[a.componentType], n = { SCALAR: 1, VEC3: 3 }[a.type], S = v.byteStride ?? n * size, o = (v.byteOffset ?? 0) + (a.byteOffset ?? 0), r = new Array(a.count * n); for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) r[k * n + c] = bin[v.buffer][read](o + k * S + c * size); return r; };
  const walk = (i, P) => { const n = j.nodes[i], L = n.matrix ? new THREE.Matrix4().fromArray(n.matrix) : new THREE.Matrix4().compose(new THREE.Vector3(...(n.translation ?? [0, 0, 0])), new THREE.Quaternion(...(n.rotation ?? [0, 0, 0, 1])), new THREE.Vector3(...(n.scale ?? [1, 1, 1]))), W = P.clone().multiply(L), own = W.clone(); if (only) own.setPosition(0, 0, 0);
    if (n.mesh !== undefined && (!only || only.includes(n.name))) for (const p of j.meshes[n.mesh].primitives) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(acc(p.attributes.POSITION), 3)); if (p.indices !== undefined) g.setIndex(acc(p.indices)); out.push(g.applyMatrix4(own)); } n.children?.forEach((c) => walk(c, W)); };
  j.scenes[j.scene ?? 0].nodes.forEach((i) => walk(i, new THREE.Matrix4())); return out;
}
const shapes = (o) => (models[o.name + (o.only ?? '')] ??= gltf(o.name, o.only));
const at = (o) => new THREE.Matrix4().compose(new THREE.Vector3(o.x, o.z, -o.y), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), o.turn), new THREE.Vector3().setScalar(o.scale));
const made = new Map(), geometry = (kit) => made.get(kit) ?? made.set(kit, [kit.b, kit.fine, kit.top].flatMap((b) => b.group('').children.map((c) => c.geometry))).get(kit);
function measure(O, slab, list) {
  const r = { m: 0, kind: '', out: false, b: [9e9, 9e9, 0, -9e9, -9e9, 0] };
  for (const [g, W] of list) {
    const p = g.attributes.position, ix = g.index, e = W.elements, P = new Float64Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), x = e[0] * a + e[4] * b + e[8] * c + e[12], z = e[1] * a + e[5] * b + e[9] * c + e[13], y = -(e[2] * a + e[6] * b + e[10] * c + e[14]); P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; r.b[0] = Math.min(r.b[0], x); r.b[1] = Math.min(r.b[1], y); r.b[3] = Math.max(r.b[3], x); r.b[4] = Math.max(r.b[4], y); if (z > 0.03 && !r.out && !slab.some(([q]) => inside(x, y, q))) r.out = true; }
    for (let i = 0, n = ix ? ix.count : p.count; i < n; i += 3) {
      const [a, b, c] = [0, 1, 2].map((q) => (ix ? ix.getX(i + q) : i + q) * 3), lo = (k) => Math.min(P[a + k], P[b + k], P[c + k]), hi = (k) => Math.max(P[a + k], P[b + k], P[c + k]), x0 = lo(0), y0 = lo(1), x1 = hi(0), y1 = hi(1);
      if (hi(2) < 0.03) continue; const near = O.filter((o) => x1 >= o.b[0] && x0 <= o.b[2] && y1 >= o.b[1] && y0 <= o.b[3]); if (!near.length) continue;
      const len = (u, v) => Math.hypot(P[u] - P[v], P[u + 1] - P[v + 1], P[u + 2] - P[v + 2]), s = Math.min(80, Math.max(1, Math.ceil(Math.max(len(a, b), len(b, c), len(c, a)) / STEP)));
      for (let u = 0; u <= s; u++) for (let v = 0; v <= s - u; v++) { const f = u / s, h = v / s, w = 1 - f - h, [d, kind] = depth(near, P[a] * f + P[b] * h + P[c] * w, P[a + 1] * f + P[b + 1] * h + P[c + 1] * w, P[a + 2] * f + P[b + 2] * h + P[c + 2] * w); if (d > r.m) { r.m = d; r.kind = kind; } }
    }
  }
  return r;
}
const n2 = (v) => v.toFixed(2), say = (r, what) => `${what} at x ${n2(r.b[0])} to ${n2(r.b[3])}, y ${n2(r.b[1])} to ${n2(r.b[4])}: ${r.m > LIMIT ? `${(r.m * 100).toFixed(1)} cm into a ${r.kind}` : 'past the floor edge'}`;
async function check(name) {
  if (name === 'blocks') {                             // the simple furniture of the whole-building views, and the parked cars
    const { buildModel } = await import('../src/model.js'), { solids } = await import('../src/interior.js'); buildModel(data, true); const hits = [];
    solids.forEach((list, k) => { const O = obstacles(data.floors[k]); for (const [a, b, c, d, h] of list) { const r = { m: 0, b: [a, b, 0, c, d, h] }; for (let i = 0; i <= 40; i++) for (let j = 0; j <= 40; j++) { const [m, kind] = depth(O, a + ((c - a) * i) / 40, b + ((d - b) * j) / 40, Math.min(h, 1) / 2 + 0.04); if (m > r.m) { r.m = m; r.kind = kind; } } if (r.m > LIMIT) hits.push(`${data.floors[k].name}: ` + say(r, 'block')); } });
    return { name, title: 'simple furniture and cars, every floor', count: solids.flat().length, hits };
  }
  const [k, make] = SPACES[name], f = data.floors[k], O = obstacles(f), room = make(f), pieces = [], none = { group: () => ({ children: [] }) };
  const model = (o) => pieces.push([o.name, shapes(o).map((g) => [g, at(o)])]);
  const part = (p) => { const list = [], names = new Set(); for (const [kit, mats] of flatten({ b: none, fine: none, top: none, models: [], parts: [p] })) for (const w of mats) { for (const g of geometry(kit)) list.push([g, w]); for (const o of kit.models) { names.add(o.name); for (const g of shapes(o)) list.push([g, w.clone().multiply(at(o))]); } } if (list.length) pieces.push([[...names].join(' + ') || 'piece', list]); };
  room.models.forEach(model); for (const p of room.parts) if (!p.x && !p.y) { p.part.parts.forEach(part); p.part.models.forEach(model); } else part(p);
  const hits = []; for (const [what, list] of pieces) { const r = measure(O, f.slab, list); if (r.m > LIMIT || r.out) hits.push(say(r, what)); } return { name, title: `${name} (${f.name})`, count: pieces.length, hits };
}
const done = []; for (const n of workerData) done.push(await check(n)); parentPort.postMessage(done);
