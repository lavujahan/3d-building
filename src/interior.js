// Floor finishes and furniture, in metres on the plan (x along the road, y away from it).
import * as THREE from 'three';
import { M } from './materials.js';
import { car, size } from './cars.js';

const PI = Math.PI;

export const solids = Array.from({ length: 10 }, () => []);   // [x0, y0, x1, y1, height] per floor, for walking and checks
export const lamps = Array.from({ length: 10 }, () => []);    // [x, y, height above floor]

const HOTEL = (k) => [
  [M.fTeak, 0.2, 6.6, 6.45, 17.1], [M.fTeak, 8.55, 0.2, 13.95, k === 5 ? 15.6 : 17.1], [M.fTeak, 9.45, 17.2, 13.9, 22],
  ...(k === 5 ? [[M.fAthan, 8.45, 15.65, 13.95, 17.12]] : []), [M.fAthan, 6.6, 0.2, 8.45, 17.1], [M.fAthan, 5.4, 0.2, 6.6, 5.4], [M.fAthan, 7.1, 17.1, 9.3, 20.2], [M.fAthan, 4.2, 17.15, 7.1, 18.2], [M.fStone, 0.2, 17.2, 3.9, 18.2], [M.fStone, 1.9, 18.2, 3.9, 20],
  ...[[4.2, 15.6, 6.45, 17.1], [4.05, 10.05, 6.45, 11.7], [4.05, 8.2, 6.45, 9.9], [11.5, 17.2, 13.9, 19], [8.55, 11.8, 10.5, 13.85], [8.55, 9.65, 10.5, 11.7], [8.55, 4.05, 10.5, 6.1], [8.55, 1.95, 10.5, 4]].map((r) => [M.fTile, ...r, 1])];
const WET = [[M.fTile, 0.2, 15.6, 3.9, 18.2], [M.fTile, 1.9, 18.2, 3.9, 20]];
const SHOP = [[M.fStone, 5.38, 0.2, 20.65, 15.5], [M.fStone, 0.2, 6.6, 5.38, 15.5]];
const FLOORS = {
  1: [...SHOP, ...WET, [M.fAthan, 4.3, 15.6, 7.1, 16.7], [M.oxide, 7.1, 15.67, 13.94, 20.28], [M.oxide, 9.44, 20.28, 13.94, 22.5]],
  2: [...SHOP, ...WET, [M.fAthan, 9.45, 15.5, 13.95, 22]], 3: [...SHOP, ...WET, [M.fTeak, 9.45, 15.5, 13.95, 22]],
  4: [[M.fTerra, 7.2, 0.2, 13.95, 15.5], [M.fAthan, 2.75, 13.45, 7.2, 15.5], [M.fTeak, 0.2, 6.65, 7.05, 13.3], [M.fAthan, 5.4, 0.2, 7.05, 6.5], [M.fTile, 0.2, 13.5, 2.6, 15.6], ...WET, [M.fTile, 9.45, 15.7, 13.9, 22]],
  5: HOTEL(5), 6: HOTEL(6), 7: HOTEL(7), 8: HOTEL(8),
  9: [[M.fTerra, 0.25, 6.65, 9.3, 17.05], [M.fTerra, 5.4, 0.2, 9.3, 6.6], [M.fTeak, 9.45, 0.2, 13.9, 7.3], [M.grass, 9.45, 7.4, 13.9, 15.25], [M.fTile, 9.45, 15.55, 13.9, 22], [M.fTile, 0.25, 17.2, 3.9, 18.2], [M.fTile, 1.9, 18.2, 3.9, 20]],
};

