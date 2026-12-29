// Furniture used in many rooms. Each piece is made once around its own origin and copied to every place it stands.
// At turn 0 a piece faces the road (towards smaller y); facing(dx, dy) gives the turn for any other direction.
import * as THREE from 'three';
import { M } from './materials.js';
import { kit, cot } from './rooms.js';

const PI = Math.PI, made = {};
export const facing = (dx, dy) => Math.atan2(dx, -dy);
export const part = (name, f) => (made[name] ??= (() => { const k = kit(); f(k); return k; })());
const tube = (k, m, pts, r, seg = 10, sides = 7) => k.put(m, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, z, -y))), seg, r, sides), 0, 0, 0);
const rod = (k, m, x, y, z, len, r, axis = 'x') => { const g = new THREE.CylinderGeometry(r, r, len, 14); if (axis === 'x') g.rotateZ(PI / 2); if (axis === 'y') g.rotateX(PI / 2); k.put(m, g, x, y, z); };
const disc = (k, m, x, y, z, r, h, r2 = r) => k.put(m, new THREE.CylinderGeometry(r2, r, h, 24), x, y, z + h / 2);

export const chair = () => part('chair', (k) => {                 // teak dining chair, cane seat and back
  const { box, lathe, grid } = k;
  for (const s of [-1, 1]) {
    lathe(M.dark, s * 0.19, -0.18, 0, [[0.001, 0], [0.012, 0], [0.016, 0.1], [0.021, 0.26], [0.014, 0.29], [0.022, 0.32], [0.022, 0.43]], 8);
    tube(k, M.dark, [[s * 0.18, 0.25, 0], [s * 0.18, 0.2, 0.24], [s * 0.18, 0.2, 0.46], [s * 0.185, 0.235, 0.72], [s * 0.19, 0.3, 0.98]], 0.018, 9, 6);
    box(M.dark, s * 0.185 - 0.01, -0.17, s * 0.185 + 0.01, 0.21, 0.17, 0.195); box(M.dark, s * 0.2 - 0.022, -0.2, s * 0.2 + 0.022, 0.22, 0.4, 0.45, 0.012);
  }
  box(M.dark, -0.22, -0.215, 0.22, -0.17, 0.4, 0.45, 0.012); box(M.dark, -0.2, 0.18, 0.2, 0.22, 0.4, 0.45, 0.012); box(M.dark, -0.18, -0.02, 0.18, 0, 0.175, 0.19); box(M.cane, -0.19, -0.18, 0.19, 0.19, 0.44, 0.452, 0.004);
  const at = (z) => 0.2 + 0.1 * Math.pow(Math.max(0, z - 0.46) / 0.52, 1.5), strip = (m, z0, z1, x0, x1, d) => { for (const e of [-d, d]) grid(m, 8, 3, (u, v) => { const z = z0 + (z1 - z0) * v, x = x0 + (x1 - x0) * u; return [x, at(z) + e + 0.02 * (1 - (x / 0.19) ** 2), z]; }); };
  strip(M.dark, 0.88, 0.985, -0.2, 0.2, 0.012); strip(M.dark, 0.54, 0.585, -0.18, 0.18, 0.01); strip(M.cane, 0.585, 0.88, -0.165, 0.165, 0.004);
  grid(M.dark, 8, 1, (u, v) => { const x = -0.2 + 0.4 * u; return [x, at(0.985) - 0.012 + 0.024 * v + 0.02 * (1 - (x / 0.19) ** 2), 0.985]; });
});
const curryBowl = (k, m, x, y, z, r) => { k.lathe(M.brass, x, y, z, [[0.001, 0], [r * 0.6, 0], [r * 0.95, r * 0.5], [r, r * 0.95], [r * 0.93, r * 0.95], [r * 0.85, r * 0.5], [0.001, r * 0.3]], 12); disc(k, m, x, y, z + r * 0.6, r * 0.84, 0.004); };
export const leafMeal = () => part('leafMeal', (k) => k.into(k.fine, () => {        // sadya on a banana leaf, eater at -y
  k.grid(M.banana, 14, 8, (u, v) => { const x = (u - 0.5) * 0.4, w = 0.125 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u * 1.06 - 0.5) * 2, 5)), 0.5), t = v * 2 - 1; return [x, t * w, 0.004 + 0.01 * t * t + 0.0025 * Math.sin(u * 70) * Math.abs(t)]; });
  k.box(M.gold, -0.19, -0.002, 0.17, 0.002, 0.004, 0.009, 0.001);
  k.lathe(M.rice, 0.02, -0.045, 0.006, [[0.065, 0], [0.055, 0.016], [0.032, 0.03], [0.001, 0.036]], 14);
  [[-0.13, 0.055, M.turmeric], [-0.085, 0.06, M.leaf], [-0.04, 0.062, M.petalRed], [0.005, 0.063, M.rice], [0.05, 0.06, M.curry], [0.095, 0.055, M.forest]].forEach(([x, y, m]) => k.lathe(m, x, y, 0.008, [[0.017, 0], [0.013, 0.008], [0.001, 0.012]], 9));
  curryBowl(k, M.curry, 0.15, 0.14, 0, 0.036); curryBowl(k, M.turmeric, 0.07, 0.155, 0, 0.032); k.lathe(M.brass, -0.17, 0.14, 0, [[0.001, 0], [0.026, 0], [0.027, 0.004], [0.032, 0.1], [0.034, 0.102], [0.03, 0.1], [0.024, 0.01], [0.001, 0.008]], 14);
}));
const runner = (k, x, y0, y1, w, z, drop) => {                    // kasavu cloth laid along a table and hanging over both ends
  const L = y1 - y0, S = L + 2 * drop, line = (s) => { const r = 0.02; if (s < drop) return [y0 - r, z - (drop - s)]; if (s > drop + L) return [y1 + r, z - (s - drop - L)]; return [y0 + (s - drop), z + 0.004]; };
  const strip = (m, a, c, o, s0 = 0, s1 = S) => k.grid(m, 6, 46, (u, v) => { const s = s0 + (s1 - s0) * v, [y, zz] = line(s), hang = s < drop || s > drop + L ? 0.012 * Math.sin((a + (c - a) * u) * 34) : 0; return [x + a + (c - a) * u, y + hang + (s < drop ? -o : s > drop + L ? o : 0), zz + o]; });
  strip(M.linen, -w / 2, w / 2, 0); for (const s of [-1, 1]) { const a = s * (w / 2 - 0.035); strip(M.gold, a - 0.016, a + 0.016, 0.0018); } for (const a of [0.02, S - 0.065]) strip(M.gold, -w / 2, w / 2, 0.0022, a, a + 0.045);
};
export const table4 = (meal = true) => part('table4' + meal, (k) => {
  const { box, post, lathe, place } = k; box(M.wood, -0.46, -0.46, 0.46, 0.46, 0.715, 0.752, 0.012); box(M.dark, -0.4, -0.4, 0.4, 0.4, 0.62, 0.715, 0.006);
  for (const a of [-1, 1]) for (const c of [-1, 1]) post(M.dark, a * 0.385, c * 0.385, 0.7, 0.032);
  runner(k, 0, -0.46, 0.46, 0.3, 0.754, 0.17);
  k.into(k.fine, () => { lathe(M.brass, 0, 0, 0.757, [[0.001, 0], [0.04, 0], [0.042, 0.008], [0.02, 0.03], [0.045, 0.07], [0.05, 0.1], [0.03, 0.135], [0.026, 0.16], [0.036, 0.175]], 18); for (let i = 0; i < 5; i++) k.flower([M.flower, M.petalRed, M.linen][i % 3], Math.cos(i * 1.26) * 0.028, Math.sin(i * 1.26) * 0.028, 0.94 + (i % 2) * 0.014, 0.034); });
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { place(chair(), dx * 0.63, dy * 0.63, 0, facing(-dx, -dy)); if (meal) place(leafMeal(), dx * 0.29, dy * 0.29, 0.758, facing(dx, dy)); }
});
export const sadyaTable = () => part('sadya', (k) => {           // long banquet table for fourteen
  const { box, post, place } = k; box(M.wood, -0.42, -2.18, 0.42, 2.18, 0.712, 0.752, 0.012); box(M.dark, -0.35, -2.08, 0.35, 2.08, 0.62, 0.712, 0.006);
  for (const y of [-2.0, 0, 2.0]) for (const s of [-1, 1]) post(M.dark, s * 0.33, y, 0.7, 0.036); box(M.dark, -0.02, -1.95, 0.02, 1.95, 0.15, 0.19, 0.01); runner(k, 0, -2.18, 2.18, 0.24, 0.754, 0.2);
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const y = -1.86 + i * 0.62; place(chair(), s * 0.62, y, 0, facing(-s, 0)); place(leafMeal(), s * 0.27, y, 0.758, facing(s, 0)); }
  for (const y of [-0.95, 0.95]) place(flowerBowl(), 0, y, 0.757); k.model('brass_vase_01', 0, 0, 0.757, 0, 0.45);
});
export const flowerBowl = () => part('flowerBowl', (k) => k.into(k.fine, () => k.uruli(0, 0, 0.27)));
export const bigUruli = (s) => part('uruli' + s, (k) => k.uruli(0, 0, s));
export const lampStand = (h) => part('diya' + h, (k) => k.diya(0, 0, h));
export const pendant = (len, cane) => part(`pendant${len.toFixed(2)}${cane}`, (k) => {      // hangs `len` below its fixing; origin is the shade's rim
  const { lathe, put } = k, r = cane ? 0.24 : 0.19, h = cane ? 0.26 : 0.2;
  lathe(cane ? M.cane : M.brass, 0, 0, 0, [[r, 0], [r * 1.01, 0.012], [r * 0.93, h * 0.35], [r * 0.66, h * 0.72], [r * 0.25, h * 0.96], [0.03, h]], 32); if (!cane) lathe(M.lampshade, 0, 0, 0.004, [[r * 0.97, 0], [r * 0.9, h * 0.35], [r * 0.63, h * 0.7], [r * 0.2, h * 0.92]], 24);
  lathe(M.brass, 0, 0, h - 0.01, [[0.034, 0], [0.03, 0.03], [0.012, 0.05], [0.005, 0.07], [0.005, len - h - 0.05], [0.05, len - h - 0.02], [0.055, len - h]], 12); put(M.glow, new THREE.SphereGeometry(0.045, 14, 10), 0, 0, 0.06);
});
export const sconce = () => part('sconce', (k) => {               // brass wall lamp; the wall is at y = 0
  k.put(M.brass, new THREE.CylinderGeometry(0.05, 0.05, 0.014, 20).rotateX(PI / 2), 0, -0.008, 0); tube(k, M.brass, [[0, -0.01, 0], [0, -0.07, -0.03], [0, -0.12, 0], [0, -0.12, 0.05]], 0.007);
  k.put(M.lampshade, new THREE.CylinderGeometry(0.055, 0.085, 0.13, 24, 1, true), 0, -0.12, 0.12); k.put(M.glow, new THREE.SphereGeometry(0.02, 10, 8), 0, -0.12, 0.1);
});
export const plant = (tall) => part('plant' + tall, (k) => {      // scanned foliage in a terracotta pot
  k.lathe(M.pot, 0, 0, 0, [[0.001, 0], [0.13, 0], [0.135, 0.02], [0.17, 0.2], [0.185, 0.3], [0.205, 0.305], [0.21, 0.35], [0.185, 0.352], [0.18, 0.31], [0.001, 0.3]], 32); disc(k, M.soil, 0, 0, 0.29, 0.178, 0.03);
  if (tall) k.model('pachira_aquatica_01', -0.05, 0.05, 0.3, tall, 1.9, ['pachira_aquatica_01_bark_b', 'pachira_aquatica_01_leaves_b']); else k.model('calathea_orbifolia_01', 0, 0, 0.3, 0.7, 1.5, ['calathea_orbifolia_01_a']);
});
export const bed = (cover) => part('bed' + cover, (k) => cot(k, -0.92, 0, M[cover]));
export const bedside = (s) => part('bedside' + s, (k) => {        // nightstand with a brass lamp; the wall is at y = 0.24
  k.model('ClassicNightstand_01', 0, 0, 0, 0, 0.86); k.lathe(M.brass, s * 0.06, 0.04, 0.602, [[0.001, 0], [0.075, 0], [0.08, 0.01], [0.03, 0.03], [0.015, 0.06], [0.045, 0.11], [0.055, 0.15], [0.03, 0.2], [0.012, 0.23], [0.01, 0.3], [0.001, 0.31]]);
  k.put(M.lampshade, new THREE.CylinderGeometry(0.1, 0.16, 0.2, 36, 1, true), s * 0.06, 0.04, 0.968); k.put(M.glow, new THREE.SphereGeometry(0.03, 12, 10), s * 0.06, 0.04, 0.938);
  if (s > 0) [[M.cover, 0], [M.linen, 0.026], [M.leaf, 0.05]].forEach(([m, z]) => k.box(m, -0.2, -0.12, -0.06, 0.0, 0.602 + z, 0.626 + z, 0.002)); else k.model('wooden_bowl_01', 0.14, -0.08, 0.602, 0.4, 0.5);
});
export const cloths = (cover) => part('cloths' + cover, (k) => { // two framed kasavu cloths; the wall is at y = 0
  for (const x of [-0.46, 0.46]) { k.box(M.linen, x - 0.3, -0.014, x + 0.3, -0.002, 0, 0.7, 0.002); k.frame(M.dark, x - 0.33, -0.016, x + 0.33, -0.016, -0.04, 0.74, 0.035); for (const z of [0.12, 0.52]) k.box(M.gold, x - 0.2, -0.018, x + 0.2, -0.013, z, z + 0.06, 0.001); k.box(M[cover], x - 0.2, -0.0175, x + 0.2, -0.013, 0.2, 0.5, 0.001); for (let i = 0; i < 9; i++) k.box(M.gold, x - 0.2, -0.0185, x + 0.2, -0.016, 0.22 + i * 0.0325, 0.224 + i * 0.0325, 0.001); }
});
export const mural = (s) => part('mural' + s, (k) => { k.put(M.mural, new THREE.PlaneGeometry(s, s), 0, -0.02, s / 2); k.frame(M.dark, -s / 2 - 0.05, -0.02, s / 2 + 0.05, -0.02, -0.05, s + 0.05, 0.07); });
export const wardrobe = (w) => part('ward' + w.toFixed(2), (k) => {   // louvred teak wardrobe; back at y = 0
  const { box, frame, put } = k, a = -w / 2, c = w / 2, y = -0.52, n = Math.max(2, Math.round(w / 0.47)); box(M.wood, a, y, c, 0, 0.09, 2.16, 0.008); box(M.dark, a + 0.02, y + 0.04, c - 0.02, 0, 0, 0.09); box(M.dark, a - 0.04, y - 0.04, c + 0.04, 0, 2.16, 2.22, 0.02); box(M.dark, a - 0.02, y - 0.02, c + 0.02, 0, 2.12, 2.16, 0.01);
  for (let i = 0; i < n; i++) { const p = a + 0.02 + (i * (w - 0.04)) / n, q = p + (w - 0.04) / n - 0.006; frame(M.wood, p, y - 0.012, q, y - 0.012, 0.11, 0.86, 0.065); frame(M.wood, p, y - 0.012, q, y - 0.012, 0.87, 2.1, 0.065); box(M.dark, p + 0.1, y - 0.014, q - 0.1, y + 0.002, 0.21, 0.76, 0.01); for (let s = 0; s < 22; s++) box(M.wood, p + 0.068, y - 0.018, q - 0.068, y - 0.002, 0.945 + s * 0.05, 0.98 + s * 0.05, 0.004); put(M.brass, new THREE.SphereGeometry(0.015, 14, 10), i % 2 ? p + 0.032 : q - 0.032, y - 0.045, 1.12); }
});
export const television = () => part('tv', (k) => {               // on the wall over a slim teak shelf; back at y = 0
  k.box(M.screen, -0.6, -0.05, 0.6, -0.01, 1.0, 1.68, 0.008); k.box(M.dark, -0.7, -0.25, 0.7, 0, 0.48, 0.66, 0.012); k.frame(M.dark, -0.65, -0.252, -0.01, -0.252, 0.5, 0.64, 0.02); k.frame(M.dark, 0.01, -0.252, 0.65, -0.252, 0.5, 0.64, 0.02);
  k.model('brass_pot_02', 0.45, -0.13, 0.66, 0.5, 0.55); k.model('potted_plant_04', -0.53, -0.13, 0.66, 0, 0.75);
});
export const fan = () => part('fan', (k) => {                     // origin at the ceiling
  k.lathe(M.brass, 0, 0, -0.38, [[0.001, 0], [0.05, 0.005], [0.09, 0.03], [0.1, 0.07], [0.08, 0.1], [0.03, 0.12], [0.014, 0.14], [0.014, 0.32], [0.05, 0.35], [0.055, 0.38]]);
  for (let i = 0; i < 4; i++) { const g = new THREE.BoxGeometry(0.52, 0.008, 0.125); g.rotateX(0.2).translate(0.4, 0, 0).rotateY((i * PI) / 2 + 0.5); k.put(M.wood, g, 0, 0, -0.325); const q = new THREE.BoxGeometry(0.12, 0.006, 0.03); q.translate(0.13, 0, 0).rotateY((i * PI) / 2 + 0.5); k.put(M.brass, q, 0, 0, -0.32); }
});
export const rug = (w, d, m) => part(`rug${w}${d}${m}`, (k) => {
  k.box(M[m], -w / 2, -d / 2, w / 2, d / 2, 0, 0.011, 0.004); for (const [a, c] of [[0.05, 0.11], [0.14, 0.155]]) for (const s of [-1, 1]) k.box(M.gold, Math.min(s * (w / 2 - a), s * (w / 2 - c)), -d / 2 + 0.01, Math.max(s * (w / 2 - a), s * (w / 2 - c)), d / 2 - 0.01, 0.008, 0.013, 0.001);
  k.into(k.fine, () => { for (let y = -d / 2 + 0.01; y < d / 2; y += 0.022) for (const s of [-1, 1]) k.put(M.linen, new THREE.BoxGeometry(0.06, 0.004, 0.008), s * (w / 2 + 0.03), y, 0.003); });
});
export const divan = (m1, m2) => part('divan' + m1 + m2, (k) => {   // scanned carved divan with a cushion and pillows; back towards +y
  const s = 0.92; k.model('chinese_sofa', 0, 0, 0, 0, s); k.box(M.linen, -0.95, -0.38, 0.95, 0.3, 0.42, 0.5, 0.035); for (const x of [-0.9, 0.84]) k.box(M.gold, x, -0.381, x + 0.05, 0.301, 0.425, 0.5015, 0.034);
  for (const [x, m, t] of [[-0.7, m1, 0.12], [-0.28, 'gold', -0.08], [0.3, m2, 0.06], [0.7, m1, -0.12]]) k.pillow(M[m], x, 0.17, 0.68, 0.42, 0.42, 0.15, t, 1.15);
});
export const teaTable = () => part('tea', (k) => { k.model('chinese_tea_table', 0, 0, 0, 0, 0.9); k.place(flowerBowl(), 0.05, 0.05, 0.45); k.into(k.fine, () => { for (const [x, y] of [[-0.22, -0.18], [0.24, -0.2]]) k.lathe(M.brass, x, y, 0.45, [[0.001, 0], [0.05, 0], [0.055, 0.006], [0.025, 0.008], [0.024, 0.012], [0.03, 0.065], [0.026, 0.063], [0.001, 0.02]], 14); }); });
const CLOTH = ['linen', 'cover', 'indigo', 'linen', 'turmeric', 'forest', 'linen'];
export const shelf = (w, seed) => part(`shelf${w}${seed}`, (k) => {  // open teak shelf of cloth and brass; back at y = 0
  const { box, model } = k, d = 0.45, h = 2.12; for (const x of [-w / 2, 0, w / 2]) box(M.wood, x - 0.018, -d, x + 0.018, 0, 0.08, h, 0.005); box(M.wood, -w / 2, -0.016, w / 2, 0, 0.08, h, 0.003); box(M.dark, -w / 2 - 0.01, -d + 0.03, w / 2 + 0.01, 0, 0, 0.08); box(M.dark, -w / 2 - 0.05, -d - 0.035, w / 2 + 0.05, 0, h, h + 0.055, 0.016); box(M.dark, -w / 2 - 0.03, -d - 0.015, w / 2 + 0.03, 0, h - 0.045, h, 0.01);
  for (let r = 0; r < 4; r++) { const z = 0.1 + r * 0.5; box(M.wood, -w / 2, -d + 0.005, w / 2, 0, z - 0.012, z + 0.014, 0.004);
    for (let i = 0; i < 4; i++) { const x = -w / 2 + ((i + 0.5) * w) / 4, q = (i * 5 + r * 3 + seed * 7) % 11, z0 = z + 0.014;
      if (q === 4) model('brass_pot_01', x, -0.22, z0, q, 1); else if (q === 8) model('brass_vase_03', x, -0.22, z0, 0, 1.7); else if (q === 1) model('brass_pot_02', x, -0.22, z0, 0.4, 1);
      else { const n = 3 + ((i + r + seed) % 3); for (let j = 0; j < n; j++) { const c = M[CLOTH[(i * 2 + j + r + seed) % 7]], e = Math.sin(i * 9 + j * 5 + r) * 0.012, zz = z0 + j * 0.062; box(c, x - 0.17 + e, -0.4 + e, x + 0.17 + e, -0.08, zz, zz + 0.06, 0.022); box(M.gold, x - 0.171 + e, -0.402 + e, x - 0.12 + e, -0.085, zz + 0.002, zz + 0.0605, 0.021); } } } }
});
export const display = (kind) => part('display' + kind, (k) => { // scanned teak table with saris or brassware
  const { box, model } = k, z = 0.605; model('WoodenTable_01', 0, 0, 0, 0, 1.1);
  if (kind) { model('brass_vase_01', -0.72, 0.1, z, 0, 0.8); model('brass_pot_01', -0.35, -0.08, z, 0.5, 1); model('brass_pot_02', 0.05, 0.1, z, 0.9, 1.1); model('brass_vase_03', 0.36, -0.12, z, 0, 1.6); model('brass_vase_03', 0.5, 0.14, z, 1, 1.1); k.place(lampStand(0.55), 0.78, 0, z); }
  else { ['cover', 'linen', 'indigo', 'linen', 'forest'].forEach((m, i) => { for (let j = 0; j < 2 + (i % 2); j++) { const x = -0.76 + i * 0.38, e = Math.sin(i * 7 + j * 3) * 0.012; box(M[m], x - 0.16 + e, -0.26, x + 0.16 + e, 0.24, z + j * 0.05, z + 0.049 + j * 0.05, 0.02); box(M.gold, x - 0.161 + e, -0.262, x + 0.161 + e, -0.2, z + 0.001 + j * 0.05, z + 0.0498 + j * 0.05, 0.02); } });
    k.grid(M.linen, 26, 20, (u, v) => { const x = -0.03 + u * 0.34, s = v * 0.75; return [x + 0.02 * Math.sin(v * 6), s < 0.3 ? 0.06 - s : -0.37 - 0.014 * Math.sin(u * 40), s < 0.3 ? z + 0.155 + 0.006 * Math.sin(u * 40) : z + 0.155 - (s - 0.3)]; }); k.grid(M.gold, 26, 2, (u, v) => [-0.03 + u * 0.34 + 0.02 * Math.sin(6), -0.374 - 0.014 * Math.sin(u * 40), z + 0.155 - 0.38 - v * 0.06]); }
});
export const sariRail = (w, seed) => part(`sari${w}${seed}`, (k) => {   // saris hung from a teak rail; the wall is at y = 0
  rod(k, M.dark, 0, -0.1, 2.35, w + 0.12, 0.018); for (const s of [-1, 1]) { k.box(M.dark, s * w / 2 - 0.02, -0.12, s * w / 2 + 0.02, 0, 2.32, 2.38, 0.006); k.put(M.brass, new THREE.SphereGeometry(0.03, 14, 10), s * (w / 2 + 0.07), -0.1, 2.35); }
  const n = Math.round(w / 0.42); for (let i = 0; i < n; i++) { const x0 = -w / 2 + 0.03 + (i * (w - 0.06)) / n, cw = (w - 0.06) / n - 0.03, len = 1.75 - (i % 2) * 0.25, f = (o) => (u, v) => [x0 + cw * u, -0.1 - o - 0.028 * Math.sin(u * cw * 62 + i) * (1 - 0.3 * v) - 0.012, 2.37 - len * v]; k.grid(M[CLOTH[(i * 2 + seed) % 7]], 40, 10, f(0)); k.grid(M.gold, 40, 1, (u, v) => f(0.003)(u, 0.9 + v * 0.085)); k.grid(M.gold, 40, 1, (u, v) => f(0.003)(u, 0.87 + v * 0.012)); }
});
export const counter = (w, d, h) => part(`counter${w}${d}${h}`, (k) => {    // panelled counter, customers at -y
  const { box, frame, put } = k, y = -d / 2, n = Math.max(2, Math.round(w / 0.5)); box(M.wood, -w / 2, y, w / 2, d / 2, 0.09, h - 0.045, 0.01); box(M.dark, -w / 2 + 0.05, y + 0.04, w / 2 - 0.05, d / 2 - 0.04, 0, 0.09); box(M.granite, -w / 2 - 0.06, y - 0.08, w / 2 + 0.06, d / 2 + 0.05, h - 0.045, h, 0.012); box(M.dark, -w / 2 - 0.02, y - 0.025, w / 2 + 0.02, y, h - 0.12, h - 0.045, 0.01);
  for (let i = 0; i < n; i++) { const a = -w / 2 + 0.02 + (i * (w - 0.04)) / n, c = a + (w - 0.04) / n - 0.02; frame(M.wood, a, y - 0.012, c, y - 0.012, 0.16, h - 0.14, 0.06); box(M.dark, a + 0.09, y - 0.012, c - 0.09, y + 0.005, 0.25, h - 0.23, 0.02); put(M.brass, new THREE.SphereGeometry(0.03, 14, 10), (a + c) / 2, y - 0.012, h * 0.47); for (let j = 0; j < 10; j++) { const g = new THREE.SphereGeometry(0.045, 8, 6); g.scale(1, 0.38, 0.3).translate(0.05, 0, 0).rotateZ((j / 10) * PI * 2); put(M.brass, g, (a + c) / 2, y - 0.012, h * 0.47); } }
});

