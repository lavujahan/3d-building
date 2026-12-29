// Turns building.json (metres, taken from the CAD PDF) into meshes.
// Plan x -> three x, plan y (away from the road) -> three -z.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import { M, mapUV } from './materials.js';
import { furnish, palms } from './interior.js';

const SLAB = 0.15;

export class Bin {                                   // collects geometry per material, merges once
  constructor() { this.b = new Map(); }
  add(m, g, dims) { const n = g.index ? g.toNonIndexed() : g; if (dims !== true) { if (m.userData.uv) mapUV(n, m, dims); else if (!m.map) n.deleteAttribute('uv'); } (this.b.get(m) ?? this.b.set(m, []).get(m)).push(n); }
  poly(m, polys, y0, h) {
    for (const [ext, ...holes] of polys) {
      const s = new THREE.Shape(ext.map(([x, y]) => new THREE.Vector2(x, y)));
      s.holes = holes.map((r) => new THREE.Path(r.map(([x, y]) => new THREE.Vector2(x, y))));
      this.add(m, new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y0, 0));
    }
  }
  box(m, x0, y0, x1, y1, z0, z1) {            // plan rectangle, heights z0..z1
    this.add(m, new THREE.BoxGeometry(Math.abs(x1 - x0), z1 - z0, Math.abs(y1 - y0)).translate((x0 + x1) / 2, (z0 + z1) / 2, -(y0 + y1) / 2));
  }
  bar(m, x0, y0, x1, y1, t, z0, z1) {         // box along a plan line
    const L = Math.hypot(x1 - x0, y1 - y0); if (L < 0.01 || z1 - z0 < 0.01) return;
    const g = new THREE.BoxGeometry(L, z1 - z0, t).toNonIndexed(); if (m.userData.uv) mapUV(g, m, [L, z1 - z0, t]); else if (!m.map) g.deleteAttribute('uv');
    this.add(m, g.rotateY(Math.atan2(y1 - y0, x1 - x0)).translate((x0 + x1) / 2, (z0 + z1) / 2, -(y0 + y1) / 2), true);
  }
  slope(m, a, b, t) {                         // thin bar between two 3D points [x, planY, height]
    const p = new THREE.Vector3(a[0], a[2], -a[1]), q = new THREE.Vector3(b[0], b[2], -b[1]), d = q.clone().sub(p);
    const g = new THREE.BoxGeometry(t, t, d.length());
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.clone().normalize()));
    const c = p.add(q).multiplyScalar(0.5); this.add(m, g.translate(c.x, c.y, c.z));
  }
  cyl(m, x, y, z0, z1, r0, r1, seg) { this.add(m, new THREE.CylinderGeometry(r1, r0, z1 - z0, seg).translate(x, (z0 + z1) / 2, -y)); }
  panel(m, x, y, z, w, h, axis) {             // flat picture; axis is the direction it faces along
    const g = new THREE.PlaneGeometry(w, h); if (axis === 'x') g.rotateY(Math.PI / 2); this.add(m, g.translate(x, z + h / 2, -y));
  }
  tri(m, v) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((v.length / 3) * 2), 2)); this.add(m, g); }
  leaf(m, x, y, z, a, len, h, w) {            // upright arching leaf from a pot
    const c = Math.cos(a), s = Math.sin(a), P = (t, k) => [x + c * len * t * t - s * w * k, z + h * (t - 0.28 * t * t * t), -(y + s * len * t * t + c * w * k)], v = [];
    for (let i = 0; i < 4; i++) { const t0 = i / 4, t1 = (i + 1) / 4, k0 = Math.sin(Math.PI * (0.1 + t0 * 0.85)), k1 = Math.sin(Math.PI * (0.1 + t1 * 0.88)); v.push(...P(t0, k0), ...P(t0, -k0), ...P(t1, -k1), ...P(t0, k0), ...P(t1, -k1), ...P(t1, k1)); }
    this.tri(m, v);
  }
  frond(m, x, y, z, a, len, rise) {           // drooping palm frond with leaflets
    const c = Math.cos(a), s = Math.sin(a), v = [], P = (t, k, d) => [x + c * len * t - s * k, z + rise * t * 1.6 - (rise + 1.5) * t * t - d, -(y + s * len * t + c * k)];
    for (let i = 0; i < 12; i++) { const t = 0.06 + i / 13, w = 0.62 * Math.sin(Math.PI * (0.16 + t * 0.8)); for (const e of [-1, 1]) v.push(...P(t, 0, 0), ...P(t + 0.06, 0, 0), ...P(t + 0.1, e * w, 0.22)); }
    this.tri(m, v);
  }
  group(name) {
    const g = new THREE.Group(); g.name = name;
    for (const [m, list] of this.b) {
      const mesh = new THREE.Mesh(mergeGeometries(list), m);
      mesh.castShadow = !m.transparent; mesh.receiveShadow = true; g.add(mesh);
      list.forEach((x) => x.dispose());
    }
    return g;
  }
}

