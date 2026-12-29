// The way in: road boundary and forecourt, showroom porch, hotel reception porch. x, y are plan metres; heights are from ground level.
// Doors, steps and openings are where the drawing puts them. Porches, ramps, boundary, planting and signs are a design proposal.
import * as THREE from 'three';
import { M, lit } from './materials.js';
import { kit } from './rooms.js';
import { car } from './cars.js';
import * as P from './parts.js';

const PI = Math.PI, C = 9.565, Z = 0.45;                    // C: centre of the main doors; Z: ground floor level
export const DOOR = [8.38, 10.75], HOTEL = [16.15, 18.18];  // openings: along x at the road front, along y at the pool side
export const outSolids = [];                               // [x0, y0, x1, y1] things to walk around
export const ENTRY_LAMPS = [[C, -1.6, 2.9], [16.2, 17.165, 2.9], [5.7, -2.9, 2.6], [13.4, -2.9, 2.6], [21.1, -5.7, 2.1], [C, 1.2, 2.9]];
const rnd = (seed) => { let s = seed * 7919 + 11; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };

export function groundAt(x, y) {                            // height of the walking surface
  const mix = (t, a, b) => a + (b - a) * Math.min(1, Math.max(0, t));
  if (y > -0.05 && x < 14.15 || (x <= 20.85 && y > -0.05 && y < 15.67)) return Z;
  if (y < 0) {
    if (x > 5.16 && x < 14.15 && y > -2.4) return mix((y + 2.4) / 1.2, 0, Z);
    if (x >= 14.15 && x < 19.6 && y > -1.2) return mix((19.6 - x) / 5.45, 0, Z);
    return x > 21.45 && y > -1.2 ? mix((y + 1.2) / 1.2, 0, 0.2) : 0;
  }
  if (x < 17.95 && y > 15.67 && y < 18.6) return mix((17.95 - x) / 0.6, 0.2, Z);
  if (x < 15.4 && y >= 18.6 && y < 21.6) return mix((21.6 - y) / 3, 0.2, Z);
  return x < 26.2 && y < 25 ? 0.2 : 0;
}

function sign(w, h, draw, bg = '#3a2114', px = 260) {       // painted or cut-letter board, softly lit after dark
  const c = document.createElement('canvas'); c.width = w * px; c.height = h * px; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return lit(new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.25, side: THREE.DoubleSide }));
}
const text = (g, s, size, x, y, color = '#e6bd6a', w = 600) => { g.fillStyle = color; g.font = `${w} ${size}px "Segoe UI","Nirmala UI","Noto Sans Malayalam",system-ui,sans-serif`; g.fillText(s, x, y); };