// ---- bathrooms ----
export const toilet = () => part('wc', (k) => {                   // back at y = 0.3
  const bowl = (r, z, h, m = M.sanitary, dy = 0) => { const g = new THREE.LatheGeometry(new THREE.CatmullRomCurve3(r.map(([a, c]) => new THREE.Vector3(a, c * h, 0)), false, 'centripetal').getPoints(24).map((p) => new THREE.Vector2(Math.max(p.x, 0), p.y)), 32); g.scale(1, 1, 1.32); k.put(m, g, 0, -0.06 + dy, z); };
  bowl([[0.001, 0], [0.11, 0], [0.115, 0.04], [0.1, 0.3], [0.13, 0.65], [0.18, 0.92], [0.185, 1], [0.13, 1], [0.1, 0.8], [0.001, 0.6]], 0, 0.4); bowl([[0.13, 0], [0.19, 0], [0.192, 0.5], [0.185, 1], [0.128, 1], [0.125, 0.5], [0.13, 0]], 0.4, 0.016); bowl([[0.001, 0], [0.186, 0], [0.19, 0.5], [0.18, 1], [0.001, 1.15]], 0.417, 0.018);
  k.box(M.sanitary, -0.1, 0.06, 0.1, 0.3, 0, 0.4, 0.03); k.box(M.sanitary, -0.19, 0.15, 0.19, 0.3, 0.4, 0.8, 0.03); k.box(M.sanitary, -0.2, 0.14, 0.2, 0.3, 0.8, 0.832, 0.012); disc(k, M.chrome, 0, 0.22, 0.832, 0.025, 0.006);
  k.lathe(M.linen, 0.32, 0.24, 0.62, [[0.018, 0], [0.055, 0], [0.056, 0.05], [0.055, 0.1], [0.018, 0.1]], 18); tube(k, M.chrome, [[-0.27, 0.29, 0.45], [-0.27, 0.22, 0.45], [-0.27, 0.21, 0.55], [-0.27, 0.22, 0.62]], 0.012);
});
export const basin = () => part('basin', (k) => {                 // teak stand, stone top, brass bowl and round mirror; the wall is at y = 0.3
  const { box, lathe, frame, put } = k; box(M.wood, -0.3, -0.18, 0.3, 0.3, 0.34, 0.78, 0.008); frame(M.dark, -0.29, -0.186, -0.01, -0.186, 0.36, 0.76, 0.045); frame(M.dark, 0.01, -0.186, 0.29, -0.186, 0.36, 0.76, 0.045); for (const s of [-1, 1]) { put(M.brass, new THREE.SphereGeometry(0.012, 12, 8), s * 0.035, -0.21, 0.6); for (const y of [-0.14, 0.26]) box(M.dark, s * 0.27 - 0.02, y - 0.02, s * 0.27 + 0.02, y + 0.02, 0, 0.34); }
  box(M.granite, -0.33, -0.21, 0.33, 0.3, 0.78, 0.812, 0.008); lathe(M.brass, 0, 0.02, 0.812, [[0.001, 0], [0.07, 0], [0.14, 0.05], [0.185, 0.12], [0.195, 0.125], [0.19, 0.115], [0.135, 0.045], [0.001, 0.02]], 36);
  lathe(M.brass, 0, 0.24, 0.812, [[0.026, 0], [0.026, 0.008], [0.012, 0.012], [0.012, 0.2]], 14); tube(k, M.brass, [[0, 0.24, 1.0], [0, 0.24, 1.07], [0, 0.18, 1.11], [0, 0.11, 1.09], [0, 0.1, 1.03]], 0.01);
  put(M.silver, new THREE.CylinderGeometry(0.27, 0.27, 0.008, 48).rotateX(PI / 2), 0, 0.288, 1.55); put(M.dark, new THREE.TorusGeometry(0.285, 0.024, 10, 48), 0, 0.285, 1.55); lathe(M.linen, 0.22, -0.05, 0.812, [[0.001, 0], [0.04, 0], [0.043, 0.05], [0.04, 0.12], [0.001, 0.125]], 14);
  put(M.lampshade, new THREE.CylinderGeometry(0.035, 0.035, 0.26, 18).rotateZ(PI / 2), 0, 0.24, 1.94); box(M.brass, -0.03, 0.24, 0.03, 0.3, 1.92, 1.96, 0.005);
});
export const shower = () => part('shower', (k) => {               // brass rain shower; the wall is at y = 0
  tube(k, M.brass, [[0, -0.02, 0.95], [0, -0.03, 1.4], [0, -0.03, 2.05], [0, -0.1, 2.15], [0, -0.3, 2.15], [0, -0.33, 2.1]], 0.011, 30); k.lathe(M.brass, 0, -0.33, 2.07, [[0.001, 0], [0.12, 0], [0.125, 0.008], [0.04, 0.02], [0.012, 0.04]], 36); k.box(M.brass, -0.12, -0.06, 0.12, -0.01, 1.0, 1.04, 0.015); for (const s of [-1, 1]) k.put(M.brass, new THREE.CylinderGeometry(0.022, 0.022, 0.04, 16).rotateX(PI / 2), s * 0.09, -0.08, 1.02);
  k.box(M.chrome, -0.06, -0.42, 0.06, -0.3, 0.021, 0.025, 0.002);
});
export const towels = () => part('towels', (k) => { rod(k, M.brass, 0, -0.07, 1.25, 0.6, 0.009); for (const s of [-1, 1]) k.box(M.brass, s * 0.29 - 0.01, -0.075, s * 0.29 + 0.01, 0, 1.24, 1.26, 0.004); k.grid(M.linen, 14, 24, (u, v) => { const s = v * 1.1 - 0.55, a = Math.abs(s), y = a < 0.03 ? s * 0.6 : Math.sign(s) * 0.02; return [-0.2 + u * 0.4, -0.07 - y - 0.003 * Math.sin(u * 30), 1.262 - Math.max(0, a - 0.02)]; }); k.box(M.gold, -0.2, -0.0965, 0.2, -0.0935, 0.8, 0.84, 0.001); });