function rail(b, pts, h = 1.0) {              // pts: [x, y, z]
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1], q = pts[i], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.9));
    b.slope(M.rail, [p[0], p[1], p[2] + h], [q[0], q[1], q[2] + h], 0.05);
    b.slope(M.rail, [p[0], p[1], p[2] + h * 0.5], [q[0], q[1], q[2] + h * 0.5], 0.025);
    for (let j = 0; j <= n; j++) { const t = j / n, x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t, z = p[2] + (q[2] - p[2]) * t; b.box(M.rail, x - 0.015, y - 0.015, x + 0.015, y + 0.015, z, z + h); }
  }
}

function stairs(b, s, z0) {
  const { n, n1, y, x: [a0, a1, b0, b1], land } = s, R = 0.15, T = 0.3, m = n - n1;
  for (let i = 1; i < n1; i++) { const y0 = y - T * (n1 - i); b.box(M.stair, a0, y0, a1, y0 + T, z0 + i * R - 0.26, z0 + i * R); }
  b.box(M.stair, land[0], land[2], land[1], land[3], z0 + n1 * R - 0.15, z0 + n1 * R);
  for (let i = 1; i < m; i++) b.box(M.stair, b0, y - T * i, b1, y - T * (i - 1), z0 + (n1 + i) * R - 0.26, z0 + (n1 + i) * R);
  rail(b, [[a1 - 0.04, y - T * (n1 - 1), z0 + R], [a1 - 0.04, y, z0 + n1 * R], [b0 + 0.04, y, z0 + n1 * R], [b0 + 0.04, y - T * (m - 1), z0 + n * R]], 0.9);
}

function openings(b, f, z0, top, ground) {          // ground: the two main entrances have their own doors (entrance.js)
  for (const [x0, y0, x1, y1, sill, head] of f.win) {
    if (ground && x0 === 8.38) { b.bar(M.wall, x0, y0, x1, y1, 0.2, z0 + head, top); continue; }
    const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(L / 1.5)), ux = (x1 - x0) / L, uy = (y1 - y0) / L;
    b.bar(M.wall, x0, y0, x1, y1, 0.2, z0, z0 + sill);
    b.bar(M.wall, x0, y0, x1, y1, 0.2, z0 + head, top);
    b.bar(M.glass, x0, y0, x1, y1, 0.02, z0 + sill, z0 + head);
    b.bar(M.frame, x0, y0, x1, y1, 0.08, z0 + sill, z0 + sill + 0.05);
    b.bar(M.frame, x0, y0, x1, y1, 0.08, z0 + head - 0.05, z0 + head);
    for (let i = 0; i <= n; i++) { const t = Math.min(Math.max((L * i) / n, 0.025), L - 0.025), x = x0 + ux * t, y = y0 + uy * t; b.bar(M.frame, x - ux * 0.025, y - uy * 0.025, x + ux * 0.025, y + uy * 0.025, 0.08, z0 + sill, z0 + head); }
  }
  for (const [hx, hy, cx, cy, ox, oy, t, h] of f.doors) {
    b.bar(M.wall, hx, hy, cx, cy, t, z0 + h, top);
    if (ground && hx === 14.05) continue;
    const L = Math.hypot(cx - hx, cy - hy), a = Math.atan2(cy - hy, cx - hx);
    let d = Math.atan2(oy - hy, ox - hx) - a; d = Math.atan2(Math.sin(d), Math.cos(d));
    b.bar(M.door, hx, hy, hx + Math.cos(a + d * 0.85) * L, hy + Math.sin(a + d * 0.85) * L, 0.04, z0, z0 + h);
  }
  for (const [x0, x1, y] of [[3.8, 4.62, 4.2], [7.85, 8.65, 20.38]]) {   // lift doors
    b.bar(M.lift, x0, y, x1, y, 0.06, z0, z0 + 2.1); b.bar(M.wall, x0, y, x1, y, 0.2, z0 + 2.1, top);
  }
}