export function furnish(b, k, z, floor) {
  for (const [m, x0, y0, x1, y1, over] of FLOORS[k] ?? []) b.box(m, x0, y0, x1, y1, z, z + (over ? 0.018 : 0.01));
  const Q = (m, x0, y0, x1, y1, a, c) => b.box(m, x0, y0, x1, y1, z + a, z + c);
  const C = (m, x, y, a, c, r0, r1 = r0, seg = 10) => b.cyl(m, x, y, z + a, z + c, r0, r1, seg);
  const solid = (x0, y0, x1, y1, h) => solids[k].push([x0, y0, x1, y1, h]);

  // ---- pieces ----
  const chair = (x, y, dx, dy, seat = M.cane) => {              // (dx, dy) points to the chair's back
    Q(seat, x - 0.21, y - 0.21, x + 0.21, y + 0.21, 0.42, 0.47);
    for (const a of [-1, 1]) for (const c of [-1, 1]) Q(M.dark, x + a * 0.19 - 0.02, y + c * 0.19 - 0.02, x + a * 0.19 + 0.02, y + c * 0.19 + 0.02, 0, 0.42);
    const px = x + dx * 0.2, py = y + dy * 0.2, w = dx ? 0.02 : 0.21, d = dy ? 0.02 : 0.21;
    Q(M.dark, px - w, py - d, px + w, py + d, 0.86, 0.94); Q(seat, px - w * 0.8, py - d * 0.8, px + w * 0.8, py + d * 0.8, 0.52, 0.86);
  };
  const leafPlate = (x, y, along) => { Q(M.leaf, x - (along ? 0.17 : 0.12), y - (along ? 0.12 : 0.17), x + (along ? 0.17 : 0.12), y + (along ? 0.12 : 0.17), 0.765, 0.772); C(M.linen, x, y, 0.772, 0.79, 0.055, 0.03, 8); };
  const table4 = (x, y) => {
    Q(M.wood, x - 0.45, y - 0.45, x + 0.45, y + 0.45, 0.71, 0.76); Q(M.linen, x - 0.16, y - 0.46, x + 0.16, y + 0.46, 0.758, 0.764); Q(M.gold, x - 0.16, y - 0.462, x + 0.16, y - 0.4, 0.76, 0.766); Q(M.gold, x - 0.16, y + 0.4, x + 0.16, y + 0.462, 0.76, 0.766);
    for (const a of [-1, 1]) for (const c of [-1, 1]) Q(M.dark, x + a * 0.4 - 0.03, y + c * 0.4 - 0.03, x + a * 0.4 + 0.03, y + c * 0.4 + 0.03, 0, 0.71);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { chair(x + dx * 0.62, y + dy * 0.62, dx, dy); leafPlate(x + dx * 0.29, y + dy * 0.29, dy !== 0); }
    C(M.brass, x, y, 0.765, 0.86, 0.035, 0.05, 8); solid(x - 0.84, y - 0.84, x + 0.84, y + 0.84, 0.94);
  };
  const pendant = (x, y, h = 2.05, m = M.brass) => { const top = floor.height - 0.15; C(M.dark, x, y, h + 0.22, top, 0.008, 0.008, 4); C(m, x, y, h, h + 0.22, 0.2, 0.05, 12); C(M.glow, x, y, h - 0.03, h + 0.02, 0.1, 0.12, 10); lamps[k].push([x, y, h - 0.12]); };
  const nila = (x, y, h = 1.05) => {                              // nilavilakku, the standing brass oil lamp
    C(M.brass, x, y, 0, 0.05, 0.17, 0.13, 14); C(M.brass, x, y, 0.05, h * 0.55, 0.035, 0.025); C(M.brass, x, y, h * 0.3, h * 0.36, 0.06, 0.06); C(M.brass, x, y, h * 0.55, h * 0.6, 0.05, 0.15, 14); C(M.brass, x, y, h * 0.6, h * 0.84, 0.022, 0.022); C(M.brass, x, y, h * 0.84, h * 0.88, 0.04, 0.12, 14); C(M.brass, x, y, h * 0.88, h, 0.03, 0.004);
    for (let i = 0; i < 5; i++) { const a = (i * Math.PI * 2) / 5; C(M.flame, x + Math.cos(a) * 0.11, y + Math.sin(a) * 0.11, h * 0.88, h * 0.88 + 0.06, 0.014, 0.002, 6); }
    solid(x - 0.17, y - 0.17, x + 0.17, y + 0.17, h);
  };
  const uruli = (x, y, s = 1, base = 0) => { C(M.brass, x, y, base, base + 0.2 * s, 0.26 * s, 0.42 * s, 18); C(M.water, x, y, base + 0.2 * s, base + 0.205 * s, 0.38 * s, 0.38 * s, 18); for (let i = 0; i < 7; i++) { const a = i * 0.9, r = 0.28 * s * (i ? 1 : 0); C(i % 2 ? M.flower : M.red, x + Math.cos(a) * r, y + Math.sin(a) * r, base + 0.205 * s, base + 0.24 * s, 0.06 * s, 0.03 * s, 7); } if (!base) solid(x - 0.42 * s, y - 0.42 * s, x + 0.42 * s, y + 0.42 * s, 0.3); };
  const plant = (x, y, h = 1.5) => {                             // potted areca or banana
    C(M.clayPot, x, y, 0, 0.38, 0.16, 0.22, 12);
    for (let i = 0; i < 9; i++) { const a = i * 2.4, l = 0.32 + (i % 3) * 0.1, t = h * (0.72 + (i % 4) * 0.09); b.leaf(M.leaf, x, y, z + 0.36, a, l, t - 0.36, 0.075); }
    solid(x - 0.22, y - 0.22, x + 0.22, y + 0.22, h);
  };
  const sofa = (x0, y0, x1, y1, back) => {                       // back: 'n' far side, 's' road side, 'w' left, 'e' right
    Q(M.dark, x0, y0, x1, y1, 0.12, 0.28); Q(M.linen, x0 + 0.06, y0 + 0.06, x1 - 0.06, y1 - 0.06, 0.28, 0.44);
    const t = 0.14, r = { n: [x0, y1 - t, x1, y1], s: [x0, y0, x1, y0 + t], w: [x0, y0, x0 + t, y1], e: [x1 - t, y0, x1, y1] }[back]; Q(M.dark, ...r, 0.28, 0.86); Q(M.linen, r[0] + 0.03, r[1] + 0.03, r[2] - 0.03, r[3] - 0.03, 0.44, 0.9);
    const h = back === 'n' || back === 's'; for (const e of [0, 1]) h ? Q(M.dark, e ? x1 - 0.08 : x0, y0, e ? x1 : x0 + 0.08, y1, 0.28, 0.62) : Q(M.dark, x0, e ? y1 - 0.08 : y0, x1, e ? y1 : y0 + 0.08, 0.28, 0.62);
    const n = Math.round((h ? x1 - x0 : y1 - y0) / 0.75); for (let i = 0; i < n; i++) { const f = (i + 0.5) / n, cx = h ? x0 + (x1 - x0) * f : (x0 + x1) / 2, cy = h ? (y0 + y1) / 2 : y0 + (y1 - y0) * f; Q(i % 2 ? M.gold : M.red, cx - 0.17, cy - 0.17, cx + 0.17, cy + 0.17, 0.44, 0.54); }
    solid(x0, y0, x1, y1, 0.9);
  };
  const mural = (x, y, w, h, base, axis) => b.panel(M.mural, x, y, z + base, w, h, axis);
  const shelf = (x0, y0, x1, y1, face) => {                      // face: side it opens to
    const along = x1 - x0 > y1 - y0, h = 2.1; Q(M.dark, x0, y0, x1, y1, 0, 0.12);
    const bk = { s: [x0, y1 - 0.03, x1, y1], n: [x0, y0, x1, y0 + 0.03], e: [x0, y0, x0 + 0.03, y1], w: [x1 - 0.03, y0, x1, y1] }[face]; Q(M.dark, ...bk, 0.12, h);
    for (let i = 1; i < 5; i++) Q(M.wood, x0, y0, x1, y1, 0.12 + i * 0.48, 0.15 + i * 0.48);
    const n = Math.max(2, Math.round((along ? x1 - x0 : y1 - y0) / 0.42)), cs = [M.linen, M.gold, M.linen, M.red, M.linen, M.leaf];
    for (let r = 0; r < 4; r++) for (let i = 0; i < n; i++) { const f = (i + 0.5) / n, cx = along ? x0 + (x1 - x0) * f : (x0 + x1) / 2, cy = along ? (y0 + y1) / 2 : y0 + (y1 - y0) * f, a = 0.13 + r * 0.48 + (r ? 0.02 : 0); if ((i * 7 + r * 3) % 5 === 4) C(M.brass, cx, cy, a, a + 0.24, 0.07, 0.03, 9); else { Q(cs[(i + r) % 6], cx - 0.15, cy - 0.13, cx + 0.15, cy + 0.13, a, a + 0.1); Q(cs[(i + r + 1) % 6], cx - 0.15, cy - 0.13, cx + 0.15, cy + 0.13, a + 0.1, a + 0.19); } }
    solid(x0, y0, x1, y1, h);
  };
  const display = (x, y, kind) => {                              // low table with folded kasavu cloth or brassware
    Q(M.wood, x - 0.95, y - 0.5, x + 0.95, y + 0.5, 0.72, 0.78); Q(M.dark, x - 0.85, y - 0.4, x + 0.85, y + 0.4, 0, 0.72);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const cx = x - 0.69 + i * 0.46, cy = y + s * 0.24; if (kind) C(M.brass, cx, cy, 0.78, 0.98, 0.1, 0.05 + (i % 2) * 0.05, 12); else { Q(M.linen, cx - 0.18, cy - 0.17, cx + 0.18, cy + 0.17, 0.78, 0.87); Q(i % 2 ? M.gold : M.red, cx - 0.18, cy - 0.17, cx - 0.12, cy + 0.17, 0.872, 0.876); } }
    solid(x - 0.95, y - 0.5, x + 0.95, y + 0.5, 0.98);
  };
  const counter = (x0, y0, x1, y1, tall) => { Q(M.wood, x0, y0, x1, y1, 0.08, 0.86); Q(M.granite, x0 - 0.02, y0 - 0.02, x1 + 0.02, y1 + 0.02, 0.86, 0.9); solid(x0, y0, x1, y1, tall ?? 0.9); };
  const wc = (x, y) => { Q(M.sanitary, x - 0.2, y - 0.3, x + 0.2, y + 0.3, 0, 0.42); solid(x - 0.2, y - 0.3, x + 0.2, y + 0.3, 0.42); };
  const basin = (x, y) => { Q(M.wood, x - 0.25, y - 0.22, x + 0.25, y + 0.22, 0.45, 0.8); C(M.sanitary, x, y, 0.8, 0.92, 0.12, 0.19, 14); solid(x - 0.25, y - 0.22, x + 0.25, y + 0.22, 0.92); };
  const curtains = (x, y0, y1, inward) => { for (const [a, s] of [[y0, 1], [y1, -1]]) for (let i = 0; i < 5; i++) { const y = a + s * (0.04 + i * 0.075), o = x + inward * (0.2 + (i % 2) * 0.04); Q(M.linen, o - 0.02, y - 0.04, o + 0.02, y + 0.04, 0.14, floor.clear - 0.04); Q(M.gold, o - 0.022, y - 0.042, o + 0.022, y + 0.042, 0.06, 0.14); } const r = x + inward * 0.22; Q(M.brass, r - 0.012, y0 - 0.05, r + 0.012, y1 + 0.05, floor.clear - 0.04, floor.clear - 0.015); };
  const kitchen = (right0) => {
    counter(9.55, 21.88, 12.1, 22.46); counter(13.28, right0, 13.8, 21.3); counter(11, 18.2, 12.1, 20.6);
    Q(M.steel, 9.8, 21.98, 10.4, 22.36, 0.9, 0.93); for (const y of [18.7, 19.5]) for (const x of [11.3, 11.8]) { C(M.granite, x, y, 0.9, 0.93, 0.11, 0.11, 12); } C(M.brass, 11.3, 18.7, 0.93, 1.1, 0.13, 0.16, 14); C(M.brass, 11.8, 19.5, 0.93, 1.05, 0.12, 0.17, 14);
    Q(M.steel, 11, 18.4, 12.1, 19.8, 2, 2.2); Q(M.steel, 11.35, 18.9, 11.75, 19.3, 2.2, floor.height - 0.15); for (let i = 0; i < 5; i++) C(i % 2 ? M.clayPot : M.brass, 13.6, right0 + 0.4 + i * 0.5, 0.9, 1.1, 0.1, 0.07, 10);
    lamps[k].push([10.6, 20.8, 2.3], [11.5, 17.4, 2.3]);
  };

  // ---- rooms ----
  if (k === 0) { for (const [x, y, turn, name, colour] of PARKED) { car(b, name, x, y, turn, z, colour); const [l, w] = size(name).map((v) => v / 2), [p, q] = Math.abs(Math.sin(turn)) > 0.5 ? [w, l] : [l, w]; solid(x - p, y - q, x + p, y + q, 1.4); } lamps[0].push([5, 8, 3], [10, 5, 3], [10, 12, 3], [17, 4, 3], [17, 10, 3], [23, 14, 3]); }
  if (k >= 1 && k <= 4) { wc(0.55, 16.4); wc(0.55, 17.22); basin(3.66, 17.5); basin(3.66, 18.4); Q(M.wood, 0.25, 16.85, 1.4, 16.9, 0.15, 1.9); lamps[k].push([2.2, 17, 2.4]); }

  if (k >= 1 && k <= 3) {                                        // showrooms: handloom and brass, as an example tenant
    for (const y of [7.2, 9.4, 11.6]) shelf(0.24, y, 0.7, y + 2, 'e');
    for (const x of [4.6, 6.6]) shelf(x, 15, x + 1.9, 15.42, 's'); for (const x of [14.5, 16.6]) shelf(x, 15, x + 1.9, 15.42, 's');
    for (const [i, x] of [4, 8, 11.3, 17].entries()) for (const [j, y] of [8.6, 11.6].entries()) display(x, y, (i + j + k) % 2);
    for (const x of [8, 17]) display(x, 5.2, k % 2); counter(17.2, 2.4, 19.6, 3, 1); Q(M.gold, 17.2, 2.39, 19.6, 2.4, 0.3, 0.7); Q(M.screen, 18.2, 2.65, 18.65, 2.7, 0.95, 1.25);
    nila(6.4, 1.2, 1.5); nila(12.7, 1.2, 1.5); uruli(9.55, 5.2, 1.2); plant(19.8, 7.45, 1.8); plant(6, 14.4, 1.8);
    mural(5.44, 5.2, 1.7, 1.7, 0.95, 'x'); for (const [x, y] of [[4, 10], [8, 7], [8, 12.6], [12.5, 4], [12.5, 10], [17.5, 6], [17.5, 12]]) pendant(x, y, 2.35);
  }
  if (k === 1) { counter(10.02, 20, 12.78, 20.76, 1.1); chair(10.85, 21.45, 0, 1); chair(12.05, 21.45, 0, 1); Q(M.wood, 10.2, 15.88, 12.2, 16.56, 0.4, 0.5); nila(10, 19.66, 1.25); nila(12.8, 19.66, 1.25); uruli(11.4, 18.3, 1); chair(13.36, 18.82, 1, 0); chair(13.36, 20.02, 1, 0);
    for (const r of [[10.5, 21.1, 11.2, 21.8, 1.3], [11.7, 21.1, 12.4, 21.8, 1.3], [10.2, 15.88, 12.2, 16.56, 0.9], [13, 18.44, 13.74, 19.2, 1.4], [13, 19.64, 13.74, 20.4, 1.4], [9.62, 21.6, 10.22, 22.2, 1.5], [13.05, 21.3, 13.7, 21.9, 0.75], [9.65, 15.85, 10.3, 16.45, 0.9]]) solid(...r); }
  if (k === 2 || k === 3) { sofa(9.9, 21.5, 12, 22.4, 'n'); sofa(12.91, 18.05, 13.81, 20.15, 'e'); Q(M.wood, 10.4, 20.1, 11.7, 20.75, 0.36, 0.42); Q(M.dark, 10.5, 20.2, 11.6, 20.65, 0, 0.36); uruli(11.05, 20.42, 0.5, 0.42); solid(10.4, 20.1, 11.7, 20.75, 0.45); Q(M.red, 9.9, 19.3, 12.6, 21.5, 0.01, 0.022); Q(M.gold, 9.9, 19.3, 12.6, 19.42, 0.012, 0.024); Q(M.gold, 9.9, 21.38, 12.6, 21.5, 0.012, 0.024); plant(13.5, 21.3, 1.8); pendant(11.3, 20, 2.1); pendant(11.3, 17.5, 2.1); }

  if (k === 4) {
    for (const y of [1.35, 5.1, 7.5, 9.9, 12.3]) { table4(8.75, y); pendant(8.75, y, 1.95); } for (const y of [1.6, 4.3, 7.9, 10.6]) { table4(12.35, y); pendant(12.35, y, 1.95); }
    mural(7.21, 7.5, 1.6, 1.6, 1.15, 'x'); mural(7.21, 11.1, 1.6, 1.6, 1.15, 'x'); nila(11.9, 15.1, 1.4); plant(12.95, 14.7, 1.8); plant(8.6, 14.45, 1.7);
    for (const x of [2.1, 4.75]) {                                 // banquet: long sadya tables with banana leaves
      Q(M.wood, x - 0.42, 8.1, x + 0.42, 12.4, 0.71, 0.76); Q(M.linen, x - 0.13, 8.05, x + 0.13, 12.45, 0.758, 0.764); Q(M.gold, x - 0.13, 8.05, x - 0.09, 12.45, 0.76, 0.767); Q(M.gold, x + 0.09, 8.05, x + 0.13, 12.45, 0.76, 0.767);
      for (const y of [8.3, 10.25, 12.2]) Q(M.dark, x - 0.35, y - 0.04, x + 0.35, y + 0.04, 0, 0.71);
      for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const y = 8.4 + i * 0.62; chair(x + s * 0.6, y, s, 0); leafPlate(x + s * 0.28, y, false); }
      for (const y of [9.3, 11.2]) uruli(x, y, 0.32, 0.765); solid(x - 0.82, 8.05, x + 0.82, 12.45, 0.94); pendant(x, 9, 2.05); pendant(x, 11.5, 2.05);
    }
    nila(0.6, 6.95, 1.4); nila(0.6, 12.95, 1.4); mural(3.6, 13.18, 2, 1.7, 1, 'y'); plant(6.55, 12.4, 1.7); for (const [a, c] of [[7.45, 9.86], [10.38, 12.8]]) curtains(0.11, a, c, 1);
    sofa(5.5, 0.55, 6.25, 2.4, 'w'); uruli(5.85, 3.2, 0.7); mural(7.02, 5, 1.2, 1.2, 1.2, 'x'); pendant(6.2, 2.6, 2.2); lamps[4].push([4.8, 14.4, 2.4]);
    kitchen(17.1); Q(M.steel, 13.2, 15.85, 13.88, 16.75, 0, 1.95); solid(13.2, 15.85, 13.88, 16.75, 1.95);
  }

  if (k >= 5 && k <= 8) for (const r of [[0.35, 12.5, 1.2, 13.3, 1.45], [3.35, 12.8, 3.92, 13.35, 0.75], [0.45, 17.2, 2.35, 17.67, 2.1]]) solid(...r);   // armchair, plant and linen shelf: see rooms.js and spaces.js
  if (k >= 5 && k <= 8) {
    BEDS.forEach(([x0, y0, x1, y1, s], i) => {
      const h = s > 0 ? y1 : y0, f = s > 0 ? y0 : y1, mx = (x0 + x1) / 2, wall = h + s * 0.09;
      Q(M.dark, x0, y0, x1, y1, 0.08, 0.32); Q(M.linen, x0 + 0.03, y0 + 0.03, x1 - 0.03, y1 - 0.03, 0.32, 0.56); Q(M.gold, x0 + 0.02, f + s * 0.18, x1 - 0.02, f + s * 0.24, 0.561, 0.57); Q(M.red, x0 + 0.02, f + s * 0.26, x1 - 0.02, f + s * 0.56, 0.561, 0.572); Q(M.gold, x0 + 0.02, f + s * 0.58, x1 - 0.02, f + s * 0.64, 0.561, 0.57);
      Q(M.dark, x0, h - 0.05, x1, h + 0.05, 0, 1.05); Q(M.cane, x0 + 0.12, h - s * 0.065, x1 - 0.12, h - s * 0.05, 0.6, 0.97);
      for (const c of [x0 + 0.48, x1 - 0.48]) { Q(M.linen, c - 0.34, h - s * 0.55, c + 0.34, h - s * 0.12, 0.56, 0.69); Q(M.gold, c - 0.34, h - s * 0.55, c + 0.34, h - s * 0.5, 0.692, 0.696); }
      for (const c of [x0 - 0.3, x1 + 0.3]) { Q(M.wood, c - 0.22, h - s * 0.42, c + 0.22, h, 0, 0.48); C(M.brass, c, h - s * 0.21, 0.48, 0.72, 0.07, 0.02, 10); C(M.glow, c, h - s * 0.21, 0.72, 0.92, 0.13, 0.08, 12); solid(Math.min(c - 0.22, x1), Math.min(h, h - s * 0.42), c + 0.22, Math.max(h, h - s * 0.42), 0.6); }
      lamps[k].push([mx, h - s * 0.6, 1.5]); mural(mx, wall, 1.1, 0.8, 1.2, 'y'); solid(x0, y0, x1, y1, 1.05); Q(M.red, x0 - 0.1, f - s * 0.62, x1 + 0.1, f + s * 0.1, 0.018, 0.026); Q(M.gold, x0 - 0.1, f - s * 0.62, x1 + 0.1, f - s * 0.56, 0.02, 0.028);
    });
    const ward = (x0, y0, x1, y1, side) => {                       // teak wardrobe with brass handles
      Q(M.wood, x0, y0, x1, y1, 0, 2.15); const al = x1 - x0 > y1 - y0, n = Math.round((al ? x1 - x0 : y1 - y0) / 0.5), f = { n: y1, s: y0, e: x1 }[side];
      for (let i = 0; i <= n; i++) { const t = i / n; if (al) { const x = x0 + (x1 - x0) * t; Q(M.dark, x - 0.012, f - 0.012, x + 0.012, f + 0.012, 0.08, 2.1); if (i % 2) Q(M.brass, x - 0.05, f - 0.03, x + 0.05, f + 0.03, 1, 1.16); } else { const y = y0 + (y1 - y0) * t; Q(M.dark, f - 0.012, y - 0.012, f + 0.012, y + 0.012, 0.08, 2.1); if (i % 2) Q(M.brass, f - 0.03, y - 0.05, f + 0.03, y + 0.05, 1, 1.16); } }
      solid(x0, y0, x1, y1, 2.15);
    };
    ward(0.23, 13.6, 0.78, 15.2, 'e'); ward(4, 12.86, 5.5, 13.38, 's'); ward(4, 6.68, 5.5, 7.18, 'n'); ward(9.5, 17.24, 11.3, 17.74, 'n'); ward(8.9, 7.97, 10.6, 8.48, 's'); ward(8.9, 7.28, 10.6, 7.8, 'n'); ward(8.9, 0.24, 10.6, 0.76, 'n');
    k === 5 ? ward(9.6, 14.98, 11.3, 15.46, 's') : ward(8.56, 13.985, 9.1, 15.185, 'e');
    for (const [x, y] of [[2.4, 13.54], [2.1, 13.36], [2.1, 6.6], [12.3, 15.52], [12.3, 7.96], [12.3, 7.84], [12.3, 0.24]]) if (!(y === 15.52 && k > 5)) { Q(M.screen, x - 0.5, y - 0.02, x + 0.5, y + 0.02, 1.05, 1.62); const d = y === 13.36 || y === 15.52 || y === 7.84 ? -0.25 : 0.25; solid(x - 0.7, Math.min(y, y + d), x + 0.7, Math.max(y, y + d), 0.66); }
    for (const [x, y] of [[5.15, 16.76], [5.13, 10.55], [5.13, 9.49], [12.56, 17.69], [9.95, 12.19], [9.95, 11.25], [9.95, 4.49], [9.95, 3.66]]) wc(x, y);
    for (const [x, y] of [[4.55, 16.32], [4.38, 11.18], [4.38, 8.78], [11.81, 18.51], [8.85, 13.46], [8.85, 10], [8.85, 5.75], [8.85, 2.3]]) basin(x, y);
    for (const [a, c] of [[15.78, 16.99], [10.21, 13.22], [6.97, 9.37]]) curtains(0.11, a, c, 1); for (const [a, c] of [[0.64, 3.65], [4.33, 6.14], [8.31, 11.32], [12.02, 15.03], [20.56, 21.77]]) curtains(14.05, a, c, -1);
    if (k > 5) { sofa(10.3, 16.15, 12.4, 17.05, 'n'); Q(M.wood, 10.8, 15.3, 11.9, 15.75, 0.34, 0.4); Q(M.dark, 10.9, 15.38, 11.8, 15.67, 0, 0.34); uruli(11.35, 15.52, 0.35, 0.4); solid(10.8, 15.3, 11.9, 15.75, 0.45); }
    for (const y of [1.6, 5, 8.6, 12.2]) lamps[k].push([7.5, y, 2.4]); uruli(7.75, 18.6, 0.55); mural(6.63, 9.2, 1, 1, 1.15, 'x'); mural(8.42, 7.8 - 3, 1, 1, 1.15, 'x');
  }

  if (k === 9) {
    for (const [x, y] of TABLES) table4(x, y); for (const [x, y] of [[2.6, 9], [2.6, 13], [6.8, 8.6], [6.8, 12.4], [7.4, 3.5]]) pendant(x, y, 2.1);
    for (const y of [14.6, 13.1, 11.7, 10.2, 8.7]) plant(13.36, y, 1.9); for (const x of [10.5, 11.3, 12.1]) plant(x, 14.95, 1.3); sofa(10.05, 7.9, 12.15, 8.8, 's'); uruli(11.2, 11.4, 1.6); nila(9.8, 14.9, 1.3); nila(5.75, 3.6, 1.3); lamps[9].push([11.4, 11, 2]);
    wc(0.6, 17.75); basin(3.66, 19.1); basin(3.66, 20); kitchen(18.35);
    for (const x of [11.3, 12.6]) { Q(M.screen, x - 0.38, 1.1, x + 0.38, 2.9, 0.12, 0.24); for (const e of [-0.4, 0.34]) { Q(M.steel, x + e, 1.1, x + e + 0.06, 1.16, 0.12, 1.3); Q(M.steel, x + e, 1.1, x + e + 0.06, 1.75, 0.95, 1); } Q(M.screen, x - 0.3, 1.1, x + 0.3, 1.16, 1.3, 1.55); solid(x - 0.4, 1.1, x + 0.4, 2.9, 1.5); }
    Q(M.dark, 13.45, 3.6, 13.86, 5.8, 0.3, 0.9); for (let i = 0; i < 6; i++) Q(M.screen, 13.4, 3.75 + i * 0.35, 13.8, 3.9 + i * 0.35, 0.9, 1.05); solid(13.4, 3.6, 13.86, 5.8, 1.05); Q(M.red, 11, 5.4, 11.5, 6.7, 0.4, 0.5); Q(M.steel, 11.15, 5.5, 11.35, 6.6, 0, 0.4); solid(11, 5.4, 11.5, 6.7, 0.5); b.box(M.mirror, 9.47, 3.2, 9.5, 6.6, z + 0.4, z + 2.1);
    pendant(11.6, 2.4, 2.2); pendant(11.6, 5.4, 2.2);
  }
}

