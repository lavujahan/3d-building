// Indian cars, modelled here from their published length, width, height and wheelbase. No maker's badges; number plates are left blank.
// Each car is one smooth shell (x forward, y to the left, z up; origin on the ground, midway along the car). Windows, lamps and grilles are cut out of it.
import * as THREE from 'three';
import { M } from './materials.js';

const PAINT = 'paint', BLACK = M.tyre, GLASS = M.screen, METAL = M.steel, LAMP = [0.85, 0.88, 0.9], TAIL = [0.36, 0.008, 0.01], PLATE = [0.8, 0.8, 0.78];   // lists are colours on the paint material
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const line = (l, x) => { if (x <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (x <= l[i][0]) { const [a, b] = l[i - 1], [c, d] = l[i]; return b + ((d - b) * (x - a)) / (c - a); } return l[l.length - 1][1]; };
const soft = (l, x, r) => { let t = 0; for (let i = -3; i <= 3; i++) t += line(l, x + (i * r) / 3); return t / 7; };          // a line with rounded corners

// Half of the outline across the car at x: underside, sill, widest point, shoulder, roof edge, middle of the roof
function section(w, z0, belt, top, s) {
  const h = top - belt, wr = Math.max(0.05, w - 0.05 - s.tuck * h), R = Math.min(s.edge, h * 0.45 + 0.012), drop = Math.min(0.045, h * 0.5), out = [];
  const key = [[w - 0.3, z0], [w - 0.07, z0, 0.06], [w, z0 + (belt - z0) * 0.62, 0.16], [w - 0.018, belt, 0.035], [wr, top - drop, R]];
  out.push(key[0]);
  for (let i = 1; i < key.length; i++) {
    const [y, z, r] = key[i], a = key[i - 1], b = key[i + 1] ?? [0, top - drop * 0.2], la = Math.hypot(a[0] - y, a[1] - z) || 1, lb = Math.hypot(b[0] - y, b[1] - z) || 1, ra = Math.min(r, la * 0.45), rb = Math.min(r, lb * 0.45);
    const p = [y + ((a[0] - y) * ra) / la, z + ((a[1] - z) * ra) / la], q = [y + ((b[0] - y) * rb) / lb, z + ((b[1] - z) * rb) / lb];
    for (let k = 0; k <= 4; k++) { const t = k / 4, u = 1 - t; out.push([u * u * p[0] + 2 * u * t * y + t * t * q[0], u * u * p[1] + 2 * u * t * z + t * t * q[1]]); }
  }
  const [ye, ze] = out[out.length - 1]; for (let k = 1; k <= 4; k++) { const f = 1 - k / 4; out.push([ye * f, top - (top - ze) * f * f]); }
  return out;
}
function shell(s) {                                                    // the left half, as triangles with smooth normals
  const E = s.L / 2, Rc = s.corner, xs = [], N = Math.round((s.L - 2 * Rc) / 0.085);
  for (let i = 0; i < 7; i++) xs.push([-E + Rc - Rc * Math.cos((i / 7) * Math.PI / 2), i / 7]); for (let i = 0; i <= N; i++) xs.push([-E + Rc + ((s.L - 2 * Rc) * i) / N, 1]); for (let i = 6; i >= 0; i--) xs.push([E - Rc + Rc * Math.cos((i / 7) * Math.PI / 2), i / 7]);
  const lean = (x, z) => x - (x > 0 ? soft(s.nose, z, 0.04) * ease((x - E + 0.55) / 0.5) : -soft(s.tail, z, 0.04) * ease((-x - E + 0.4) / 0.38));
  const rows = xs.map(([x, e]) => {
    const d = E - Math.abs(x), w = soft(s.plan, x, 0.2) - Rc * (1 - Math.sin((e * Math.PI) / 2)), Rt = 0.07, t = d < Rt ? Rt * (1 - Math.sqrt(1 - ((Rt - d) / Rt) ** 2)) : 0, top = soft(s.top, x, 0.07) - t;
    return section(w, s.z0 + t + 0.1 * ease((Math.abs(x) - E + 0.45) / 0.45), Math.min(soft(s.belt, x, 0.1), top - 0.045) , top, s).map(([y, z]) => [x, y, z]);
  });
  const cap = (r) => [0.7, 0.35, 0].map((f) => r.map(([x, y, z]) => [x, y * f, z])), all = [...cap(rows[0]).reverse(), ...rows, ...cap(rows[rows.length - 1])].map((r) => r.map(([x, y, z]) => [lean(x, z), y, z]));
  const n = all[0].length, P = all.flat(), Q = P.map(() => [0, 0, 0]), tris = [], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  for (let j = 0; j < all.length - 1; j++) for (let i = 0; i < n - 1; i++) for (const t of [[j * n + i, (j + 1) * n + i + 1, (j + 1) * n + i], [j * n + i, j * n + i + 1, (j + 1) * n + i + 1]]) { const c = cross(sub(P[t[1]], P[t[0]]), sub(P[t[2]], P[t[0]])); if (Math.hypot(...c) < 1e-9) continue; t.forEach((k) => { for (let q = 0; q < 3; q++) Q[k][q] += c[q]; }); tris.push([t, c]); }
  const where = new Map(), idx = P.map((p) => { const k = p.map((v) => v.toFixed(4)).join(); if (!where.has(k)) where.set(k, [0, 0, 0]); return where.get(k); }); Q.forEach((q, i) => { for (let k = 0; k < 3; k++) idx[i][k] += q[k]; });
  idx.forEach((q, i) => { if (Math.abs(P[i][1]) < 1e-6) q[1] = 0; }); const V = P.map((p, i) => { const q = idx[i], l = Math.hypot(...q) || 1; return [...p, q[0] / l, q[1] / l, q[2] / l]; });
  return tris.map(([t, c]) => { const l = Math.hypot(...c); return { m: PAINT, v: t.map((k) => V[k]), n: c.map((v) => v / l) }; });
}

// Cutting: polygon corners go anticlockwise or clockwise, but must bulge outwards everywhere. Views: side (x, z), front and rear (y, z), top (x, y), any (x, z)
const VIEW = { side: [0, 2, (n) => n[1] > 0.3], front: [1, 2, (n) => n[0] > 0.17], rear: [1, 2, (n) => n[0] < -0.17], top: [0, 1, (n) => n[2] > 0.5], any: [0, 2, () => true] };
function cut(faces, [view, m, poly, range]) {
  const [A, B, facing] = VIEW[view], out = [], turn = Math.sign(poly.reduce((t, [a, b], i) => { const [c, d] = poly[(i + 1) % poly.length]; return t + a * d - c * b; }, 0));
  const planes = poly.map(([a, b], i) => { const [c, d] = poly[(i + 1) % poly.length]; return [-(d - b) * turn, (c - a) * turn, ((d - b) * a - (c - a) * b) * turn]; }), a0 = Math.min(...poly.map((p) => p[0])), a1 = Math.max(...poly.map((p) => p[0])), b0 = Math.min(...poly.map((p) => p[1])), b1 = Math.max(...poly.map((p) => p[1]));
  for (const f of faces) {
    const v = f.v; if (!facing(f.n) || v.every((p) => p[A] <= a0) || v.every((p) => p[A] >= a1) || v.every((p) => p[B] <= b0) || v.every((p) => p[B] >= b1) || (range && v.some((p) => p[0] < range[0] || p[0] > range[1]))) { out.push(f); continue; }
    let cur = v; const rest = [];
    for (const [a, b, c] of planes) {
      const d = cur.map((p) => a * p[A] + b * p[B] + c); if (d.every((q) => q >= -1e-7)) continue; if (d.every((q) => q <= 1e-7)) { cur = null; break; } const yes = [], no = [];
      cur.forEach((p, i) => { const j = (i + 1) % cur.length, q = cur[j]; (d[i] >= 0 ? yes : no).push(p); if (d[i] >= 0 !== d[j] >= 0) { const t = d[i] / (d[i] - d[j]), x = p.map((k, g) => k + (q[g] - k) * t); yes.push(x); no.push(x); } }); rest.push(no); cur = yes;
    }
    if (!cur) { out.push(f); continue; } rest.forEach((r) => { if (r.length > 2) out.push({ ...f, v: r }); }); if (m && cur.length > 2) out.push({ ...f, m, v: cur });
  }
  return out;
}
const round = (x, z, r, n = 22) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * Math.PI * 2), z + r * Math.sin((i / n) * Math.PI * 2)]);
const rect = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];
const F = (m, ...p) => ['front', m, p.length === 4 && !Array.isArray(p[0]) ? rect(...p) : p], R = (m, ...p) => ['rear', m, p.length === 4 && !Array.isArray(p[0]) ? rect(...p) : p], S = (m, ...p) => ['side', m, p.length === 4 && !Array.isArray(p[0]) ? rect(...p) : p];

