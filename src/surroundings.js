// The neighbourhood. Roads, names and some buildings are from OpenStreetMap (tools/osm.mjs); the other building outlines are Google's and the trees stand where a satellite height map shows them (tools/locality.mjs).
// Heights of buildings are estimates, and so is which tree is a coconut palm.
import * as THREE from 'three';
import map from './surroundings.json';
import real from './locality.json';
import { M, lit } from './materials.js';
import { phone } from './device.js';
import { Bin } from './model.js';
import { car } from './cars.js';

export const places = map.places;
const rnd = (i, j = 0) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
const inR = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [d, e] = r[j]; if (b > y !== e > y && x < ((d - a) * (y - b)) / (e - b) + a) c = !c; } return c; };
const toLine = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); };

// one picture of four floors by four bays; the second marks which windows are lit in the evening
const pic = (night) => { const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), q = S / 4; g.fillStyle = night ? '#000' : '#fff'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * q, y = j * q, wide = (i + j) % 3 === 0, w = wide ? 74 : 50, x0 = x + (q - w) / 2, y0 = y + 34, h = 62; if (night) { if (rnd(i + 3, j + 5) > 0.45) { g.fillStyle = `rgb(255,${180 + rnd(i, j) * 40 | 0},110)`; g.fillRect(x0, y0, w, h); } continue; }
    g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(x, y + q - 5, q, 4); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x0 - 7, y0 - 4, w + 14, 9); g.fillStyle = '#efe9dc'; g.fillRect(x0 - 8, y0 - 12, w + 16, 8); g.fillStyle = '#5b4636'; g.fillRect(x0 - 3, y0 - 3, w + 6, h + 6); const l = g.createLinearGradient(0, y0, 0, y0 + h); l.addColorStop(0, '#3d4d57'); l.addColorStop(1, '#6d828c'); g.fillStyle = l; g.fillRect(x0, y0, w, h); g.fillStyle = '#5b4636'; for (let k = 1; k < (wide ? 3 : 2); k++) g.fillRect(x0 + (w * k) / (wide ? 3 : 2) - 2, y0, 4, h); g.fillStyle = '#e4ddcf'; g.fillRect(x0 - 6, y0 + h + 3, w + 12, 5); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export const facade = lit(new THREE.MeshStandardMaterial({ map: pic(false), emissiveMap: pic(true), emissive: '#ffffff', emissiveIntensity: 0, roughness: 0.9, vertexColors: true, side: THREE.DoubleSide }));
const flatRoof = lit(new THREE.MeshStandardMaterial({ color: '#b9b2a4', roughness: 0.95, side: THREE.DoubleSide })), asphalt = lit(new THREE.MeshStandardMaterial({ color: '#5a5f63', roughness: 0.95, side: THREE.DoubleSide })), lane = lit(new THREE.MeshStandardMaterial({ color: '#777a78', roughness: 0.95, side: THREE.DoubleSide })), paint = lit(new THREE.MeshStandardMaterial({ color: '#e8e8e2', roughness: 0.8, side: THREE.DoubleSide }));
const TINT = ['#f3ead8', '#efe3c8', '#e9d9c4', '#f1efe8', '#dfe3dc', '#ead0b8', '#f0dfae', '#d9dfe3'];