// parking bays on the plan: x, y, turn (cars stand nose to the wall or column), model, colour
const PARKED = [[3.25, 13.4, PI, 'creta', 0], [3.25, 10.65, PI, 'kylaq', 0], [3.25, 7.95, PI, 'swift', 0], [13.95, 8.55, 0, 'xuv3xo', 0], [14.05, 4.4, 0, 'baleno', 1], [14.05, 1.65, 0, 'nexon', 0], [22.55, 17.7, 0, 'thar', 1], [22.8, 13.8, 0, 'baleno', 0], [22.9, 11.1, 0, 'xuv3xo', 1], [23, 8.4, 0, 'kylaq', 1], [23.1, 4.6, 0, 'swift', 2], [23.4, 1.85, 0, 'nexon', 2], [11.85, 19, PI / 2, 'thar', 0], [7.02, 3.05, -PI / 2, 'baleno', 2], [9.75, 3.05, -PI / 2, 'kylaq', 2]];
// from the plan: x0, y0, x1, y1, side the pillows are on
export const BEDS = [[1.44, 14.94, 3.28, 16.82, 1], [1.16, 10.22, 3, 12.24, -1], [1.16, 7.73, 3, 9.77, 1], [10.09, 20.27, 11.92, 22.34, 1], [11.38, 11.96, 13.21, 13.98, -1], [11.38, 9.54, 13.21, 11.58, 1], [11.38, 4.25, 13.21, 6.25, -1], [11.38, 1.83, 13.21, 3.85, 1]];
export const TABLES = [[1.58, 15.88], [1.58, 13.92], [3.67, 13.92], [5.79, 13.54], [8.8, 13.81], [1.58, 11.92], [3.67, 11.92], [5.79, 11.57], [1.58, 9.83], [3.67, 9.83], [8.8, 10], [1.58, 7.76], [3.67, 7.76], [5.79, 7.76], [8.4, 7.9], [8.33, 5.65]];

export function palms(b) {                                        // coconut palms around the plot
  for (const [i, [x, y, h]] of [[-9.5, 6, 9], [-8.5, 15, 10.5], [-7, 25, 9.5], [-1, 32, 11], [8, 34, 9], [15, 32, 10.5], [23, 28, 9.5], [30, 23, 10], [-12, -2, 8.5]].entries()) {
    const a = i * 1.7, n = 7; let px = x, py = y;
    for (let j = 0; j < n; j++) { const t = (j + 1) / n, qx = x + Math.cos(a) * 1.1 * t * t, qy = y + Math.sin(a) * 1.1 * t * t; b.slope(M.trunk, [px, py, (h * j) / n], [qx, qy, h * t + 0.04], 0.3 - t * 0.12); px = qx; py = qy; }
    for (let j = 0; j < 14; j++) b.frond(M.leaf, px, py, h, j * 2.4 + i, 2.6 + (j % 3) * 0.35, 0.9 - (j % 4) * 0.5);
    for (let j = 0; j < 5; j++) b.add(M.clayPot, new THREE.IcosahedronGeometry(0.15, 1).translate(px + Math.cos(j * 1.26) * 0.25, h - 0.25, -(py + Math.sin(j * 1.26) * 0.25)));
  }
}