// Clay roof laid tile by tile. at(u, d) gives the point u metres along the eave and d metres down the slope; L(d), R(d) are the edges.
function tiles(k, at, L, R, depth, seed = 1) {
  const r = rnd(seed), W = 0.235, H = 0.31, S = 4, p = [], col = [], o = at(0, 0), a = at(1, 0).sub(o), b = at(0, 1).sub(o), n = a.clone().cross(b).normalize(); if (n.y < 0) n.negate();
  const q = (u, d, h) => at(u, d).addScaledVector(n, h), wave = (t) => 0.045 * Math.abs(Math.sin(t * PI)) ** 0.8 + 0.012;
  for (let d = 0; d < depth - 0.02; d += H) {
    const d1 = Math.min(d + H + 0.03, depth + 0.03), l0 = L(d), l1 = L(Math.min(d1, depth)), r0 = R(d), r1 = R(Math.min(d1, depth));
    for (let i = Math.floor(Math.min(l0, l1) / W); i * W < Math.max(r0, r1); i++) {
      const tone = 0.72 + r() * 0.42, red = 0.96 + r() * 0.08, lift = r() * 0.006;
      for (let j = 0; j < S; j++) {
        const u0 = (i + j / S) * W, u1 = (i + (j + 1) / S) * W, c0 = [Math.min(Math.max(u0, l0), r0), Math.min(Math.max(u1, l0), r0)], c1 = [Math.min(Math.max(u0, l1), r1), Math.min(Math.max(u1, l1), r1)];
        if (c0[1] - c0[0] < 1e-4 && c1[1] - c1[0] < 1e-4) continue;
        const h0 = wave(j / S) + lift, h1 = wave((j + 1) / S) + lift, A = q(c0[0], d, h0), B = q(c0[1], d, h1), D = q(c1[0], d1, h0 + 0.028), E = q(c1[1], d1, h1 + 0.028), F = q(c1[0], d1, h0 + 0.005), G = q(c1[1], d1, h1 + 0.005);
        for (const v of [A, D, E, A, E, B, D, F, G, D, G, E]) { p.push(v.x, v.y, v.z); col.push(tone * red, tone * 0.97, tone * 0.94); }
      }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const nn = g.attributes.normal; for (let i = 0; i < nn.count; i++) if (nn.getX(i) * n.x + nn.getY(i) * n.y + nn.getZ(i) * n.z < 0) nn.setXYZ(i, -nn.getX(i), -nn.getY(i), -nn.getZ(i));
  k.b.add(M.tileRoof, g);
}
const V = (x, y, z) => new THREE.Vector3(x, z, -y);
const beam = (k, m, a, b, w, h) => {                        // timber between two points, h upright
  const p = V(...a), q = V(...b), d = q.clone().sub(p), L = d.length(), g = new THREE.BoxGeometry(L, h, w), x = d.normalize(), side = new THREE.Vector3(0, 1, 0).cross(x).normalize().negate(), up = side.clone().cross(x).normalize(); if (up.y < 0) { up.negate(); side.negate(); }
  g.applyMatrix4(new THREE.Matrix4().makeBasis(x, up, x.clone().cross(up))); const c = p.add(q).multiplyScalar(0.5); k.b.add(m, g.translate(c.x, c.y, c.z));
};
const pipe = (k, m, a, b, r) => { const p = V(...a), q = V(...b), d = q.clone().sub(p), g = new THREE.CylinderGeometry(r, r, d.length(), 14); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); const c = p.add(q).multiplyScalar(0.5); k.b.add(m, g.translate(c.x, c.y, c.z)); };
const ridge = (k, a, b) => { const L = V(...a).distanceTo(V(...b)), n = Math.ceil(L / 0.33); for (let i = 0; i < n; i++) { const at = (t) => a.map((v, j) => v + (b[j] - v) * t); pipe(k, M.pot, at(i / n), at(Math.min(1, (i + 1.08) / n)), 0.085 + (i % 2) * 0.008); } };
const quad = (k, m, a, b, c, d) => k.grid(m, 8, 8, (u, v) => a.map((_, i) => (a[i] * (1 - u) + b[i] * u) * (1 - v) + (d[i] * (1 - u) + c[i] * u) * v));

const column = () => P.part('porchColumn', (k) => {         // laterite pedestal, round shaft, teak bracket; 3.12 m to the beam
  k.box(M.slate, -0.31, -0.31, 0.31, 0.31, 0, 0.12, 0.01); k.box(M.fin, -0.26, -0.26, 0.26, 0.26, 0.12, 0.86, 0.008); k.box(M.granite, -0.3, -0.3, 0.3, 0.3, 0.86, 0.93, 0.012);
  k.lathe(M.wall, 0, 0, 0.93, [[0.001, 0], [0.21, 0], [0.215, 0.05], [0.2, 0.1], [0.165, 0.13], [0.16, 0.2], [0.175, 0.5], [0.168, 1.0], [0.145, 1.55], [0.143, 1.68], [0.17, 1.71], [0.175, 1.75], [0.15, 1.78], [0.15, 1.82], [0.2, 1.86], [0.001, 1.87]], 36);
  k.lathe(M.brass, 0, 0, 2.6, [[0.147, 0], [0.156, 0.01], [0.156, 0.035], [0.147, 0.045]], 36); k.box(M.wood, -0.21, -0.21, 0.21, 0.21, 2.79, 2.88, 0.015); k.box(M.dark, -0.42, -0.1, 0.42, 0.1, 2.88, 3.0, 0.03); k.box(M.dark, -0.1, -0.42, 0.1, 0.42, 2.88, 3.0, 0.03); k.box(M.wood, -0.17, -0.17, 0.17, 0.17, 3.0, 3.12, 0.01);
});
const valance = (k, a, b, z) => {                           // eave board with a row of turned drops
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 0.16); beam(k, M.wood, [a[0], a[1], z], [b[0], b[1], z], 0.035, 0.17);
  k.into(k.fine, () => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; k.lathe(M.dark, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z - 0.19, [[0.001, 0], [0.022, 0.04], [0.013, 0.07], [0.014, 0.11]], 6); } });
};
// Carved gable (mukhappu): sunburst panel between two bargeboards. Faces the road at turn 0; origin at the middle of its base.
const gable = (half, rise) => P.part(`gable${half}${rise}`, (k) => {
  const s = new THREE.Shape([new THREE.Vector2(-half, 0), new THREE.Vector2(half, 0), new THREE.Vector2(0, rise)]); k.b.add(M.dark, new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }).translate(0, 0, -0.03));
  const ang = Math.atan2(rise, half), n = 17; for (let i = 1; i < n; i++) { const a = (i / n) * PI, r = (half * Math.sin(ang)) / Math.sin(PI - ang - Math.min(a, PI - a)) * 0.9; beam(k, M.wood, [Math.cos(a) * rise * 0.24, -0.02, Math.sin(a) * rise * 0.24 + 0.05], [Math.cos(a) * r, -0.02, Math.max(0.06, Math.sin(a) * r)], 0.03, 0.028); }
  for (const [m, r, t] of [[M.brass, rise * 0.24, 0.018], [M.wood, rise * 0.17, 0.02], [M.brass, rise * 0.09, 0.016]]) k.put(m, new THREE.TorusGeometry(r, t, 8, 32, PI), 0, -0.035, 0.05); k.put(M.brass, new THREE.SphereGeometry(rise * 0.055, 16, 12), 0, -0.04, 0.09);
  for (const e of [-1, 1]) { beam(k, M.wood, [e * (half + 0.16), -0.08, -0.12], [0, -0.08, rise + 0.03], 0.05, 0.17); beam(k, M.dark, [e * (half + 0.16), -0.11, -0.07], [0, -0.11, rise + 0.09], 0.03, 0.04); }
  k.box(M.wood, -half, -0.07, half, 0.0, -0.05, 0.05, 0.008); k.lathe(M.brass, 0, -0.02, rise + 0.12, [[0.001, 0], [0.07, 0], [0.05, 0.03], [0.09, 0.09], [0.075, 0.14], [0.025, 0.17], [0.05, 0.22], [0.02, 0.26], [0.001, 0.4]], 20);
});
const lantern = () => P.part('porchLantern', (k) => {       // hung lantern; origin at its base
  k.model('brass_diya_lantern', 0, 0, 0, 0.4, 1.9); k.lathe(M.brass, 0, 0, 0.69, [[0.004, 0], [0.004, 0.3], [0.05, 0.31], [0.05, 0.33]], 8); k.put(M.glow, new THREE.SphereGeometry(0.075, 14, 10), 0, 0, 0.22);
});
const leafDoor = (w, h, glazed) => P.part(`leafDoor${w}${h}${glazed}`, (k) => {   // door leaf hinged at x = 0, opening away from the viewer
  const t = 0.022; for (const [a, c, d, e] of [[0, 0.12, 0, h], [w - 0.12, w, 0, h], [0.12, w - 0.12, 0, 0.3], [0.12, w - 0.12, h - 0.13, h], ...(glazed ? [] : [[0.12, w - 0.12, 0.98, 1.1], [0.12, w - 0.12, 1.68, 1.78]])]) k.box(M.wood, a, -t, c, t, d, e, 0.006);
  if (glazed) k.b.box(M.glass, 0.11, -0.005, w - 0.11, 0.005, 0.29, h - 0.12);
  else for (const [d, e] of [[0.3, 0.98], [1.1, 1.68], [1.78, h - 0.13]]) { k.box(M.dark, 0.12, -0.008, w - 0.12, 0.008, d, e, 0.003); k.box(M.wood, 0.2, -0.019, w - 0.2, 0.019, d + 0.08, e - 0.08, 0.014); for (const s of [-1, 1]) k.into(k.fine, () => { for (let i = 0; i < 8; i++) { const g = new THREE.SphereGeometry(0.03, 8, 6); g.scale(1.5, 0.5, 0.35).translate(0.045, 0, 0).rotateZ((i * PI) / 4); k.put(M.brass, g, w / 2, s * 0.02, (d + e) / 2); } }); }
  for (const s of [-1, 1]) { const y = s * 0.075, x = w - 0.06; k.put(M.brass, new THREE.CylinderGeometry(0.014, 0.014, 0.75, 14), x, y, 1.12); for (const z of [0.82, 1.42]) k.put(M.brass, new THREE.CylinderGeometry(0.01, 0.01, 0.075, 10).rotateX(PI / 2), x, y / 2, z); }
  k.box(M.brass, 0.02, -0.024, w - 0.02, 0.024, 0.02, 0.16, 0.002);
});
const jali = (k, x0, x1, y, z0, z1, s = 0.13) => {          // diagonal teak lattice with brass studs
  const W = x1 - x0, H = z1 - z0; for (let q = -H; q < W; q += s) { const a = Math.max(q, 0), e = Math.min(q + H, W); if (e - a > 0.02) { beam(k, M.wood, [x0 + a, y, z0 + a - q], [x0 + e, y, z0 + e - q], 0.022, 0.02); beam(k, M.wood, [x0 + a, y, z1 - a + q], [x0 + e, y, z1 - e + q], 0.022, 0.02); } }
};
const garland = (k, pts, sag, n) => k.into(k.fine, () => { for (let i = 1; i < pts.length; i++) for (let j = 0; j < n; j++) { const t = j / n, a = pts[i - 1], b = pts[i], z = a[2] + (b[2] - a[2]) * t - sag * 4 * t * (1 - t), g = new THREE.IcosahedronGeometry(0.038, 0); g.rotateY(j * 1.3); k.put(j % 5 === 4 ? M.linen : j % 5 === 2 ? M.turmeric : M.flower, g, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z); } });

