// Works out how light bounces inside each realistic room and saves it to public/assets/light.
// Run from the project folder after moving furniture:  node tools/bake.mjs
import fs from 'node:fs'; import os from 'node:os'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
const any = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : any), set: () => true, apply: () => any });
globalThis.document = { createElement: () => ({ getContext: () => any, width: 1, height: 1 }), createElementNS: () => ({ addEventListener() {}, removeEventListener() {} }) };
const THREE = await import('three'), { MeshBVH } = await import('three-mesh-bvh'), { M } = await import('../src/materials.js'), { buildModel } = await import('../src/model.js'), { ROOMS, flatten } = await import('../src/rooms.js'), { SPACES } = await import('../src/spaces.js');
const data = JSON.parse(fs.readFileSync(new URL('../src/building.json', import.meta.url))), STEP = { hotel: [0.22, 0.22, 0.22], reception: [0.3, 0.3, 0.3] }, WIDE = [0.25, 0.5, 0.25], RAYS = Number(process.env.RAYS ?? 0) || null, ALL = [...Object.keys(ROOMS), ...Object.keys(SPACES)];
const load = (name) => (ROOMS[name] ? ROOMS[name]() : { ...SPACES[name][1](data.floors[SPACES[name][0]]), floor: SPACES[name][0] }), rays = (name) => RAYS ?? (ROOMS[name] ? 200 : 128);
const SUN = new THREE.Vector3(28, 42, 45).normalize();
const MODE = { day: { sun: [3.3, 2.95, 2.4], sky: [0.62, 0.76, 0.95], ground: [0.44, 0.42, 0.35], lamp: 0.22 }, eve: { sun: [0, 0, 0], sky: [0.035, 0.04, 0.075], ground: [0.012, 0.012, 0.012], lamp: 1 } };
const WARM = [1, 0.62, 0.3], SCAN = { teak_veneer: [185, 139, 90], rosewood_veneer1: [125, 58, 16], terracotta_floor_tiles: [80, 40, 28], marble_01: [175, 153, 116], clay_roof_tiles_02: [107, 62, 41], granite_tile: [70, 70, 70] };
const lin = (v) => ((v / 255 + 0.055) / 1.055) ** 2.4, SKIP = new Set(['glass', 'water', 'still', 'sheer', 'lampshade', 'glow', 'flame', 'jaliGlow', 'brass', 'flower', 'petalRed'].map((n) => M[n]));