function poolDeck(b) {                        // third floor, right-hand side
  const f = 11.55, d = 12.9;
  const block = (x0, y0, x1, y1) => { b.box(M.wall, x0, y0, x1, y1, f, d - 0.06); b.box(M.deck, x0, y0, x1, y1, d - 0.06, d); };
  block(14.15, 0, 16.25, 12.93); block(16.25, 8.45, 17.95, 15.45); block(17.95, 11.18, 20.85, 15.45); block(19.35, 15.45, 20.85, 15.67);
  const pool = (o, i) => { b.poly(M.tile, [[[[o[0], o[1]], [o[2], o[1]], [o[2], o[3]], [o[0], o[3]]], [[i[0], i[1]], [i[2], i[1]], [i[2], i[3]], [i[0], i[3]]]]], f, d + 0.04 - f); b.box(M.tile, i[0], i[1], i[2], i[3], f, f + 0.3); b.box(M.water, i[0], i[1], i[2], i[3], f + 0.32, d - 0.08); };
  pool([16.25, -0.6, 21.45, 8.45], [16.5, 0.22, 20.62, 8.25]); pool([17.95, 8.45, 21.45, 11.18], [18.17, 8.47, 20.65, 10.95]);
  for (let y = 8.9; y < 11; y += 0.55) b.add(M.green, new THREE.IcosahedronGeometry(0.3, 1).translate(21.1, d + 0.25, -y));
  const r = 1.35 / 10;                        // steps from the restaurant door up to the deck
  b.box(M.stair, 14.15, 14.45, 15.17, 15.45, f, f + r); b.box(M.stair, 15.17, 14.45, 15.7, 15.45, f, f + 2 * r); b.box(M.stair, 15.7, 14.45, 16.25, 15.45, f, f + 3 * r);
  for (let i = 0; i < 6; i++) b.box(M.stair, 15.17, 14.45 - 0.253 * (i + 1), 16.25, 14.45 - 0.253 * i, f, f + (4 + i) * r);
  const s = (i) => d + 0.15 * i;              // open stair from the deck to the fourth-floor passage
  b.box(M.stair, 19.35, 15, 20.85, 15.3, d, s(1)); b.box(M.stair, 19.35, 15.3, 20.85, 15.6, d, s(2)); b.box(M.stair, 19.35, 15.67, 20.85, 17.17, s(3) - 0.15, s(3));
  for (let i = 4; i < 15; i++) b.box(M.stair, 19.35 - 0.3 * (i - 3), 15.67, 19.35 - 0.3 * (i - 4), 17.17, s(i) - 0.3, s(i));
  b.box(M.stair, 14.15, 15.67, 16.05, 17.17, 15, 15.15);
  rail(b, [[20.8, 15, d], [20.8, 15.67, s(3)], [20.8, 17.12, s(3)], [19.35, 17.12, s(3)], [16.05, 17.12, s(15)], [14.2, 17.12, s(15)]]);
  rail(b, [[20.8, 11.2, d], [20.8, 15, d]]); rail(b, [[14.2, 0.05, d], [16.25, 0.05, d]]);
  for (const y of [9.8, 11.3]) { b.box(M.linen, 14.6, y - 0.32, 16.4, y + 0.32, d + 0.25, d + 0.35); b.box(M.wood, 14.6, y - 0.32, 16.4, y + 0.32, d, d + 0.25); }
}