// ---- planting --------------------------------------------------------------
function leaves(k, m, n, f) {                               // f(i, r) -> [x, y, z, dirx, diry, dirz, length, width]
  const r = rnd(n), p = []; for (let i = 0; i < n; i++) {
    const [x, y, z, a, b, c, l, w] = f(i, r), d = V(a, b, c).normalize(), s = new THREE.Vector3(r() - 0.5, r() * 0.3, r() - 0.5).cross(d).normalize().multiplyScalar(w), o = V(x, y, z), mid = o.clone().addScaledVector(d, l * 0.5), tip = o.clone().addScaledVector(d, l); tip.y -= l * 0.16;
    const A = mid.clone().add(s), B = mid.clone().sub(s); for (const v of [o, B, A, A, B, tip]) p.push(v.x, v.y, v.z);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2)); g.computeVertexNormals(); k.b.add(m, g);
}
const ixora = (v) => P.part('ixora' + v, (k) => {           // rounded flowering shrub, about 0.9 m
  const ball = (r, q) => { const a = r() * 2 * PI, e = Math.acos(1 - r() * 1.15), s = Math.sin(e); return [Math.cos(a) * s, Math.sin(a) * s, Math.cos(e), q]; }, R = 0.4 + v * 0.03;
  k.put(M.green, new THREE.IcosahedronGeometry(R * 0.86, 2).scale(1, 0.9, 1), 0, 0, 0.4);
  leaves(k, M.leaf, 620 + v, (i, r) => { const [x, y, z] = ball(r), q = R * (0.8 + r() * 0.18); return [x * q, y * q, 0.4 + z * q * 0.95, x + r() - 0.5, y + r() - 0.5, z + r() * 0.7, 0.09 + r() * 0.05, 0.02]; });
  leaves(k, M.petalRed, 330 + v, (i, r) => { const q = rnd((i / 15) | 0 + v * 50 + 3), [x, y, z] = ball(q), R1 = R * 1.0; return [x * R1 + (r() - 0.5) * 0.09, y * R1 + (r() - 0.5) * 0.09, 0.42 + z * R1 * 0.95 + r() * 0.03, x + r() - 0.5, y + r() - 0.5, z + 0.3, 0.04, 0.013]; });
});
const areca = (v) => P.part('areca' + v, (k) => {           // clump of slender palms, about 2.6 m
  const r = rnd(v + 5); for (let s = 0; s < 5; s++) {
    const a = s * 1.26 + v, x = Math.cos(a) * 0.16, y = Math.sin(a) * 0.16, h = 0.55 + r() * 0.75; pipe(k, M.trunk, [x, y, 0], [x * 1.5, y * 1.5, h], 0.032); pipe(k, M.green, [x * 1.5, y * 1.5, h], [x * 1.6, y * 1.6, h + 0.3], 0.028);
    for (let f = 0; f < 6; f++) { const t = a + f * 1.05 + r() * 0.4, L = 0.95 + r() * 0.45, up = 1.0 + r() * 0.35, c = Math.cos(t), e = Math.sin(t), at = (q) => [x * 1.6 + c * L * q, y * 1.6 + e * L * q, h + 0.28 + up * q - 1.05 * q * q];
      for (let j = 0; j < 6; j++) beam(k, M.green, at(j / 6), at((j + 1) / 6), 0.014, 0.014);
      leaves(k, M.leaf, 46, (i) => { const q = 0.18 + (i >> 1) / 28, sd = i % 2 ? 1 : -1, l = 0.36 * Math.sin(PI * (0.2 + q * 0.7)); return [...at(q), c * 0.6 - e * sd, e * 0.6 + c * sd, 0.12, l, 0.013]; }); }
  }
});
const heliconia = (v) => P.part('heli' + v, (k) => { const r = rnd(v + 9); for (let i = 0; i < 16; i++) { const a = i * 2.4 + v; k.b.leaf(i % 4 ? M.leaf : M.banana, Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0, a, 0.35 + r() * 0.35, 0.7 + r() * 0.6, 0.1); } for (let i = 0; i < 4; i++) { const a = i * 1.7 + v; for (let j = 0; j < 5; j++) k.b.leaf(j % 2 ? M.petalRed : M.flower, Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0.72 + j * 0.075, a + (j % 2) * PI, 0.17, 0.09, 0.022); } });
function bed(k, x0, y0, x1, y1, tall) {                     // granite kerb, soil, grass and a repeating planting row
  for (const [a, b, c, d] of [[x0, y0, x1, y0 + 0.1], [x0, y1 - 0.1, x1, y1], [x0, y0, x0 + 0.1, y1], [x1 - 0.1, y0, x1, y1]]) k.box(M.slate, a, b, c, d, 0, 0.2, 0.012);
  k.b.box(M.soil, x0 + 0.1, y0 + 0.1, x1 - 0.1, y1 - 0.1, 0, 0.13); P.lawn(k, x0 + 0.12, y0 + 0.12, x1 - 0.12, y1 - 0.12, 0.13, Math.round((x1 - x0) * (y1 - y0) * 900)); outSolids.push([x0, y0, x1, y1]);
  const L = Math.max(x1 - x0, y1 - y0), al = x1 - x0 > y1 - y0, n = Math.max(1, Math.round(L / 0.85)); for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n) * L, x = al ? x0 + t : (x0 + x1) / 2, y = al ? (y0 + y1) / 2 : y0 + t; k.place(tall && i % 3 === 1 ? areca((i % 2) + 1) : i % 3 === 2 ? heliconia(i % 2) : ixora(i % 3), x, y, 0.12, i * 1.9); }
}