function building(b, q, i) {
  const { p, h, kind } = q, col = new THREE.Color(kind === 'temple' ? '#c98f63' : TINT[Math.floor(rnd(i, 7) * TINT.length)]), pos = [], uv = [], cs = []; let run = 0, best = [0, 0, 0];
  let turn = 0; p.forEach(([x, y], k) => { const [c, d] = p[(k + 1) % p.length]; turn += x * d - y * c; });
  const ring = turn > 0 ? p : [...p].reverse(), wallTop = kind === 'house' || kind === 'temple' ? h : h + 0.8, v = (z) => (kind === 'temple' ? 0.02 : z / 12.8);
  ring.forEach((a, k) => { const c = ring[(k + 1) % ring.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L > best[0]) best = [L, c[0] - a[0], c[1] - a[1]]; const n = Math.max(1, Math.round(L / 3)) / 4, u0 = Math.round(run) / 4, u1 = u0 + (L < 1.6 ? 0.02 : n); run += n * 4;
    for (const [w, z, u] of [[a, -0.1, u0], [c, -0.1, u1], [c, wallTop, u1], [a, -0.1, u0], [c, wallTop, u1], [a, wallTop, u0]]) { pos.push(w[0], z, -w[1]); uv.push(u, Math.min(v(z), z > h ? h / 12.8 : 9)); cs.push(col.r, col.g, col.b); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3)); g.computeVertexNormals(); b.add(facade, g, true);
  // roof: tiled hip where the outline is close to a rectangle, otherwise a flat terrace with a stair room and water tank
  const ux = best[1] / best[0], uy = best[2] / best[0], S = ring.map(([x, y]) => [x * ux + y * uy, -x * uy + y * ux]), s0 = Math.min(...S.map((e) => e[0])), s1 = Math.max(...S.map((e) => e[0])), t0 = Math.min(...S.map((e) => e[1])), t1 = Math.max(...S.map((e) => e[1])), at = (s, t, z) => [s * ux - t * uy, z, -(s * uy + t * ux)];
  const full = Math.abs(turn / 2) / ((s1 - s0) * (t1 - t0));
  const hip = (e, z, pitch) => { const a0 = s0 - e, a1 = s1 + e, c0 = t0 - e, c1 = t1 + e, wide = a1 - a0 >= c1 - c0, half = Math.min(a1 - a0, c1 - c0) / 2, H = z + half * pitch, m = (c0 + c1) / 2, n = (a0 + a1) / 2, r0 = wide ? [a0 + half, m] : [n, c0 + half], r1 = wide ? [a1 - half, m] : [n, c1 - half], A = at(a0, c0, z), B = at(a1, c0, z), C = at(a1, c1, z), D = at(a0, c1, z), R0 = at(...r0, H), R1 = at(...r1, H);
    b.tri(M.shade, wide ? [...A, ...B, ...R1, ...A, ...R1, ...R0, ...B, ...C, ...R1, ...C, ...D, ...R0, ...C, ...R0, ...R1, ...D, ...A, ...R0] : [...A, ...B, ...R0, ...B, ...C, ...R1, ...B, ...R1, ...R0, ...C, ...D, ...R1, ...D, ...A, ...R0, ...D, ...R0, ...R1]); b.tri(M.dark, [...A, ...C, ...B, ...A, ...D, ...C]); return H; };
  if ((kind === 'house' || kind === 'temple') && !q.flat && full > 0.72) { hip(0.6, h - 0.15, kind === 'temple' ? 0.75 : 0.5); return; }
  b.poly(flatRoof, [[ring]], h - 0.1, 0.12); const cs0 = [(s0 + s1) / 2, (t0 + t1) / 2], [cx, , cz] = at(...cs0, 0);
  if (Math.abs(turn / 2) > 110 && inR(cx, -cz, ring)) { b.box(M.wall, cx - 1.6, -cz - 1.4, cx + 1.6, -cz + 1.4, h, h + 2.4); b.cyl(M.rubber, cx + 0.4, -cz, h + 2.4, h + 3.7, 0.65, 0.6, 14); }
}

function ribbon(b, m, p, off0, off1, dz) {                         // strip between two offsets from a road's centre line
  const n = p.map((q, i) => { const a = p[Math.max(0, i - 1)], c = p[Math.min(p.length - 1, i + 1)], d = (s, e) => { const l = Math.hypot(e[0] - s[0], e[1] - s[1]) || 1; return [-(e[1] - s[1]) / l, (e[0] - s[0]) / l]; }, u = d(i ? a : q, i ? q : c), w = d(i < p.length - 1 ? q : a, i < p.length - 1 ? c : q), x = u[0] + w[0], y = u[1] + w[1], k = Math.min(2 / (x * x + y * y || 1), 1.2); return [x * k, y * k]; }), v = [];
  for (let i = 1; i < p.length; i++) { const P = (k, o) => [p[k][0] + n[k][0] * o, (p[k][2] ?? 0) + dz, -(p[k][1] + n[k][1] * o)], a = P(i - 1, off0), c = P(i - 1, off1), d = P(i, off1), e = P(i, off0); v.push(...a, ...e, ...d, ...a, ...d, ...c); }
  b.tri(m, v); return n;
}
function road(b, r, i) {
  const p = r.p, big = r.kind === 'trunk' || r.kind === 'primary' || r.kind === 'secondary', z = { trunk: -0.012, primary: -0.018, secondary: -0.022, tertiary: -0.028, trunk_link: -0.032 }[r.kind] ?? -0.045 - (i % 4) * 0.004, w = r.w / 2; ribbon(b, big || r.kind === 'tertiary' ? asphalt : r.kind === 'track' || r.kind === 'footway' ? M.earth : lane, p, -w, w, z);
  if (big || r.kind === 'tertiary') { for (const s of [-1, 1]) ribbon(b, paint, p, s * (w - 0.2), s * (w - 0.46), z + 0.012); const lanes = Math.max(2, Math.round(r.w / 3.6)); let d = 0;
    for (let k = 1; k < p.length; k++) { const [a, c] = [p[k - 1], p[k]], L = Math.hypot(c[0] - a[0], c[1] - a[1]), ux = (c[0] - a[0]) / L, uy = (c[1] - a[1]) / L; if (Math.hypot(a[0], a[1]) > 420 && Math.hypot(c[0], c[1]) > 420) continue; for (let t = 6 - (d % 9); t + 3 < L; t += 9) { if (t < 0) continue; const f = (x) => a[2] + (c[2] - a[2]) * (x / L); for (let q = 1; q < lanes; q++) { const o = -w + (r.w * q) / lanes; ribbon(b, paint, [[a[0] + ux * t - uy * o, a[1] + uy * t + ux * o, f(t)], [a[0] + ux * (t + 3) - uy * o, a[1] + uy * (t + 3) + ux * o, f(t + 3)]], -0.07, 0.07, z + 0.012); } } d += L; } }
  if (!p.some((q) => q[2] > 0.25)) return;                         // flyover: side walls on the ramps, a deck on pillars in the middle
  for (let k = 1; k < p.length; k++) { const a = p[k - 1], c = p[k]; if (Math.max(a[2], c[2]) < 0.1) continue; const L = Math.hypot(c[0] - a[0], c[1] - a[1]), nx = -(c[1] - a[1]) / L, ny = (c[0] - a[0]) / L;
    for (const s of [-1, 1]) { const o = s * w, lo = r.bridge ? [a[2] - 1.1, c[2] - 1.1] : [-0.1, -0.1], A = [a[0] + nx * o, a[1] + ny * o], C = [c[0] + nx * o, c[1] + ny * o]; b.tri(M.col, [A[0], lo[0], -A[1], C[0], lo[1], -C[1], C[0], c[2] + 0.85, -C[1], A[0], lo[0], -A[1], C[0], c[2] + 0.85, -C[1], A[0], a[2] + 0.85, -A[1]]); }
    if (r.bridge) for (let t = 6; t < L; t += 22) b.cyl(M.col, a[0] + ((c[0] - a[0]) * t) / L, a[1] + ((c[1] - a[1]) * t) / L, -0.1, a[2] - 0.6, 0.8, 0.8, 12); }
}

// ---- trees ----
const leafy = lit(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, vertexColors: true, side: THREE.DoubleSide }));
const coloured = (g, f) => { const n = g.index ? g.toNonIndexed() : g, p = n.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const [r, q, b] = f(p.getX(i), p.getY(i), p.getZ(i)); c.set([r, q, b], i * 3); } n.setAttribute('color', new THREE.BufferAttribute(c, 3)); n.deleteAttribute('uv'); return n; };
const BARK = [0.24, 0.17, 0.11];
function broadleaf(b, s, far, fine = 3) {                                        // 1 unit tall
  b.add(leafy, coloured(new THREE.CylinderGeometry(0.02, 0.035, 0.5, far ? 3 : 6, 1, true).translate(0, 0.25, 0), () => BARK), true);
  for (let i = 0; i < (far ? 3 : 4); i++) { const a = i * 1.7 + s, r = i ? 0.17 : 0, R = (i ? 0.2 : 0.27) * (far ? 1.12 : 1), g = new THREE.IcosahedronGeometry(R, far ? 0 : fine), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), n = far ? 1 : 1 + 0.13 * Math.sin(x * 31 + s) * Math.sin(y * 27 + 2) + 0.09 * Math.sin(z * 43 + s * 3) + 0.05 * Math.sin(x * 97 + y * 71) * Math.sin(z * 89 + y * 53); p.setXYZ(k, x * n, y * n * 0.8, z * n); }
    g.computeVertexNormals(); const o = g.attributes.normal; for (let k = 0; k < p.count; k++) { const v = new THREE.Vector3(p.getX(k), p.getY(k), p.getZ(k)).normalize().addScaledVector(new THREE.Vector3(o.getX(k), o.getY(k), o.getZ(k)), far ? 0.3 : 0.25).normalize(); o.setXYZ(k, v.x, v.y, v.z); }
    g.translate(Math.cos(a) * r, 0.62 + (i % 3) * 0.11, Math.sin(a) * r); b.add(leafy, coloured(g, (x, y, z) => { const t = 0.55 + 0.5 * (y - 0.4) + 0.14 * Math.sin(x * 60 + z * 47) + (far ? 0 : 0.22 * (rnd(x * 91 + z, y * 57) - 0.5)); return [0.115 * t, 0.215 * t, 0.05 * t]; }), true); }
}
function palm(b, s, far) {                                             // 1 unit tall
  const lean = 0.09, X = (t) => lean * t * t; const S = far ? 2 : 4, F = far ? 9 : 13, N = far ? 2 : 6; for (let i = 0; i < S; i++) { const t0 = i / S, t1 = (i + 1) / S, g = new THREE.CylinderGeometry(0.013 - t1 * 0.004, 0.013 - t0 * 0.004, 1 / S, far ? 3 : 6, 1, true); g.applyMatrix4(new THREE.Matrix4().makeShear(0, 0, (X(t1) - X(t0)) * S, 0, 0, 0)).translate((X(t0) + X(t1)) / 2, (t0 + t1) / 2, 0); b.add(leafy, coloured(g, () => [0.3, 0.25, 0.19]), true); }
  const v = []; for (let j = 0; j < F; j++) { const a = j * 2.4 + s, l = 0.27 + (j % 3) * 0.03, rise = 0.1 - (j % 4) * 0.055, c = Math.cos(a), q = Math.sin(a), P = (t, k, d) => [lean + c * l * t - q * k, 1 + rise * t * 1.7 - (rise + 0.16) * t * t - d, q * l * t + c * k]; for (let i = 0; i < N; i++) { const t0 = i / N, t1 = (i + 1) / N, w0 = (far ? 0.075 : 0.055) * Math.sin(Math.PI * (0.12 + t0 * 0.86)), w1 = (far ? 0.075 : 0.055) * Math.sin(Math.PI * (0.12 + t1 * 0.86)); for (const e of [-1, 1]) v.push(...P(t0, 0, 0), ...P(t1, 0, 0), ...P(t1, e * w1, 0.024), ...P(t0, 0, 0), ...P(t1, e * w1, 0.024), ...P(t0, e * w0, 0.024)); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((v.length / 3) * 2), 2)); b.add(leafy, coloured(g, (x, y, z) => { const t = 0.75 + 0.35 * Math.sin(x * 40 + z * 33); return [0.13 * t, 0.24 * t, 0.055 * t]; }), true);
}
function trees(plot) {                                            // lists: 0-3 near, 4-5 far, 6-7 next to the plot (hidden in the straight-on views), 8 broad trees from 65 m
  const lists = Array.from({ length: 9 }, () => []), m = new THREE.Matrix4(), e = new THREE.Euler(), o = new THREE.Vector3(), quat = new THREE.Quaternion(), sc = new THREE.Vector3(), T = real.trees;
  for (let i = 0; i < T.length; i += 4) {
    const [x, y, h, r] = [T[i], T[i + 1], T[i + 2], T[i + 3]], d = Math.hypot(x - 10, y - 10), few = phone && d > 170; if (few && rnd(i, 53) > (d > 330 ? 0.3 : 0.5)) continue; const coco = h > 7 && rnd(x, y) < 0.45, wide = (coco ? Math.min(h * 1.1, r * 3.5) : r / 0.335) * (few && !coco ? 1.3 : 1), H = coco ? h * 0.92 : h;      // phones: fewer distant trees, with wider crowns
    e.set(0, rnd(i, 11) * 6.28, 0); const next = (Math.abs(x - 10) < 62 && Math.abs(y - 12) < 30) || (Math.abs(y - 12) < 62 && Math.abs(x - 10) < 26);
    lists[next ? (coco ? 7 : 6) : d > (phone ? 65 : 130) ? (coco ? 5 : 4) : !coco && d > 65 ? 8 : (coco ? 2 : 0) + (rnd(i, 77) > 0.5 ? 1 : 0)].push([m.compose(o.set(x, -0.1, -y), quat.setFromEuler(e), sc.set(wide, H, wide)).clone(), 0.75 + rnd(i, 8) * 0.5]);
  }
  const g = new THREE.Group(), col = new THREE.Color(); lists.forEach((l, k) => { const b = new Bin(); (k < 2 || k === 4 || k === 6 || k === 8 ? broadleaf : palm)(b, k * 2.3, k === 4 || k === 5, k === 8 || phone ? 1 : undefined); const SECTORS = k === 4 || k === 5 ? 12 : 1, parts = Array.from({ length: SECTORS }, () => []); l.forEach((it, i) => { const p = it[0].elements; parts[SECTORS === 1 ? 0 : Math.floor(((Math.atan2(p[14] + 10, p[12] - 10) / Math.PI + 1) / 2) * SECTORS) % SECTORS].push([...it, i]); });   // far trees in slices, so those behind the camera are skipped
    for (const c of b.group('').children) for (const part of parts) { if (!part.length) continue; const t = new THREE.InstancedMesh(c.geometry, c.material, part.length); part.forEach(([w, q, n], i) => { t.setMatrixAt(i, w); t.setColorAt(i, col.setRGB(q * (0.95 + (n % 5) * 0.05), q, q * 0.9)); }); t.castShadow = t.receiveShadow = true; t.userData.trees = true; t.userData.next = k === 6 || k === 7; g.add(t); } }); return g;
}