// ---- kitchens ----
export const steelBench = (w, d, back) => part(`bench${w}${d}${back}`, (k) => {     // back: raised edge at +y
  const { box } = k; box(M.brush, -w / 2, -d / 2, w / 2, d / 2, 0.86, 0.9, 0.008); if (back) box(M.brush, -w / 2, d / 2 - 0.02, w / 2, d / 2, 0.9, 1.0, 0.004); box(M.brush, -w / 2 + 0.04, -d / 2 + 0.04, w / 2 - 0.04, d / 2 - 0.04, 0.25, 0.27, 0.004);
  const n = Math.max(1, Math.round(w / 1.3)); for (let i = 0; i <= n; i++) for (const s of [-1, 1]) { const x = -w / 2 + 0.05 + (i * (w - 0.1)) / n; k.lathe(M.brush, x, s * (d / 2 - 0.05), 0, [[0.012, 0], [0.018, 0.02], [0.018, 0.86]], 10); }
});
export const hob = () => part('hob', (k) => { const { box, put } = k; box(M.rubber, -0.32, -0.26, 0.32, 0.26, 0, 0.035, 0.01); for (const s of [-1, 1]) { put(M.steel, new THREE.TorusGeometry(0.07, 0.014, 8, 24).rotateX(PI / 2), s * 0.15, 0.03, 0.045); for (let i = 0; i < 4; i++) { const g = new THREE.BoxGeometry(0.1, 0.012, 0.012); g.translate(0.075, 0, 0).rotateY((i * PI) / 2 + 0.78); put(M.rubber, g, s * 0.15, 0.03, 0.065); } put(M.chrome, new THREE.CylinderGeometry(0.018, 0.018, 0.03, 14).rotateX(PI / 2), s * 0.12, -0.27, 0.018); } });
export const hood = (w, d, up) => part(`hood${w}${d}${up.toFixed(2)}`, (k) => { const g = new THREE.CylinderGeometry(0.3, Math.SQRT1_2, 0.35, 4, 1, true); g.rotateY(PI / 4).scale(w, 1, d); k.put(M.brush, g, 0, 0, 0.255); k.box(M.brush, -w / 2, -d / 2, w / 2, d / 2, 0, 0.08, 0.006); k.box(M.brush, -0.2, -0.2, 0.2, 0.2, 0.43, up, 0.004); for (let i = -2; i <= 2; i++) k.box(M.rubber, (i * w) / 5.4 - w / 13, -d / 2 + 0.06, (i * w) / 5.4 + w / 13, d / 2 - 0.06, -0.006, 0.004, 0.002); });
export const sink = () => part('sink', (k) => { const { box } = k; box(M.rubber, -0.27, -0.18, 0.27, 0.18, 0.001, 0.004, 0.001); for (const [a, c, d, e] of [[-0.29, -0.2, 0.29, -0.18], [-0.29, 0.18, 0.29, 0.2], [-0.29, -0.2, -0.27, 0.2], [0.27, -0.2, 0.29, 0.2]]) box(M.chrome, a, c, d, e, 0, 0.012, 0.004); tube(k, M.chrome, [[0, 0.23, 0], [0, 0.23, 0.25], [0, 0.18, 0.33], [0, 0.08, 0.32], [0, 0.05, 0.25]], 0.012, 20); });
export const fridge = () => part('fridge', (k) => { k.box(M.brush, -0.42, -0.32, 0.42, 0.32, 0.08, 1.95, 0.012); k.box(M.rubber, -0.4, -0.3, 0.4, 0.3, 0, 0.08); for (const s of [-1, 1]) { k.box(M.brush, Math.min(s * 0.415, s * 0.004), -0.345, Math.max(s * 0.415, s * 0.004), -0.322, 0.1, 1.93, 0.008); k.box(M.chrome, s * 0.04 - 0.01, -0.385, s * 0.04 + 0.01, -0.365, 0.85, 1.35, 0.008); } });
export const potShelf = (w) => part('pots' + w, (k) => { for (const z of [0, 0.36]) { k.box(M.wood, -w / 2, -0.28, w / 2, 0, z, z + 0.028, 0.006); for (const s of [-1, 1]) k.box(M.dark, s * (w / 2 - 0.12) - 0.012, -0.22, s * (w / 2 - 0.12) + 0.012, 0, z - 0.08, z, 0.005); } const N = ['brass_pot_01', 'brass_vase_03', 'brass_pot_02', 'brass_pot_01', 'wooden_bowl_01']; for (let j = 0; j < 2; j++) for (let i = 0; i * 0.38 < w - 0.3; i++) k.model(N[(i + j * 2) % 5], -w / 2 + 0.2 + i * 0.38, -0.14, j * 0.36 + 0.028, i, 0.85); });