// ---- boundary and forecourt (stays in view with the site) -------------------
function gateway() {
  const k = kit(), { box, b, place } = k;
  const pier = (x, y = -6.4, h = 1.75) => { box(M.slate, x - 0.29, y - 0.29, x + 0.29, y + 0.29, 0, 0.14, 0.01); b.box(M.fin, x - 0.24, y - 0.24, x + 0.24, y + 0.24, 0.14, h); box(M.granite, x - 0.31, y - 0.31, x + 0.31, y + 0.31, h, h + 0.08, 0.015);
    box(M.dark, x - 0.13, y - 0.13, x + 0.13, y + 0.13, h + 0.08, h + 0.12, 0.01); box(M.lampshade, x - 0.1, y - 0.1, x + 0.1, y + 0.1, h + 0.12, h + 0.4, 0.01); for (const s of [-1, 1]) for (const t of [-1, 1]) box(M.dark, x + s * 0.105 - 0.013, y + t * 0.105 - 0.013, x + s * 0.105 + 0.013, y + t * 0.105 + 0.013, h + 0.12, h + 0.42, 0.004); k.lathe(M.dark, x, y, h + 0.4, [[0.19, 0], [0.18, 0.02], [0.08, 0.1], [0.03, 0.14], [0.001, 0.2]], 4); outSolids.push([x - 0.3, y - 0.3, x + 0.3, y + 0.3]); };
  const wall = (x0, x1) => { b.box(M.fin, x0, -6.53, x1, -6.3, 0, 0.62); box(M.granite, x0, -6.57, x1, -6.26, 0.62, 0.69, 0.012); outSolids.push([x0, -6.6, x1, -6.25]); };
  wall(-5.6, -4.6); wall(0.2, 5.1); wall(14.03, 21.1); wall(26.7, 27.5); [-4.6, 0.2, 5.1, 14.03, 21.1, 26.7].forEach((x) => pier(x));
  bed(k, 0.5, -6.2, 4.8, -5.25, true); bed(k, 14.35, -6.2, 19.2, -5.25, true); bed(k, 0.35, -2.05, 4.85, -0.25); bed(k, 26.55, -4.6, 27.35, 0.9, true);
  // stone paths: a granite-edged walk to the steps, cobbled drive to the hotel
  const setts = (x0, y0, x1, y1, z, m1, m2, w = 0.3, d = 0.6) => { for (let j = 0, y = y0; y < y1 - 0.02; j++, y += w) for (let i = 0, x = x0 - (j % 2) * d * 0.5; x < x1; i++, x += d) { const a = Math.max(x, x0), c = Math.min(x + d, x1), e = Math.min(y + w, y1); if (c - a > 0.04) b.box((i * 7 + j * 3) % 5 ? m1 : m2, a + 0.004, y + 0.004, c - 0.004, e - 0.004, 0, z); } };
  setts(5.6, -6.6, 13.5, -2.12, 0.022, M.slate, M.settDark); for (const x of [5.4, 13.5]) b.box(M.granite, x, -6.6, x + 0.2, -2.12, 0, 0.026);
  setts(21.5, -6.6, 26.3, -1.2, 0.022, M.sett, M.settDark, 0.4, 0.4); for (const x of [21.36, 26.3]) b.box(M.granite, x, -6.6, x + 0.14, -1.2, 0, 0.026);
  quad(k, M.slate, [21.36, -1.2, 0.02], [26.4, -1.2, 0.02], [26.36, 0.02, 0.205], [21.36, 0.02, 0.205]);
  for (const [x0, x1] of [[-4.3, -0.1], [5.4, 13.7], [21.36, 26.44]]) { b.box(M.sett, x0, -7.32, x1, -6.6, -0.08, 0.02); for (const x of [x0, x1 - 0.14]) b.box(M.granite, x, -7.32, x + 0.14, -6.6, -0.08, 0.024); }   // crossings to the service road
  // open steel gates at the hotel drive
  for (const [x, s] of [[21.45, 1], [26.36, -1]]) { for (const z of [0.12, 0.8, 1.45]) box(M.rail, x - 0.02, -6.1, x + 0.02, -3.9, z, z + 0.05, 0.004); for (const y of [-6.1, -3.94]) box(M.rail, x - 0.025, y, x + 0.025, y + 0.05, 0.05, 1.55, 0.004); for (let i = 1; i < 18; i++) { pipe(k, M.rail, [x, -6.08 + i * 0.12, 0.15], [x, -6.08 + i * 0.12, 1.56 + 0.1 * Math.sin((i / 18) * PI)], 0.009); if (i % 2) k.put(M.brass, new THREE.TorusGeometry(0.045, 0.008, 6, 16).rotateY(PI / 2), x, -6.02 + i * 0.12, 1.14); } outSolids.push([x - 0.05, -6.1, x + 0.05, -3.9]); }
  // sign posts, readable from the service road
  const post = (x, w, m) => { box(M.granite, x - w / 2 - 0.1, -6.02, x + w / 2 + 0.1, -5.62, 0, 0.16, 0.01); box(M.dark, x - w / 2 - 0.05, -5.9, x + w / 2 + 0.05, -5.74, 0.16, 2.35, 0.015); box(M.wood, x - w / 2 - 0.09, -5.94, x + w / 2 + 0.09, -5.7, 2.35, 2.42, 0.01); b.add(m, new THREE.PlaneGeometry(w, 1.6).translate(x, 1.45, 5.912)); outSolids.push([x - w / 2 - 0.1, -6.02, x + w / 2 + 0.1, -5.62]); };
  post(20.15, 0.95, sign(0.95, 1.6, (g, w, h) => { text(g, 'HOTEL', w * 0.17, w / 2, h * 0.2); text(g, 'Reception', w * 0.15, w / 2, h * 0.33, '#f4ead2', 400); text(g, '→', w * 0.34, w / 2, h * 0.5); g.strokeStyle = '#e6bd6a'; g.lineWidth = 2; g.beginPath(); g.moveTo(w * 0.15, h * 0.64); g.lineTo(w * 0.85, h * 0.64); g.stroke(); text(g, 'SHOWROOM', w * 0.12, w / 2, h * 0.74); text(g, '←', w * 0.26, w / 2, h * 0.87); }));
  b.box(M.dark, -4.28, -6.45, 0, -6.35, 2.32, 2.62); for (const x of [-4.55, 0.15]) box(M.dark, x - 0.05, -6.45, x + 0.05, -6.35, 1.8, 2.62, 0.006); b.box(M.dark, -4.55, -6.44, 0.15, -6.36, 2.56, 2.62);
  b.add(sign(2.6, 0.28, (g, w, h) => text(g, 'P   BASEMENT PARKING', h * 0.62, w / 2, h * 0.53, '#f4ead2')), new THREE.PlaneGeometry(2.6, 0.28).translate(-2.15, 2.47, 6.456));
  for (const x of [5.9, 13.2]) for (const y of [-5.6, -4.1]) { k.lathe(M.dark, x, y, 0, [[0.09, 0], [0.09, 0.02], [0.035, 0.04], [0.035, 0.62], [0.08, 0.64], [0.08, 0.66], [0.001, 0.67]], 16); k.lathe(M.lampshade, x, y, 0.5, [[0.06, 0], [0.06, 0.12]], 16); }
  return k;
}