export function buildSurroundings(plot) {
  const land = new Bin(), tall = new Bin(), disc = Array.from({ length: 72 }, (_, i) => [10 + 1000 * Math.cos((i * Math.PI) / 36), 10 + 1000 * Math.sin((i * Math.PI) / 36)]);
  land.poly(M.land, [[disc, plot]], -0.3, 0.2);
  for (const a of map.areas) land.poly({ water: M.water, pitch: M.fTerra, playground: M.earth }[a.kind] ?? M.grass, [[a.p]], -0.2, a.kind === 'water' ? 0.13 : 0.125);
  map.roads.forEach((r, i) => road(land, r, i)); map.buildings.forEach((q, i) => building(tall, q, i));
  real.homes.forEach(([h, ...c], i) => { const p = Array.from({ length: c.length / 2 }, (_, k) => [c[k * 2], c[k * 2 + 1]]), a = Math.abs(p.reduce((s, [x, y], k) => { const [u, v] = p[(k + 1) % p.length]; return s + x * v - u * y; }, 0) / 2); building(tall, { p, h, kind: a < 320 ? 'house' : 'block', flat: rnd(i, 31) < 0.5 }, i + 200); });      // about half the homes here have flat concrete roofs
  land.box(M.col, -240, -14.35, 215, -14.05, -0.1, 0.32);        // kerb between the service road and the highway
  // each car drives in the middle of the nearest lane, in the direction of its road
  const inLane = (x, y) => { let best = 9e9, at; for (const r of map.roads) if (r.w > 5) r.p.slice(1).forEach((q, i) => { const a = r.p[i], d = toLine(x, y, a, q); if (d >= best) return; best = d; const L = Math.hypot(q[0] - a[0], q[1] - a[1]), ux = (q[0] - a[0]) / L, uy = (q[1] - a[1]) / L, t = (x - a[0]) * ux + (y - a[1]) * uy, o = (y - a[1]) * ux - (x - a[0]) * uy, n = Math.max(2, Math.round(r.w / 3.6)), w = r.w / n, m = (Math.min(n - 1, Math.max(0, Math.floor((o + r.w / 2) / w))) + 0.5) * w - r.w / 2; at = [a[0] + ux * t - uy * m, a[1] + uy * t + ux * m, Math.atan2(uy, ux), a[2] + ((q[2] - a[2]) * t) / L - 0.012]; }); return at; };
  for (const [x, y, name, colour] of [[-62, -21.5, 'innova', 1], [-30, -18.2, 'baleno', 0], [4, -21.8, 'thar', 0], [16, -17.4, 'xuv3xo', 0], [38, -18.4, 'creta', 0], [71, -15.8, 'swift', 0], [104, -19.4, 'nexon', 2], [-46, -31.4, 'kylaq', 1], [18, -33.4, 'innova', 0], [-6, -31.2, 'nexon', 0], [52, -30.6, 'creta', 2], [-12, -8.9, 'kylaq', 0], [58, -8.9, 'thar', 1]]) car(tall, name, ...inLane(x, y), colour);
  const g = new THREE.Group(), up = tall.group('Neighbours'), wood = trees(plot); g.name = 'Surroundings'; up.add(wood); g.add(land.group('Land'), up); g.userData.tall = up; g.userData.next = wood.children.filter((t) => t.userData.next); return g;
}