function wheel(put, x, y, r, w, dark) {                                 // tyre, dished rim and five split spokes
  const T = Math.PI / 2, rim = r * 0.68, at = (g) => g.translate(x, r, -y);
  put(BLACK, at(new THREE.LatheGeometry([[rim, -w / 2 + 0.01], [r - 0.035, -w / 2], [r - 0.008, -w / 2 + 0.025], [r, -w / 4], [r, w / 4], [r - 0.008, w / 2 - 0.025], [r - 0.035, w / 2], [rim, w / 2 - 0.01], [rim - 0.012, w / 2 - 0.05], [0.001, w / 2 - 0.06]].map(([a, b]) => new THREE.Vector2(a, b)), 26).rotateX(-T)));
  const face = -w / 2, m = dark ? BLACK : METAL; put(m, at(new THREE.TorusGeometry(rim - 0.006, 0.011, 5, 26).translate(0, 0, face + 0.012))); put(m, at(new THREE.CylinderGeometry(0.045, 0.05, 0.03, 12).rotateX(T).translate(0, 0, face + 0.02)));
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) put(m, at(new THREE.BoxGeometry(0.03, rim - 0.03, 0.022).translate(0, rim / 2 + 0.01, face + 0.022).rotateZ(s * 0.17 + (i * Math.PI * 2) / 5)));
}