// ---- porches (belong to the ground floor) ------------------------------------
function porches() {
  const k = kit(), { box, b, place, put } = k;
  // steps as drawn: three risers of 15 cm
  for (const [y, h] of [[-1.2, 0.45], [-1.65, 0.3], [-2.1, 0.15]]) { b.box(M.slate, 5.16, y, 14.15, y > -1.3 ? 0 : y + 0.46, 0, h - 0.03); box(M.slate, 5.14, y - 0.03, 14.17, y > -1.3 ? 0.0 : y + 0.46, h - 0.03, h, 0.008); box(M.granite, 5.14, y - 0.032, 14.17, y + 0.05, h - 0.03, h + 0.002, 0.008); box(M.glow, 5.3, y - 0.012, 14.0, y - 0.004, h - 0.05, h - 0.036, 0.002); }
  box(M.fAthan, C - 1.6, -1.05, C + 1.6, -0.02, 0.44, 0.456, 0.002); for (const [a, c, d, e] of [[C - 1.7, -1.13, C + 1.7, -1.05], [C - 1.7, -1.05, C - 1.6, 0], [C + 1.6, -1.05, C + 1.7, 0]]) box(M.granite, a, c, d, e, 0.44, 0.458, 0.002);
  box(M.cane, C - 0.75, -0.85, C + 0.75, -0.25, 0.456, 0.474, 0.004); box(M.dark, C - 0.7, -0.8, C + 0.7, -0.3, 0.456, 0.4755, 0.002); box(M.cane, C - 0.62, -0.72, C + 0.62, -0.38, 0.456, 0.477, 0.002);
  // ramp 1:12 for wheelchairs and luggage
  { const x0 = 14.15, x1 = 19.6, s = (x) => ((x1 - x) / (x1 - x0)) * Z; quad(k, M.slate, [x0, -1.2, Z], [x1, -1.2, 0.012], [x1, 0, 0.012], [x0, 0, Z]); b.tri(M.slate, [x0, 0, 1.2, x1, 0, 1.2, x0, Z, 1.2]); beam(k, M.granite, [x0, -1.16, Z + 0.04], [x1, -1.16, 0.05], 0.08, 0.1); for (const h of [0.9, 0.55]) pipe(k, M.brush, [x0, -1.16, Z + h], [x1 - 0.2, -1.16, s(x1 - 0.2) + h], 0.021); for (let i = 0; i < 6; i++) { const x = x0 + 0.03 + i * 1.04; pipe(k, M.brush, [x, -1.16, s(x)], [x, -1.16, s(x) + 0.9], 0.018); } outSolids.push([14.1, -1.22, 19.6, -1.1]); }
  // roof: eave at y = -3, against the wall under the first floor windows
  const E0 = 5.25, E1 = 13.88, ez = 3.27, tz = 4.5, ey = -3.0, hip = 1.6, z = (y) => tz + ((ez - tz) * y) / ey, dn = Math.hypot(3, tz - ez), sd = Math.hypot(hip, tz - ez);
  tiles(k, (u, d) => V(u, (ey * d) / dn, tz + ((ez - tz) * d) / dn), (d) => E0 + hip * (1 - d / dn), (d) => E1 - hip * (1 - d / dn), dn, 1);
  for (const [x, s] of [[E0, 1], [E1, -1]]) { tiles(k, (u, d) => V(x + s * hip * (1 - d / sd), -u, tz + ((ez - tz) * d) / sd), () => 0, (d) => (3 * d) / sd, sd, 2 + s); ridge(k, [x, ey, ez + 0.06], [x + s * hip, 0, tz + 0.06]); quad(k, M.wood, [x, ey, ez - 0.05], [x, 0, ez - 0.05], [x + s * hip, 0, tz - 0.05], [x + s * hip, 0, tz - 0.05]); for (const y of [-0.6, -1.2, -1.8, -2.4]) beam(k, M.dark, [x + s * 0.02, y, ez - 0.1], [x + s * hip * (1 + y / 3), y, ez - 0.1 + (tz - ez) * (1 + y / 3)], 0.06, 0.09); valance(k, [x, ey], [x, 0], ez - 0.05); }
  quad(k, M.wood, [E0, ey, ez - 0.05], [E1, ey, ez - 0.05], [E1 - hip, 0, tz - 0.05], [E0 + hip, 0, tz - 0.05]); valance(k, [E0, ey], [C - 1.5, ey], ez - 0.05); valance(k, [C + 1.5, ey], [E1, ey], ez - 0.05);
  for (let x = E0 + 0.45; x < E1 - 0.3; x += 0.52) { const top = Math.min(0, ey + 3 * Math.min(1, Math.min(x - E0, E1 - x) / hip)); beam(k, M.dark, [x, ey + 0.03, ez - 0.1], [x, top, z(top) - 0.1], 0.06, 0.09); } box(M.granite, E0 + hip, -0.06, E1 - hip, 0.02, tz + 0.02, tz + 0.09, 0.01);
  // gable over the middle bay
  { const h = 1.35, r = 0.98, gz = 3.3, gy = -3.12, sl = Math.hypot(h + 0.16, r * (h + 0.16) / h), top = gz + r + 0.04, yb = -0.35; place(gable(h, r), C, gy + 0.02, gz); for (const s of [1, -1]) tiles(k, (u, d) => V(C + (s * d * (h + 0.16)) / sl, gy - 0.08 + u, top - (d * (r * (h + 0.16) / h)) / sl), () => 0, (d) => Math.max(0.3, (yb - gy) * (1 - (0.76 * d) / sl)), sl, 5 + s); ridge(k, [C, gy - 0.08, top + 0.05], [C, yb - 0.25, top + 0.05]); }
  // columns, beams, sign, lamps
  for (const x of [C - 3.85, C - 1.35, C + 1.35, C + 3.85]) { place(column(), x, -2.5); outSolids.push([x - 0.3, -2.8, x + 0.3, -2.2]); }
  box(M.wood, C - 4.1, -2.6, C + 4.1, -2.4, 3.12, 3.36, 0.012); box(M.dark, C - 4.12, -2.62, C + 4.12, -2.38, 3.12, 3.16, 0.006); for (const x of [C - 3.85, C - 1.35, C + 1.35, C + 3.85]) box(M.wood, x - 0.08, -2.5, x + 0.08, 0, 3.14, 3.34, 0.01);
  box(M.dark, C - 0.95, -2.68, C + 0.95, -2.62, 2.77, 3.1, 0.01); b.add(sign(1.8, 0.26, (g, w, h) => { text(g, 'സ്വാഗതം', h * 0.5, w * 0.27, h * 0.53); text(g, 'WELCOME', h * 0.46, w * 0.7, h * 0.53, '#f4ead2'); }), new THREE.PlaneGeometry(1.8, 0.26).translate(C, 2.935, 2.684));
  for (const x of [C - 2.6, C, C + 2.6]) place(lantern(), x, -1.35, 2.72); for (const s of [-1, 1]) for (const [x, w] of [[1.35, 0]]) { for (const h of [0.92, 0.6]) pipe(k, M.brass, [C + s * x, -2.2, h], [C + s * x, -1.2, h + 0.45], 0.02); pipe(k, M.brass, [C + s * x, -1.2, Z], [C + s * x, -1.2, 1.37], 0.018); outSolids.push([C + s * x - 0.03, -2.2, C + s * x + 0.03, -1.15]); }
  // main doors: carved teak frame, glazed leaves standing open, sidelights, lattice fanlight
  { const [a, c] = DOOR, l = 8.765, r = 10.365, h = Z + 2.5, H = Z + 3.6; for (const [x0, x1] of [[a, a + 0.11], [l - 0.09, l], [r, r + 0.09], [c - 0.11, c]]) box(M.wood, x0, 0.0, x1, 0.22, Z, x0 === a || x1 === c ? H : h, 0.01); for (const [p, q] of [[h, h + 0.13], [H - 0.12, H]]) box(M.wood, a, -0.01, c, 0.23, p, q, 0.012); box(M.dark, a - 0.1, -0.05, c + 0.1, 0.02, h + 0.02, h + 0.1, 0.01);
    for (const [x0, x1] of [[a + 0.11, l - 0.09], [r + 0.09, c - 0.11]]) { box(M.wood, x0, 0.07, x1, 0.15, Z, Z + 0.75, 0.006); box(M.dark, x0 + 0.05, 0.055, x1 - 0.05, 0.165, Z + 0.1, Z + 0.66, 0.012); b.box(M.glass, x0, 0.105, x1, 0.115, Z + 0.75, h); }
    b.box(M.glass, a + 0.1, 0.13, c - 0.1, 0.14, h + 0.13, H - 0.12); jali(k, a + 0.11, c - 0.11, 0.09, h + 0.13, H - 0.12); box(M.granite, a, 0, c, 0.24, Z - 0.02, Z + 0.012, 0.004); place(leafDoor(0.8, 2.48, true), l, 0.2, Z + 0.012, 1.45); { const d = leafDoor(0.8, 2.48, true); place(d, r, 0.2, Z + 0.012, PI - 1.45); }
    garland(k, [[l - 0.05, -0.07, h + 0.02], [l + 0.53, -0.07, h + 0.02], [l + 1.07, -0.07, h + 0.02], [r + 0.05, -0.07, h + 0.02]], 0.17, 20); for (const x of [l - 0.05, r + 0.05]) garland(k, [[x, -0.07, h], [x, -0.07, h - 0.75]], 0, 20); }
  for (const s of [-1, 1]) { place(P.lampStand(1.25), C + s * 1.38, -0.42, Z); outSolids.push([C + s * 1.38 - 0.18, -0.6, C + s * 1.38 + 0.18, 0]); place(P.plant(s > 0 ? 1 : 2), C + s * 4.1, -0.45, Z); place(P.plant(0), C + s * 2.1, -0.38, Z); outSolids.push([C + s * 4.1 - 0.2, -0.65, C + s * 4.1 + 0.2, 0], [C + s * 2.1 - 0.2, -0.6, C + s * 2.1 + 0.2, 0]); } place(P.bigUruli(0.8), C + 3.1, -0.62, Z); outSolids.push([C + 2.7, -1, C + 3.5, -0.2]); place(P.sconce(), 6.25, 0.0, 2.25); place(P.sconce(), 12.85, 0.0, 2.25); place(P.bigUruli(0.8), C - 3.1, -0.62, Z); outSolids.push([C - 3.5, -1, C - 2.7, -0.2]);

  // ---- hotel reception, on the pool side ----
  const Y = (HOTEL[0] + HOTEL[1]) / 2, x0 = 14.15, xe = 18.35, half = 1.42, rz = 4.28, e = 3.3, sl = Math.hypot(half, rz - e);
  b.box(M.slate, x0, 15.7, 17.35, 18.6, 0.2, Z - 0.03); box(M.slate, x0, 15.7, 17.38, 18.63, Z - 0.03, Z, 0.008); box(M.granite, 17.3, 15.7, 17.385, 18.63, Z - 0.03, Z + 0.002, 0.008); b.box(M.slate, 17.35, 15.7, 17.7, 18.6, 0.2, 0.325); box(M.granite, 17.62, 15.7, 17.705, 18.6, 0.295, 0.327, 0.008); box(M.glow, 17.384, 15.85, 17.392, 18.45, Z - 0.05, Z - 0.036, 0.002);
  box(M.oxide, 14.5, 16.1, 17.0, 18.23, Z - 0.01, Z + 0.006, 0.002); for (const [a, c, d, f] of [[14.4, 16.0, 17.1, 16.1], [14.4, 18.23, 17.1, 18.33], [17.0, 16.1, 17.1, 18.23]]) box(M.granite, a, c, d, f, Z - 0.01, Z + 0.008, 0.002); box(M.cane, 14.55, Y - 0.65, 15.15, Y + 0.65, Z + 0.006, Z + 0.024, 0.004); box(M.dark, 14.61, Y - 0.59, 15.09, Y + 0.59, Z + 0.006, Z + 0.0255, 0.002);
  quad(k, M.slate, [x0, 18.6, Z], [15.4, 18.6, Z], [15.4, 21.6, 0.212], [x0, 21.6, 0.212]); beam(k, M.granite, [15.36, 18.6, Z + 0.03], [15.36, 21.6, 0.24], 0.08, 0.1); for (const h of [0.9, 0.55]) pipe(k, M.brush, [15.36, 18.6, Z + h], [15.36, 21.5, 0.2 + h], 0.021); for (const y of [18.6, 19.57, 20.53, 21.5]) { const q = 0.2 + ((21.6 - y) / 3) * 0.25; pipe(k, M.brush, [15.36, y, q], [15.36, y, q + 0.9], 0.018); } outSolids.push([15.32, 18.6, 15.4, 21.6]);
  for (const s of [1, -1]) { tiles(k, (u, d) => V(x0 + u, Y + (s * half * d) / sl, rz - ((rz - e) * d) / sl), () => 0, () => xe - x0, sl, 8 + s); quad(k, M.wood, [x0, Y, rz - 0.05], [xe, Y, rz - 0.05], [xe, Y + s * half, e - 0.05], [x0, Y + s * half, e - 0.05]); for (let x = x0 + 0.2; x < xe; x += 0.5) beam(k, M.dark, [x, Y, rz - 0.1], [x, Y + s * half, e - 0.1], 0.06, 0.09); valance(k, [x0, Y + s * half], [xe, Y + s * half], e - 0.05);
    place(column(), 17.95, Y + s * 1.18, 0.2); outSolids.push([17.65, Y + s * 1.18 - 0.3, 18.25, Y + s * 1.18 + 0.3]); box(M.wood, x0, Y + s * 1.18 - 0.08, 18.05, Y + s * 1.18 + 0.08, 3.32, 3.5, 0.01); place(P.plant(s > 0 ? 1 : 2), 14.5, Y + s * 1.25, Z); outSolids.push([x0, Y + s * 1.25 - 0.2, 14.72, Y + s * 1.25 + 0.2]); place(P.lampStand(1.1), 16.85, Y + s * 1.22, Z); outSolids.push([16.68, Y + s * 1.22 - 0.16, 17.02, Y + s * 1.22 + 0.16]); }
  ridge(k, [x0, Y, rz + 0.08], [xe, Y, rz + 0.08]); box(M.wood, 17.85, Y - 1.4, 18.05, Y + 1.4, 3.32, 3.54, 0.012); place(gable(1.3, 0.88), xe - 0.02, Y, 3.36, PI / 2);
  box(M.dark, 18.05, Y - 0.95, 18.12, Y + 0.95, 2.95, 3.29, 0.01); b.add(sign(1.8, 0.28, (g, w, h) => text(g, 'HOTEL RECEPTION', h * 0.56, w / 2, h * 0.53)), new THREE.PlaneGeometry(1.8, 0.28).rotateY(PI / 2).translate(18.126, 3.12, -Y)); place(lantern(), 16, Y, 2.95, 0.4);
  // carved double doors, standing open
  for (const y of [HOTEL[0], HOTEL[1] - 0.1]) box(M.wood, 13.92, y, 14.19, y + 0.1, Z, Z + 2.4, 0.01); box(M.wood, 13.92, HOTEL[0], 14.19, HOTEL[1], Z + 2.3, Z + 2.42, 0.01); box(M.dark, 14.13, HOTEL[0] - 0.12, 14.21, HOTEL[1] + 0.12, Z + 2.42, Z + 2.52, 0.012); box(M.granite, 13.94, HOTEL[0], 14.17, HOTEL[1], Z - 0.02, Z + 0.012, 0.004);
  place(leafDoor(0.9, 2.27, false), 13.94, HOTEL[0] + 0.11, Z + 0.014, PI - 0.12); place(leafDoor(0.9, 2.27, false), 13.94, HOTEL[1] - 0.11, Z + 0.014, PI + 0.12); garland(k, [[14.23, HOTEL[0] - 0.05, Z + 2.45], [14.23, Y - 0.34, Z + 2.45], [14.23, Y + 0.34, Z + 2.45], [14.23, HOTEL[1] + 0.05, Z + 2.45]], 0.16, 22);
  place(P.sconce(), 14.15, HOTEL[0] - 0.24, 2.2, PI / 2); place(P.sconce(), 14.15, HOTEL[1] + 0.24, 2.2, PI / 2);
  car(b, 'kylaq', 24.75, 12.6, -PI / 2, 0.2); outSolids.push([23.8, 10.4, 25.7, 14.8]);
  // brass luggage trolley by the door
  { const x = 16.2, y = 18.1, q = Z + 0.006; box(M.brass, x - 0.5, y - 0.27, x + 0.5, y + 0.27, q + 0.16, q + 0.2, 0.015); box(M.cover, x - 0.46, y - 0.23, x + 0.46, y + 0.23, q + 0.2, q + 0.215, 0.004); for (const s of [-1, 1]) for (const t of [-1, 1]) { put(M.rubber, new THREE.CylinderGeometry(0.075, 0.075, 0.035, 18).rotateX(PI / 2), x + s * 0.42, y + t * 0.2, q + 0.075); pipe(k, M.brass, [x + s * 0.46, y + t * 0.22, q + 0.2], [x + s * 0.46, y + t * 0.22, q + 1.45], 0.015); }
    for (const t of [-1, 1]) for (let i = 0; i < 12; i++) { const f = (j) => [x - Math.cos((j / 12) * PI) * 0.46, y + t * 0.22, q + 1.45 + Math.sin((j / 12) * PI) * 0.32]; pipe(k, M.brass, f(i), f(i + 1), 0.015); } pipe(k, M.brass, [x, y - 0.22, q + 1.77], [x, y + 0.22, q + 1.77], 0.012); box(M.indigo, x - 0.38, y - 0.18, x + 0.02, y + 0.18, q + 0.22, q + 0.78, 0.05); box(M.cover, x + 0.08, y - 0.17, x + 0.4, y + 0.17, q + 0.22, q + 0.62, 0.05); outSolids.push([x - 0.5, y - 0.3, x + 0.5, y + 0.5]); }
  return k;
}
export const ENTRANCES = () => ({ gateway: gateway(), porches: porches() });