function gltf(name, only) {                           // positions only, in the model's own space
  const dir = new URL(`../public/assets/models/${name}/`, import.meta.url), j = JSON.parse(fs.readFileSync(new URL(`${name}.gltf`, dir))), bin = j.buffers.map((b) => fs.readFileSync(new URL(b.uri, dir))), out = [];
  const acc = (i) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }[a.componentType], n = { SCALAR: 1, VEC3: 3 }[a.type], S = v.byteStride ?? n * T.BYTES_PER_ELEMENT, B = bin[v.buffer], o = (v.byteOffset ?? 0) + (a.byteOffset ?? 0), r = new T(a.count * n); for (let k = 0; k < a.count; k++) r.set(new T(B.buffer.slice(B.byteOffset + o + k * S, B.byteOffset + o + k * S + n * T.BYTES_PER_ELEMENT)), k * n); return r; };
  const walk = (i, P) => { const n = j.nodes[i], L = n.matrix ? new THREE.Matrix4().fromArray(n.matrix) : new THREE.Matrix4().compose(new THREE.Vector3(...(n.translation ?? [0, 0, 0])), new THREE.Quaternion(...(n.rotation ?? [0, 0, 0, 1])), new THREE.Vector3(...(n.scale ?? [1, 1, 1]))), W = P.clone().multiply(L); if (only) W.setPosition(0, 0, 0); if (n.mesh !== undefined && (!only || only.includes(n.name))) for (const p of j.meshes[n.mesh].primitives) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(acc(p.attributes.POSITION)), 3)); if (p.indices !== undefined) g.setIndex(new THREE.BufferAttribute(new Uint32Array(acc(p.indices)), 1)); out.push(g.toNonIndexed().applyMatrix4(W)); } n.children?.forEach((c) => walk(c, W)); };
  j.scenes[j.scene ?? 0].nodes.forEach((i) => walk(i, new THREE.Matrix4())); return out;
}
const joined = (c) => { const out = new Float32Array(c.reduce((n, a) => n + a.length, 0)); let o = 0; for (const a of c) { out.set(a, o); o += a.length; } return out; };
function setup(name) {
  const r = load(name), f = data.floors[r.floor], model = buildModel(data), chunks = [], alb = [], add = (p, a) => { chunks.push(Float32Array.from(p)); for (let i = 0; i < p.length / 9; i++) alb.push(a); };
  const albedo = (m) => { const s = SCAN[m.userData.scan]?.map(lin) ?? (m.map ? [0.4, 0.4, 0.4] : [1, 1, 1]); return [m.color.r * s[0], m.color.g * s[1], m.color.b * s[2]].map((v) => Math.min(v, 0.85)); };
  const mesh = (g) => { g.updateMatrixWorld(true); g.traverse((o) => { if (o.isMesh && !SKIP.has(o.material)) { const q = o.geometry.clone().applyMatrix4(o.matrixWorld); add((q.index ? q.toNonIndexed() : q).attributes.position.array, albedo(o.material)); } }); };
  model.floors.forEach((g, k) => { g.userData.furniture.removeFromParent(); mesh(g); if (k === r.floor) mesh(g.userData.furniture); }); mesh(model.roof); mesh(model.cover);
  const LIGHT = /diya|vase|pan_|pot_0|bowl|basket/, up = new THREE.Matrix4().makeTranslation(0, f.level, 0);
  for (const [kit, mats] of flatten(r)) {
  const base = []; for (const bin of [kit.b, kit.top]) bin.group('').children.forEach((o) => { if (!SKIP.has(o.material)) base.push([(o.geometry.index ? o.geometry.toNonIndexed() : o.geometry), albedo(o.material)]); });
  for (const w of mats) { const W = up.clone().multiply(w); for (const [q, a] of base) add(q.clone().applyMatrix4(W).attributes.position.array, a); }
  for (const o of kit.models) { if (LIGHT.test(o.name)) continue; const a = /plant/.test(o.name) ? [0.08, 0.16, 0.04] : /brass/.test(o.name) ? [0.6, 0.38, 0.16] : [0.16, 0.07, 0.035]; const own = new THREE.Matrix4().compose(new THREE.Vector3(o.x, o.z, -o.y), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), o.turn), new THREE.Vector3(o.scale, o.scale, o.scale)); for (const q of gltf(o.name, o.only)) for (const w of mats) add(q.clone().applyMatrix4(up.clone().multiply(w).multiply(own)).attributes.position.array, a); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(joined(chunks), 3)); const ix = new Uint32Array(geo.attributes.position.count).map((_, i) => i); geo.setIndex(new THREE.BufferAttribute(ix, 1));
  const [x0, y0, z0, x1, y1, z1] = r.box, min = [x0, f.level + z0, -y1], size = [x1 - x0, z1 - z0, y1 - y0], n = size.map((s, i) => Math.ceil(s / (STEP[name] ?? WIDE)[i]) + 1);
  const bvh = new MeshBVH(geo, { maxDepth: 64 }); return { bvh, ix: geo.index.array, alb, pos: geo.attributes.position, min, size, n, lamps: r.lamps.map(([x, y, z, i]) => ({ p: new THREE.Vector3(x, f.level + z, -y), i })) };
}
const names = Object.keys(MODE);
function fetchVol(V, n, min, size, x, y, z, nx, ny, nz, out) {      // irradiance / pi at a point, from the previous pass
  const fx = ((x - min[0]) / size[0]) * (n[0] - 1), fy = ((y - min[1]) / size[1]) * (n[1] - 1), fz = ((z - min[2]) / size[2]) * (n[2] - 1); if (fx < 0 || fy < 0 || fz < 0 || fx > n[0] - 1 || fy > n[1] - 1 || fz > n[2] - 1) return false;
  const X = Math.min(fx | 0, n[0] - 2), Y = Math.min(fy | 0, n[1] - 2), Z = Math.min(fz | 0, n[2] - 2), u = fx - X, v = fy - Y, w = fz - Z; out[0] = out[1] = out[2] = 0;
  for (let c = 0; c < 8; c++) { const W = (c & 1 ? u : 1 - u) * (c & 2 ? v : 1 - v) * (c & 4 ? w : 1 - w), q = (X + (c & 1) + n[0] * (Y + ((c >> 1) & 1) + n[1] * (Z + (c >> 2)))) * 12; for (let k = 0; k < 3; k++) out[k] += W * Math.max(V[q + k] + 2 * (V[q + 3 + k] * nx + V[q + 6 + k] * ny + V[q + 9 + k] * nz), V[q + k] * 0.2); }
  return true;
}
if (!isMainThread) {
  const { name, part, parts } = workerData, RAYS = rays(name), { bvh, ix, alb, pos, min, size, n, lamps } = setup(name), N = n[0] * n[1] * n[2], list = []; for (let i = part; i < N; i += parts) list.push(i);
  let seed = 1234567 + part * 7919; const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const ray = new THREE.Ray(), V3 = () => new THREE.Vector3(), a = V3(), b = V3(), c = V3(), nn = V3(), h = V3(), L = V3(), o = V3(), F = 17, hits = new Float32Array(list.length * RAYS * F), base = list.map(() => ({ day: new Float32Array(12), eve: new Float32Array(12) })), valid = new Uint8Array(list.length);
  const free = (from, dir, far) => { ray.origin.copy(from); ray.direction.copy(dir); return !bvh.raycastFirst(ray, THREE.DoubleSide, 0.004, far); }, put = (R, d, v, w) => { for (let k = 0; k < 3; k++) { R[k] += v[k] * w; R[3 + k] += v[k] * d.x * w; R[6 + k] += v[k] * d.y * w; R[9 + k] += v[k] * d.z * w; } };
  list.forEach((id, li) => {                     // trace once; the later passes reuse these hits
    o.set(min[0] + (size[0] * (id % n[0])) / (n[0] - 1), min[1] + (size[1] * (Math.floor(id / n[0]) % n[1])) / (n[1] - 1), min[2] + (size[2] * Math.floor(id / n[0] / n[1])) / (n[2] - 1)); let inside = 0; const turn = rnd() * 6.283;
    for (const l of lamps) { L.copy(l.p).sub(o); if (L.lengthSq() > 49) continue; const r = Math.max(L.length(), 0.35); L.normalize(); if (free(o, L, r - 0.05)) for (const m of names) { const e = (l.i * MODE[m].lamp) / (r * r) / (4 * Math.PI); put(base[li][m], L, WARM.map((v) => v * e), 1); } }
    for (let i = 0; i < RAYS; i++) {
      const z = 1 - (2 * (i + 0.5)) / RAYS, ph = i * 2.3999632 + turn, q = Math.sqrt(1 - z * z), d = new THREE.Vector3(q * Math.cos(ph), z, q * Math.sin(ph)), H = (li * RAYS + i) * F; hits[H] = d.x; hits[H + 1] = d.y; hits[H + 2] = d.z;
      ray.origin.copy(o); ray.direction.copy(d); const hit = bvh.raycastFirst(ray, THREE.DoubleSide, 0, 400);
      if (!hit) { names.forEach((m, j) => { const e = d.y > 0 ? MODE[m].sky : MODE[m].ground; for (let k = 0; k < 3; k++) hits[H + 3 + j * 3 + k] = e[k]; }); continue; }
      const f = ix[hit.faceIndex * 3]; a.fromBufferAttribute(pos, f); b.fromBufferAttribute(pos, f + 1); c.fromBufferAttribute(pos, f + 2); nn.copy(b).sub(a).cross(c.sub(a)).normalize(); if (nn.dot(d) > 0) { nn.negate(); if (hit.distance < 0.6) inside++; }
      h.copy(hit.point).addScaledVector(nn, 0.003); const al = alb[f / 3], cs = nn.dot(SUN), sun = cs > 0 && free(h, SUN, 300) ? cs / Math.PI : 0, lp = [0, 0, 0];
      for (const l of lamps) { L.copy(l.p).sub(h); if (L.lengthSq() > 30) continue; const r = Math.max(L.length(), 0.25); L.normalize(); const e = nn.dot(L); if (e > 0 && free(h, L, r - 0.05)) for (let k = 0; k < 3; k++) lp[k] += (WARM[k] * l.i * e) / (r * r) / Math.PI; }
      names.forEach((m, j) => { for (let k = 0; k < 3; k++) hits[H + 3 + j * 3 + k] = al[k] * (sun * MODE[m].sun[k] + lp[k] * MODE[m].lamp); });
      h.addScaledVector(nn, 0.1); hits[H + 9] = al[0]; hits[H + 10] = al[1]; hits[H + 11] = al[2]; hits[H + 12] = h.x; hits[H + 13] = h.y; hits[H + 14] = h.z; hits[H + 15] = Math.atan2(nn.z, nn.x); hits[H + 16] = nn.y + 2;
    }
    valid[li] = inside / RAYS > 0.25 ? 0 : 1;
  });
  parentPort.on('message', (vols) => {
    const res = { day: new Float32Array(list.length * 12), eve: new Float32Array(list.length * 12) }, e = [0, 0, 0], v = [0, 0, 0], d = V3();
    for (let li = 0; li < list.length; li++) names.forEach((m, j) => {
      const R = res[m].subarray(li * 12, li * 12 + 12); R.set(base[li][m]);
      for (let i = 0; i < RAYS; i++) { const H = (li * RAYS + i) * F; for (let k = 0; k < 3; k++) v[k] = hits[H + 3 + j * 3 + k]; if (hits[H + 16] && vols) { const ny = hits[H + 16] - 2, s = Math.sqrt(Math.max(0, 1 - ny * ny)), t = hits[H + 15]; if (!fetchVol(vols[m], n, min, size, hits[H + 12], hits[H + 13], hits[H + 14], Math.cos(t) * s, ny, Math.sin(t) * s, e)) for (let k = 0; k < 3; k++) e[k] = MODE[m].sky[k] * 0.25; for (let k = 0; k < 3; k++) v[k] += hits[H + 9 + k] * e[k]; } put(R, d.set(hits[H], hits[H + 1], hits[H + 2]), v, 1 / RAYS); }
    });
    parentPort.postMessage({ res });
  });
  parentPort.postMessage({ list, valid, n, min, size });
} else {
  const out = new URL('../public/assets/light/', import.meta.url); fs.mkdirSync(out, { recursive: true }); const parts = Math.max(1, Math.min(Number(process.env.WORKERS ?? 6), os.cpus().length - 2)), pick = process.argv[2] ? process.argv.slice(2) : ALL, info = fs.existsSync(new URL('info.json', out)) ? JSON.parse(fs.readFileSync(new URL('info.json', out))) : {};
  const save = (name) => { const f = new URL('info.json', out), all = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : {}; all[name] = info[name]; fs.writeFileSync(f, JSON.stringify(all)); };   // floors may be run side by side
  for (const name of pick) {
    const t0 = Date.now(), ws = Array.from({ length: parts }, (_, part) => new Worker(new URL(import.meta.url), { workerData: { name, part, parts } })), reply = (w) => new Promise((ok, no) => { w.once('message', ok); w.once('error', no); });
    const meta = await Promise.all(ws.map(reply)), { n, min, size } = meta[0], N = n[0] * n[1] * n[2], valid = new Uint8Array(N); meta.forEach((g) => g.list.forEach((id, i) => { valid[id] = g.valid[i]; })); info[name] = { floor: load(name).floor, n, min, size };
    const near = (i, f) => { const X = i % n[0], Y = Math.floor(i / n[0]) % n[1], Z = Math.floor(i / n[0] / n[1]); for (const [a, b, e] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const x = X + a, y = Y + b, z = Z + e; if (x >= 0 && y >= 0 && z >= 0 && x < n[0] && y < n[1] && z < n[2]) f(x + n[0] * (y + n[1] * z)); } };
    const tidy = (v) => {                          // even out what noise is left, then fill points that sit inside walls
      for (let p = 0; p < 2; p++) { const w = v.slice(); for (let i = 0; i < N; i++) if (valid[i]) { let c = 2; for (let k = 0; k < 12; k++) w[i * 12 + k] = v[i * 12 + k] * 2; near(i, (q) => { if (valid[q]) { c++; for (let k = 0; k < 12; k++) w[i * 12 + k] += v[q * 12 + k]; } }); for (let k = 0; k < 12; k++) w[i * 12 + k] /= c; } v = w; }
      let ok = valid.slice(); for (let p = 0; p < 6; p++) { const nx = ok.slice(); for (let i = 0; i < N; i++) if (!ok[i]) { let c = 0; const s = new Float32Array(12); near(i, (q) => { if (ok[q]) { c++; for (let k = 0; k < 12; k++) s[k] += v[q * 12 + k]; } }); if (c) { for (let k = 0; k < 12; k++) v[i * 12 + k] = s[k] / c; nx[i] = 1; } } ok = nx; } return v;
    };
    let vols = null; for (let pass = 0; pass < 6; pass++) { const wait = ws.map(reply); ws.forEach((w) => w.postMessage(vols)); const got = await Promise.all(wait); vols = {}; for (const m of names) { const v = new Float32Array(N * 12); got.forEach((g, p) => meta[p].list.forEach((id, i) => v.set(g.res[m].subarray(i * 12, i * 12 + 12), id * 12))); vols[m] = tidy(v); } }
    for (const m of names) { const v = vols[m], half = new Uint16Array(N * 16), lum = []; for (let i = 0; i < N; i++) { for (let q = 0; q < 4; q++) { for (let k = 0; k < 3; k++) half[(q * N + i) * 4 + k] = THREE.DataUtils.toHalfFloat(v[i * 12 + q * 3 + k]); half[(q * N + i) * 4 + 3] = 15360; } if (valid[i]) lum.push(v[i * 12] * 0.21 + v[i * 12 + 1] * 0.72 + v[i * 12 + 2] * 0.07); } lum.sort((a, b) => a - b); info[name][m] = +lum[lum.length >> 1].toFixed(4); fs.writeFileSync(new URL(`${name}-${m}.bin`, out), Buffer.from(half.buffer)); }
    console.log(name, n.join('x'), 'clear points', lum0(valid), 'typical light', info[name].day, info[name].eve, ((Date.now() - t0) / 1000).toFixed(1) + 's'); await Promise.all(ws.map((w) => w.terminate())); save(name);
  }
   process.exit(0);
}
function lum0(v) { return v.reduce((a, b) => a + b, 0) + '/' + v.length; }