export function buildModel(data, around = false) {      // around: the mapped neighbourhood is drawn too, with its own trees
  const floors = data.floors.map((f, k) => {
    const b = new Bin(), z = f.level, top = z + f.height - SLAB, open = k === 9;
    b.poly(k === 0 ? M.paving : M.slab, f.slab, z - (k === 0 ? 0.25 : SLAB), k === 0 ? 0.25 : SLAB);
    b.poly(M.wall, f.walls, z, top - z);
    for (const p of f.wallsOut) b.poly(k > 0 && p[0].some(([, y]) => y < -0.5) ? M.fin : M.wall, [p], k === 1 ? 0 : z, z + f.height - (k === 1 ? 0 : z));
    b.poly(M.col, f.cols, z, top - z);
    if (f.low) b.poly(M.wall, f.low, z, 1.1);
    if (f.pump) { b.poly(M.wall, f.pump, z, 2.3); b.box(M.paving, -3.8, 0.13, 0, 10.4, z - 0.25, z); }
    f.shades.forEach((s) => (k === 1 && around && s.p[0][0].some(([x, y]) => x === 14.15 && y === 15.67)) || b.poly(M.shade, s.p, z + s.h, 0.1));
    openings(b, f, z, top, k === 1 && around);
    f.stairs?.forEach((s) => stairs(b, s, z));
    const inner = new Bin(); furnish(inner, k, z, f);
    if (k === 1 && !around) for (const [y, h] of [[-1.2, 0.45], [-1.65, 0.3], [-2.1, 0.15]]) b.box(M.paving, 5.16, y, 14.15, 0, 0, h);
    if (k === 4) poolDeck(b);
    if (open) for (const [x, y] of [[9.3, 15.3], [9.3, 11.0], [9.3, 7.4], [0.11, 13], [0.11, 10]]) b.box(M.frame, x - 0.05, y - 0.05, x + 0.05, y + 0.05, z, z + 2.45);
    const g = b.group(f.name); g.userData.k = k; g.add(g.userData.furniture = inner.group('Furniture')); return g;
  });
  const r = new Bin(), R = data.roofs, T = 30.9;
  r.poly(M.slab, R.main, T - SLAB, SLAB);
  r.box(M.shade, R.canopy[0], R.canopy[1], R.canopy[2], R.canopy[3], 30.2, 30.3);
  r.poly(M.wall, R.core, T - SLAB, 33.11 - T + SLAB); r.poly(M.slab, R.coreRoof, 33.11, 0.15);
  r.poly(M.fin, [[[[0, -1.2], [5.38, -1.2], [5.38, 6.65], [0, 6.65]], [[0.2, -1], [5.18, -1], [5.18, 6.45], [0.2, 6.45]]]], 33.26, 1.05);
  for (const x of [0, 5.07]) r.box(M.fin, x, -1.2, x + 0.22, 0, T - SLAB, 33.11);
  r.box(M.wall, 4.15, 20.1, 7.1, 22.5, T, 33.2); r.box(M.slab, 3.55, 19.5, 7.7, 23.1, 33.2, 33.35);
  const roof = r.group('Roof');

  const s = new Bin(), S = data.site;
  s.poly(M.earth, S.ground, -4.45, 4.41); s.poly(M.paving, S.ground, -0.04, 0.04); s.poly(M.fence, S.fence, 0, 1.5);
  // ramp down to the basement
  const P = [[-2.15, -6.6], [-2.15, -0.2], [-2.15, 19.1], [3.21, 24.87], [6.2, 24.87]], W = 2.1, len = [0]; let acc = 0;
  for (let i = 2; i < P.length; i++) { acc += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); len.push(acc); }
  const off = P.map((p, i) => { const n = (a, c) => { const l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [-(c[1] - a[1]) / l, (c[0] - a[0]) / l]; }; const n1 = n(P[Math.max(i - 1, 0)], P[Math.max(i, 1)]), n2 = n(P[Math.min(i, P.length - 2)], P[Math.min(i + 1, P.length - 1)]); let v = [n1[0] + n2[0], n1[1] + n2[1]]; const q = 2 / (v[0] ** 2 + v[1] ** 2); return [v[0] * q * W, v[1] * q * W]; });
  const hgt = [0.01, ...len.map((l) => 0.01 - (4.2 * l) / acc)], v = [];
  for (let i = 1; i < P.length - 1; i++) {
    const L = (j, sg) => [P[j][0] + sg * off[j][0], hgt[j], -(P[j][1] + sg * off[j][1])];
    const a = L(i, 1), c = L(i, -1), d = L(i + 1, 1), e = L(i + 1, -1); v.push(...a, ...c, ...e, ...a, ...e, ...d);
  }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); rg.computeVertexNormals();
  rg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((v.length / 3) * 2), 2)); s.add(M.road, rg);
  if (!around) {                                       // plain ground and road, used when calculating the light
    s.poly(M.grass, [[[[-260, -6.6], [280, -6.6], [280, 280], [-260, 280]], S.plot[0]]], -0.1, 0.06);
    s.box(M.road, -260, -20, 280, -6.6, -0.1, -0.03); s.box(M.grass, -260, -260, 280, -20, -0.1, -0.04);
    for (let x = -154; x < 176; x += 6) s.box(M.linen, x, -13.4, x + 3, -13.25, -0.03, -0.015);
    palms(s);
  }
  const site = s.group('Site');
  const c = new Bin(); c.poly(M.paving, S.cover, 0.15, 0.2); const cover = c.group('Cover');
  return { floors, roof, site, cover };
}