// ---- the cars ----  L W H, wheelbase wb, front overhang fo, wheel radius r. top: outline of bonnet, windscreen, roof and back; belt: bottom of the windows
const mirrored = (m, g) => [[m, g], [m, g.clone().scale(1, 1, -1)]];
const TYPES = {
  kylaq: { L: 3.995, W: 1.783, wb: 2.566, fo: 0.8, r: 0.335, z0: 0.23, tuck: 0.36, edge: 0.1, corner: 0.3, rails: [0.1, -1.45, 1.6], clad: 0.41, colours: ['#8d8250', '#e6e7e5', '#7b1218'],
    top: [[-2, 0.98], [-1.88, 1.05], [-1.64, 1.5], [-1.5, 1.555], [-0.3, 1.6], [0.2, 1.575], [0.98, 1.06], [1.8, 0.985], [2, 0.95]], belt: [[-2, 0.98], [-1, 1.0], [0.95, 0.95], [2, 0.88]], nose: [[0.3, 0.05], [0.55, 0], [0.8, 0.01], [1, 0.05]], tail: [[0.3, 0.05], [0.6, 0], [1, 0.05]],
    glass: [[0.78, 0.985], [0.2, 1.47], [-1.12, 1.485], [-1.5, 1.4], [-1.56, 1.035]], pillars: [-0.12, -1.0], doors: [0.9, -0.12, -1.0], cuts: [
      F(BLACK, 0, 0.67, 0.5, 0.86), ...[0.06, 0.15, 0.24, 0.33, 0.42].map((y) => F(METAL, y, 0.7, y + 0.016, 0.84)), F(BLACK, 0.5, 0.79, 0.84, 0.87), F(LAMP, 0.53, 0.81, 0.83, 0.855), F(BLACK, 0.55, 0.58, 0.8, 0.72), F(LAMP, 0.59, 0.61, 0.67, 0.69), F(LAMP, 0.7, 0.61, 0.78, 0.69), F(BLACK, 0, 0.36, 0.64, 0.54), F(METAL, 0, 0.32, 0.42, 0.385),
      R(BLACK, 0, 0.86, 0.58, 0.95), R(TAIL, 0.56, 0.84, 0.88, 0.97), R(BLACK, 0, 0.3, 0.88, 0.52), R(METAL, 0, 0.33, 0.45, 0.4)] },
  xuv3xo: { L: 3.99, W: 1.821, wb: 2.6, fo: 0.8, r: 0.345, z0: 0.24, tuck: 0.36, edge: 0.11, corner: 0.34, rails: [0.1, -1.4, 1.63], clad: 0.44, roof: 1.5, colours: ['#d79c14', '#24262a', '#e8e9e8'],
    top: [[-2, 1.0], [-1.9, 1.08], [-1.68, 1.5], [-1.5, 1.57], [-0.3, 1.625], [0.2, 1.6], [0.98, 1.1], [1.75, 1.01], [2, 0.95]], belt: [[-2, 1.03], [-1.2, 1.05], [0.95, 0.98], [2, 0.88]], nose: [[0.3, 0.06], [0.6, 0], [0.8, 0.01], [1, 0.07]], tail: [[0.3, 0.06], [0.6, 0], [1, 0.05]],
    glass: [[0.78, 1.015], [0.2, 1.5], [-1.05, 1.51], [-1.42, 1.42], [-1.3, 1.08]], pillars: [-0.1, -0.98], doors: [0.92, -0.1, -0.98], cuts: [
      F(BLACK, [0, 0.56], [0.44, 0.56], [0.55, 0.72], [0.55, 0.88], [0, 0.88]), ...[0.07, 0.2, 0.33, 0.46].flatMap((y) => [F(METAL, [y, 0.76], [y + 0.07, 0.82], [y + 0.07, 0.845]), F(METAL, [y, 0.63], [y + 0.07, 0.69], [y + 0.07, 0.715])]), F(BLACK, 0.55, 0.6, 0.85, 0.9), F(LAMP, 0.6, 0.68, 0.7, 0.78), F(LAMP, 0.72, 0.68, 0.81, 0.78), F(LAMP, 0.56, 0.87, 0.89, 0.905), F(LAMP, [0.83, 0.87], [0.89, 0.87], [0.8, 0.5], [0.755, 0.5]), F(BLACK, 0, 0.32, 0.66, 0.5), F(METAL, 0, 0.31, 0.45, 0.36),
      R(TAIL, 0, 0.965, 0.9, 1.0), R(TAIL, [0.72, 1.0], [0.9, 1.0], [0.9, 0.8], [0.84, 0.8]), R(BLACK, 0, 0.3, 0.9, 0.54), R(METAL, 0, 0.33, 0.45, 0.4)] },
  thar: { L: 3.78, W: 1.5, over: 1.82, wb: 2.45, fo: 0.68, r: 0.385, z0: 0.42, tuck: 0.12, edge: 0.05, corner: 0.09, colours: ['#8d1512', '#1f2a24', '#23272b'], arch: 0.08,
    top: [[-1.89, 1.8], [-1.0, 1.82], [0.28, 1.8], [0.62, 1.24], [0.7, 1.19], [1.7, 1.13], [1.89, 1.1]], belt: [[-1.89, 1.2], [0.6, 1.16], [1.89, 1.05]], nose: [[0.4, 0], [1.2, 0.02]], tail: [[0.4, 0], [1.2, 0], [1.8, 0.07]],
    glass: [[0.46, 1.23], [0.2, 1.67], [-0.55, 1.67], [-0.55, 1.23]], pillars: [], doors: [0.56, -0.6], cuts: [S(GLASS, -1.62, 1.3, -0.82, 1.67), ...[0.045, 0.155, 0.265].map((y) => F(BLACK, y, 0.74, y + 0.065, 1.0)), F(BLACK, 0, 0.42, 0.75, 0.66), S(BLACK, -1.9, 0.4, 1.9, 0.52)], extra: thar },
  baleno: { L: 3.99, W: 1.745, wb: 2.52, fo: 0.83, r: 0.315, z0: 0.18, tuck: 0.42, edge: 0.13, corner: 0.42, clad: 0.24, colours: ['#1d3f78', '#c9cccd', '#e9eaea'],
    top: [[-2, 0.9], [-1.93, 0.98], [-1.66, 1.32], [-1.4, 1.43], [-0.5, 1.5], [0.05, 1.475], [1.0, 0.98], [1.75, 0.85], [2, 0.74]], belt: [[-2, 0.93], [-1.2, 0.95], [1, 0.87], [2, 0.7]], nose: [[0.2, 0.06], [0.45, 0], [0.65, 0.02], [0.85, 0.1]], tail: [[0.25, 0.06], [0.55, 0], [0.95, 0.05]],
    glass: [[0.84, 0.905], [0.1, 1.38], [-0.95, 1.385], [-1.45, 1.22], [-1.5, 1.0]], pillars: [-0.1, -0.95], doors: [0.92, -0.1, -0.95], sill: true, cuts: [
      F(BLACK, [0, 0.5], [0.42, 0.5], [0.52, 0.66], [0, 0.68]), ...[0.54, 0.585, 0.63].map((z) => F(METAL, 0, z, 0.4, z + 0.007)), F(METAL, [0, 0.475], [0.46, 0.475], [0.6, 0.62], [0.58, 0.64], [0.44, 0.5], [0, 0.5]), F(BLACK, [0.55, 0.62], [0.5, 0.69], [0.84, 0.78], [0.86, 0.66]), F(LAMP, [0.58, 0.645], [0.56, 0.685], [0.83, 0.755], [0.84, 0.675]), F(BLACK, 0, 0.25, 0.6, 0.39), F(BLACK, [0.66, 0.28], [0.8, 0.28], [0.8, 0.46], [0.72, 0.44]), F(LAMP, 0.71, 0.33, 0.77, 0.38),
      R(TAIL, [0.5, 0.8], [0.5, 0.85], [0.87, 0.92], [0.87, 0.72], [0.74, 0.74]), R(METAL, 0, 0.8, 0.5, 0.825), R(BLACK, 0, 0.24, 0.7, 0.4)] },
  swift: { L: 3.86, W: 1.735, wb: 2.45, fo: 0.82, r: 0.31, z0: 0.18, tuck: 0.4, edge: 0.13, corner: 0.42, clad: 0.23, roof: 1.395, colours: ['#a3131a', '#d7672a', '#d9dbdb'],
    top: [[-1.93, 0.93], [-1.86, 1.0], [-1.6, 1.36], [-1.35, 1.46], [-0.5, 1.52], [0.05, 1.5], [0.86, 1.0], [1.6, 0.9], [1.93, 0.78]], belt: [[-1.93, 0.95], [-1.1, 0.96], [0.9, 0.9], [1.93, 0.74]], nose: [[0.2, 0.06], [0.45, 0], [0.65, 0.02], [0.85, 0.1]], tail: [[0.25, 0.06], [0.55, 0], [0.95, 0.05]],
    glass: [[0.7, 0.935], [0.08, 1.395], [-0.9, 1.4], [-1.2, 1.32], [-1.12, 1.0]], pillars: [-0.12, -0.9], doors: [0.82, -0.12, -0.9], cuts: [
      F(BLACK, [0, 0.44], [0.36, 0.44], [0.5, 0.56], [0.44, 0.69], [0, 0.7]), F(BLACK, [0.55, 0.6], [0.52, 0.72], [0.82, 0.82], [0.86, 0.64]), F(LAMP, [0.6, 0.655], [0.59, 0.71], [0.72, 0.755], [0.72, 0.67]), F(LAMP, [0.74, 0.76], [0.74, 0.785], [0.84, 0.81], [0.85, 0.65], [0.82, 0.65]), F(BLACK, 0, 0.24, 0.62, 0.36), F(BLACK, 0.68, 0.32, 0.8, 0.45), F(METAL, 0, 0.225, 0.6, 0.245),
      R(BLACK, 0.58, 0.74, 0.87, 0.94), R(TAIL, 0.61, 0.765, 0.86, 0.915), R(BLACK, 0, 0.24, 0.7, 0.42)] },
  nexon: { L: 3.995, W: 1.804, wb: 2.498, fo: 0.83, r: 0.34, z0: 0.23, tuck: 0.4, edge: 0.13, corner: 0.38, rails: [0.05, -1.25, 1.58], clad: 0.42, colours: ['#256b78', '#4a4256', '#ecedec'],
    top: [[-2, 1.02], [-1.9, 1.1], [-1.55, 1.42], [-1.25, 1.53], [-0.4, 1.6], [0.1, 1.575], [0.92, 1.08], [1.7, 1.0], [2, 0.93]], belt: [[-2, 1.06], [-1.2, 1.08], [0.9, 0.97], [2, 0.88]], nose: [[0.3, 0.06], [0.6, 0], [0.8, 0.02], [1, 0.09]], tail: [[0.3, 0.06], [0.6, 0], [1, 0.05]],
    glass: [[0.72, 1.0], [0.12, 1.475], [-0.85, 1.48], [-1.45, 1.3], [-1.38, 1.115]], pillars: [-0.14, -0.98], doors: [0.86, -0.14, -0.98], sill: true, cuts: [
      F(BLACK, 0, 0.8, 0.88, 0.88), F(LAMP, 0.46, 0.835, 0.88, 0.868), F(BLACK, [0, 0.44], [0.5, 0.44], [0.58, 0.68], [0, 0.68]), ...[0.5, 0.57, 0.64].map((z) => F(METAL, 0, z, 0.5, z + 0.007)), F(BLACK, [0.6, 0.48], [0.76, 0.48], [0.84, 0.72], [0.66, 0.72]), F(LAMP, 0.67, 0.61, 0.79, 0.69), F(LAMP, 0.66, 0.51, 0.75, 0.58), F(METAL, 0, 0.32, 0.45, 0.38),
      R(BLACK, 0, 0.94, 0.89, 1.01), R(TAIL, 0, 0.965, 0.89, 0.99), R(TAIL, [0.68, 0.99], [0.89, 1.06], [0.89, 0.86], [0.8, 0.9]), R(BLACK, 0, 0.3, 0.9, 0.55), R(METAL, 0, 0.33, 0.45, 0.4)] },
  creta: { L: 4.33, W: 1.79, wb: 2.61, fo: 0.87, r: 0.345, z0: 0.22, tuck: 0.38, edge: 0.11, corner: 0.34, rails: [0.05, -1.55, 1.61], clad: 0.42, colours: ['#e9ebeb', '#22252a', '#6b1a1c'],
    top: [[-2.165, 1.02], [-2.05, 1.1], [-1.8, 1.48], [-1.6, 1.55], [-0.4, 1.615], [0.15, 1.59], [1.02, 1.09], [1.9, 1.02], [2.165, 0.97]], belt: [[-2.165, 1.02], [-1.2, 1.03], [1, 0.97], [2.165, 0.9]], nose: [[0.3, 0.05], [0.6, 0], [0.85, 0.01], [1.05, 0.06]], tail: [[0.3, 0.05], [0.6, 0], [1, 0.05]],
    glass: [[0.82, 1.0], [0.14, 1.49], [-1.25, 1.5], [-1.68, 1.36], [-1.72, 1.09]], pillars: [-0.16, -1.08], doors: [0.95, -0.16, -1.08], cuts: [
      F(BLACK, 0, 0.87, 0.88, 0.94), F(LAMP, 0, 0.9, 0.88, 0.925), F(LAMP, 0.79, 0.7, 0.86, 0.9), F(BLACK, [0, 0.54], [0.56, 0.54], [0.64, 0.7], [0.62, 0.86], [0, 0.86]), ...[0.6, 0.68, 0.76].flatMap((z, i) => [0.05, 0.16, 0.27, 0.38, 0.49].map((y) => F(METAL, y, z + (i % 2) * 0.02, y + 0.06, z + 0.022 + (i % 2) * 0.02))), F(BLACK, 0.66, 0.54, 0.86, 0.68), F(LAMP, 0.69, 0.57, 0.83, 0.65), F(BLACK, 0, 0.35, 0.66, 0.48), F(METAL, 0, 0.32, 0.5, 0.375),
      R(TAIL, 0, 0.96, 0.89, 0.985), R(TAIL, 0.77, 0.78, 0.86, 0.97), R(BLACK, 0, 0.3, 0.9, 0.52), R(METAL, 0, 0.33, 0.5, 0.4)] },
  innova: { L: 4.735, W: 1.83, wb: 2.75, fo: 0.96, r: 0.345, z0: 0.21, tuck: 0.3, edge: 0.13, corner: 0.4, clad: 0.25, colours: ['#b4b7b8', '#e9ebea', '#5b4a3c'],
    top: [[-2.37, 1.05], [-2.28, 1.15], [-2.06, 1.6], [-1.8, 1.73], [-0.6, 1.785], [0.3, 1.74], [1.28, 1.13], [2.05, 1.02], [2.37, 0.92]], belt: [[-2.37, 1.07], [-1.2, 1.08], [1.2, 1.0], [2.37, 0.88]], nose: [[0.25, 0.07], [0.5, 0], [0.8, 0.03], [1.05, 0.12]], tail: [[0.3, 0.05], [0.6, 0], [1.05, 0.04]],
    glass: [[1.12, 1.035], [0.26, 1.63], [-1.6, 1.65], [-2.02, 1.5], [-2.02, 1.14]], pillars: [0.12, -0.8, -1.55], doors: [1.18, 0.12, -0.8], sill: true, cuts: [
      F(BLACK, [0, 0.42], [0.36, 0.42], [0.5, 0.56], [0.44, 0.86], [0, 0.88]), ...[0.66, 0.74, 0.82].map((z) => F(METAL, 0, z, 0.42, z + 0.022)), F(BLACK, [0.48, 0.78], [0.46, 0.87], [0.86, 0.97], [0.89, 0.82]), F(LAMP, [0.53, 0.805], [0.52, 0.855], [0.85, 0.94], [0.87, 0.845]), F(BLACK, [0.62, 0.36], [0.8, 0.36], [0.82, 0.6], [0.7, 0.54]), F(LAMP, 0.69, 0.41, 0.77, 0.48),
      R(TAIL, [0.5, 0.98], [0.5, 1.05], [0.9, 1.12], [0.9, 0.92]), R(TAIL, [0.8, 1.1], [0.9, 1.1], [0.86, 1.4], [0.79, 1.4]), R(METAL, 0, 0.98, 0.5, 1.03), R(BLACK, 0, 0.26, 0.5, 0.36)] },
};
function thar(put, s, xf, xr) {                                          // square wings, bumpers, round lamps, side steps and the wheel on the back door
  for (const x of [xf, xr]) { const h = 0.97, o = new THREE.Shape(); [[-0.6, 0.5], [-0.5, h - 0.08], [-0.42, h], [0.42, h], [0.5, h - 0.08], [0.6, 0.5], [0.46, 0.5]].forEach(([a, b], i) => o[i ? 'lineTo' : 'moveTo'](a, b)); const c = Math.asin((0.5 - s.r) / 0.47); o.absarc(0, s.r, 0.47, c, Math.PI - c, false); o.closePath();
    mirrored(BLACK, new THREE.ExtrudeGeometry(o, { depth: 0.16, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 10 }).translate(x, 0, 0.72)).forEach((g) => put(...g)); }
  const box = (m, x, y, z, a, b, c) => put(m, new THREE.BoxGeometry(a, c, b).translate(x, z, -y));
  box(BLACK, 1.9, 0, 0.58, 0.2, 1.7, 0.2); box(METAL, 1.96, 0, 0.47, 0.1, 0.7, 0.06); box(BLACK, -1.9, 0, 0.56, 0.16, 1.7, 0.18); for (const y of [-1, 1]) { box(BLACK, -0.04, y * 0.82, 0.42, 1.25, 0.14, 0.05); box(TAIL, -1.9, y * 0.66, 0.98, 0.05, 0.12, 0.22); box(LAMP, 1.72, y * 0.83, 0.9, 0.04, 0.12, 0.05);
    put(BLACK, new THREE.CylinderGeometry(0.115, 0.115, 0.05, 24).rotateZ(Math.PI / 2).translate(1.885, 0.88, y * 0.53)); put(LAMP, new THREE.SphereGeometry(0.095, 18, 10).scale(0.35, 1, 1).translate(1.905, 0.88, y * 0.53)); put(LAMP, new THREE.SphereGeometry(0.05, 12, 8).scale(0.4, 1, 1).translate(2.0, 0.58, y * 0.62)); box(PAINT, 0.35, y * 0.755, 1.0, 0.1, 0.03, 0.04); box(PAINT, 0.35, y * 0.755, 0.7, 0.1, 0.03, 0.04); }
  put(BLACK, new THREE.LatheGeometry([[0.001, -0.08], [0.24, -0.08], [0.36, -0.1], [0.38, -0.06], [0.38, 0.06], [0.36, 0.1], [0.25, 0.1], [0.23, 0.06], [0.001, 0.06]].map(([a, b]) => new THREE.Vector2(a, b)), 26).rotateZ(Math.PI / 2).translate(-1.99, 1.03, 0)); put(METAL, new THREE.CylinderGeometry(0.2, 0.2, 0.02, 20).rotateZ(Math.PI / 2).translate(-2.055, 1.03, 0));
}
function build(name) {
  const s = TYPES[name], w = s.W / 2, E = s.L / 2, xf = E - s.fo, xr = xf - s.wb, H = Math.max(...s.top.map((p) => p[1])); s.plan ??= [[-E, w - 0.04], [-E + 0.7, w], [E - 0.9, w], [E, w - 0.05]];
  const bins = new Map(), put = (m, g) => { const c = Array.isArray(m) ? m : m === PAINT ? null : undefined, k = c === undefined ? m : M.carPaint; g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); (bins.get(k) ?? bins.set(k, []).get(k)).push([g, c]); };
  let f = shell(s); const go = (c) => { f = cut(f, c); }, top = (x) => soft(s.top, x, 0.07);
  if (s.roof) go(['any', BLACK, [[-E, s.roof], [1, s.roof], [1, 3], [-E, 3]]]); if (name === 'thar') for (const r of [rect(-E - 0.1, 1.2, -0.62, 3), rect(-0.62, 1.715, 0.4, 3)]) go(['any', BLACK, r]);
  if (s.clad) go(S(BLACK, -E, 0, E, s.clad)); const ring = s.arch ?? 0.045; if (s.rails) for (const x of [xf, xr]) go(['side', BLACK, round(x, s.r, s.r + ring + 0.05)]);
  for (const x of s.doors) go(S(BLACK, x - 0.004, s.z0 + 0.17, x + 0.004, line(s.belt, x)));
  const g = s.glass; if (s.sill) go(S(METAL, [g[0][0] + 0.04, g[0][1] - 0.022], [g[0][0], g[0][1]], g[g.length - 1], [g[g.length - 1][0] - 0.02, g[g.length - 1][1] - 0.022]));
  go(S(GLASS, ...g)); for (const x of s.pillars) go(S(BLACK, x - 0.035, line(s.belt, x) + 0.02, x + 0.035, H - 0.12));
  const cowl = s.top.findLastIndex((p, i) => i && p[1] < s.top[i - 1][1] - 0.3), roofX = s.top[cowl - 1], hood = s.top[cowl], back = s.top.findIndex((p, i) => s.top[i + 1] && s.top[i + 1][1] - p[1] > 0.2);
  go(['front', GLASS, [[0, hood[1] + 0.035], [w - 0.13, hood[1] + 0.05], [w - 0.09 - s.tuck * (roofX[1] - hood[1]) - 0.045, roofX[1] - 0.055], [0, roofX[1] - 0.035]], [roofX[0] - 0.1, hood[0] + 0.1]]);
  if (back >= 0 && name !== 'thar') { const a = s.top[back], b = s.top[back + 1]; go(['rear', GLASS, [[0, a[1] + 0.05], [w - 0.2, a[1] + 0.07], [w - 0.14 - s.tuck * (b[1] - a[1]) - 0.05, b[1] - 0.05], [0, b[1] - 0.02]]]); } else go(['rear', GLASS, rect(0, 1.42, 0.55, 1.68)]);
  s.cuts.forEach(go); if (name !== 'thar') { const z = name === 'baleno' || name === 'swift' ? 0.41 : 0.44; go(F(PLATE, 0, z, 0.25, z + 0.1)); go(R(PLATE, 0, 0.62, 0.25, 0.72)); }
  for (const x of [xf, xr]) go(['side', null, round(x, s.r, s.r + ring)]);
  const sort = new Map(); for (const p of f) (sort.get(p.m) ?? sort.set(p.m, []).get(p.m)).push(p);
  for (const [m, list] of sort) { const pos = [], nor = []; for (const { v } of list) for (let i = 1; i < v.length - 1; i++) for (const side of [1, -1]) for (const q of side > 0 ? [v[0], v[i], v[i + 1]] : [v[0], v[i + 1], v[i]]) { pos.push(q[0], q[2], -q[1] * side); nor.push(q[3], q[5], -q[4] * side); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); put(m, o); }
  // underneath, wheel housings, wheels, mirrors, handles, rails
  put(BLACK, new THREE.BoxGeometry(s.L - 0.5, 0.06, s.W - 0.4).translate(0, s.z0 + 0.06, 0)); const track = (s.over ?? s.W) / 2 - 0.125;
  for (const x of [xf, xr]) { mirrored(BLACK, new THREE.CylinderGeometry(s.r + ring + 0.004, s.r + ring + 0.004, 0.3, 22, 1, true, 0, Math.PI).rotateY(Math.PI / 2).rotateZ(0).rotateX(Math.PI / 2).rotateY(0).translate(x, s.r, w - 0.17)).forEach((q) => put(...q)); put(BLACK, new THREE.BoxGeometry((s.r + ring) * 1.7, s.r + ring - 0.05, s.W - 0.62).translate(x, s.r + 0.12, 0)); for (const y of [-1, 1]) wheel((m, q) => put(m, y > 0 ? q : q.scale(1, 1, -1)), x, track, s.r, 0.21, false); }
  const mx = g[0][0] - 0.12, mz = g[0][1] + 0.06; mirrored(name === 'thar' ? BLACK : PAINT, new THREE.SphereGeometry(0.1, 14, 10).scale(0.65, 0.72, 1.05).translate(mx, mz, w + 0.075)).forEach((q) => put(...q)); mirrored(BLACK, new THREE.BoxGeometry(0.06, 0.03, 0.12).translate(mx, mz - 0.05, w)).forEach((q) => put(...q));
  s.doors.slice(1).forEach((x) => mirrored(PAINT, new THREE.BoxGeometry(0.17, 0.026, 0.02).translate(x + 0.17, line(s.belt, x) - 0.1, w - 0.001)).forEach((q) => put(...q)));
  if (s.rails) { const [a, b, z] = s.rails, y = w - 0.05 - s.tuck * (H - line(s.belt, 0)) - 0.05; mirrored(BLACK, new THREE.BoxGeometry(a - b, 0.022, 0.03).translate((a + b) / 2, z - 0.022, y)).forEach((q) => put(...q)); for (const x of [a - 0.06, (a + b) / 2, b + 0.06]) mirrored(BLACK, new THREE.BoxGeometry(0.1, 0.07, 0.03).translate(x, z - 0.055, y)).forEach((q) => put(...q)); }
  if (name !== 'thar') put(BLACK, new THREE.ConeGeometry(0.045, 0.09, 8).scale(1.5, 1, 0.4).translate(-E + 0.75, top(-E + 0.75) + 0.03, 0)); s.extra?.(put, s, xf, xr);
  return bins;
}
const made = {};
export const CARS = Object.keys(TYPES), size = (name) => [Math.max(TYPES[name].L, name === 'thar' ? 4.05 : 0), TYPES[name].over ?? TYPES[name].W];
export function car(b, name, x, y, turn = 0, z = 0, colour = 0) {         // turn 0: the front points along +x; a quarter turn points it away from the road
  const c = new THREE.Color(TYPES[name].colours[colour % TYPES[name].colours.length]);
  for (const [m, list] of (made[name] ??= build(name))) for (const [g, tint] of list) { const q = g.clone(); if (tint !== undefined) { const [r, e, l] = tint ?? [c.r, c.g, c.b], n = q.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([r, e, l], i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); } b.add(m, q.rotateY(turn).translate(x, z, -y), true); }
}