// ---- gym and garden ----
export const treadmill = () => part('tread', (k) => { const { box } = k; box(M.rubber, -0.36, -0.9, 0.36, 0.9, 0.05, 0.17, 0.03); box(M.tyre, -0.25, -0.86, 0.25, 0.88, 0.165, 0.178, 0.004); box(M.brush, -0.36, -0.88, -0.27, 0.88, 0.168, 0.182, 0.004); box(M.brush, 0.27, -0.88, 0.36, 0.88, 0.168, 0.182, 0.004); box(M.rubber, -0.34, -0.92, 0.34, -0.6, 0.1, 0.27, 0.06);
  for (const s of [-1, 1]) { tube(k, M.brush, [[s * 0.35, -0.72, 0.15], [s * 0.35, -0.78, 0.8], [s * 0.35, -0.72, 1.2]], 0.026); tube(k, M.rubber, [[s * 0.35, -0.72, 1.02], [s * 0.35, -0.45, 1.0], [s * 0.35, -0.2, 0.93]], 0.024); } const g = new THREE.BoxGeometry(0.74, 0.34, 0.05); g.rotateX(-0.45); k.put(M.rubber, g, 0, -0.74, 1.27); const q = new THREE.BoxGeometry(0.42, 0.2, 0.052); q.rotateX(-0.45); k.put(M.screen, q, 0, -0.738, 1.285); });
export const dumbbells = () => part('bells', (k) => { const { box } = k; for (const s of [-1, 1]) { box(M.rubber, s * 1.0 - 0.03, -0.22, s * 1.0 + 0.03, 0.22, 0, 0.05, 0.01); tube(k, M.rubber, [[s, -0.15, 0.04], [s, 0.0, 0.5], [s, 0.12, 0.98]], 0.028); } [0.36, 0.86].forEach((z, r) => { const y = r ? 0.06 : -0.07; for (const e of [-0.09, 0.09]) box(M.brush, -1, y + e - 0.02, 1, y + e + 0.02, z, z + 0.025, 0.005); for (let i = 0; i < 7; i++) { const x = -0.84 + i * 0.28, R = 0.055 + i * 0.004 + r * 0.01; rod(k, M.chrome, x, y, z + 0.075, 0.26, 0.014, 'y'); for (const e of [-1, 1]) { const g = new THREE.CylinderGeometry(R, R, 0.09, 8); g.rotateX(PI / 2); k.put(M.rubber, g, x, y + e * 0.1, z + 0.08); } } }); });
export const bench = () => part('gymBench', (k) => { k.box(M.rubber, -0.14, -0.62, 0.14, 0.62, 0.4, 0.48, 0.03); for (const y of [-0.45, 0.45]) { k.box(M.brush, -0.03, y - 0.03, 0.03, y + 0.03, 0.04, 0.4, 0.005); k.box(M.brush, -0.24, y - 0.03, 0.24, y + 0.03, 0, 0.05, 0.01); } k.box(M.brush, -0.025, -0.45, 0.025, 0.45, 0.2, 0.25, 0.005); });
export function lawn(k, x0, y0, x1, y1, z, count) {               // real blades of grass, one triangle each
  const p = [], r = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
  for (let i = 0; i < count; i++) { const x = x0 + (x1 - x0) * r(i, 1), y = y0 + (y1 - y0) * r(i, 2), a = r(i, 3) * 6.283, h = 0.035 + r(i, 4) * 0.05, w = 0.007, lx = (r(i, 5) - 0.5) * 0.06, ly = (r(i, 6) - 0.5) * 0.06, c = Math.cos(a) * w, s = Math.sin(a) * w; p.push(x - c, z, -(y - s), x + c, z, -(y + s), x + lx, z + h, -(y + ly)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2)); k.fine.add(M.blade, g);
}
