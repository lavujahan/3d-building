// Every furnished floor in full detail. Positions match interior.js, which keeps the simple version for whole-building views.
import * as THREE from 'three';
import { M } from './materials.js';
import { kit, ROOMS } from './rooms.js';
import * as P from './parts.js';
import { BEDS, TABLES } from './interior.js';
const { facing } = P;

const inR = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [d, e] = r[j]; if (b > y !== e > y && x < ((d - a) * (y - b)) / (e - b) + a) c = !c; } return c; };
function site(f) {                                                // wall lookups for one floor
  const ps = [...f.walls, ...f.wallsOut, ...f.cols].map((p) => { const xs = p[0].map((q) => q[0]), ys = p[0].map((q) => q[1]); return { p, b: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }; });
  const solid = (x, y) => ps.some(({ p: [e, ...h], b }) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] && inR(x, y, e) && !h.some((q) => inR(x, y, q)));
  const reach = (x, y, dx, dy, far) => { if (solid(x, y)) return null; for (let t = 0.04; t <= far; t += 0.04) if (solid(x + dx * t, y + dy * t)) { let u = t - 0.04; while (!solid(x + dx * u, y + dy * u)) u += 0.004; return u; } return null; };
  return { solid, reach };
}
function floorKit(f) {
  const k = kit(), { solid, reach } = site(f), H = f.height - 0.15; Object.assign(k, { lamps: [], zones: [], H, reach });
  k.floorOf = (m, x0, y0, x1, y1, z = 0.012) => k.b.box(m, x0, y0, x1, y1, 0, z);
  k.corner = (m) => k.b.poly(m, [[[[0.22, 18.18], [3.9, 18.18], [3.9, 22.15]]]], 0, 0.012);      // the slanted rear corner
  k.wood = (x0, y0, x1, y1) => k.planks(x0, y0, y1, () => x1);
  // follows the real walls around a rectangle, leaving gaps at doors and windows
  k.trim = ([x0, y0, x1, y1], { tile, skirt = !tile, cornice = !tile } = {}) => {
    const run = (n0, n1, probe, emit) => { let s = null; for (let a = n0 + 0.02; a <= n1 + 0.021; a += 0.04) { const v = a > n1 ? null : probe(a); if (s && (v === null || Math.abs(v - s.v) > 0.012)) { if (a - s.a > 0.14) emit(s.a - 0.02, a - 0.02, s.v); s = null; } if (v !== null && !s) s = { a, v }; } };
    const strip = (m, z0, z1, t, bin) => (a, c, v, al, sg) => (bin ?? k.b).box(m, al ? a : Math.min(v, v + sg * t), al ? Math.min(v, v + sg * t) : a, al ? c : Math.max(v, v + sg * t), al ? Math.max(v, v + sg * t) : c, z0, z1);
    const jobs = []; if (skirt) jobs.push(strip(M.dark, 0, 0.11, 0.014)); if (cornice) jobs.push(strip(M.dark, H - 0.09, H, 0.05, k.top)); if (tile) jobs.push(strip(M.wallTile, 0, tile, 0.01), strip(M.granite, tile, tile + 0.03, 0.016));
    const I = 0.3, F = 0.62, all = (al, sg) => (a, c, v) => jobs.forEach((j) => j(a, c, v, al, sg)), get = (x, y, dx, dy) => { const t = reach(x, y, dx, dy, F); return t === null ? null : (dx ? x + dx * t : y + dy * t); };
    run(x0, x1, (a) => get(a, y0 + I, 0, -1), all(true, 1)); run(x0, x1, (a) => get(a, y1 - I, 0, 1), all(true, -1)); run(y0, y1, (a) => get(x0 + I, a, -1, 0), all(false, 1)); run(y0, y1, (a) => get(x1 - I, a, 1, 0), all(false, -1));
  };
  k.hang = (part, x, y, dx, dy, z = 0, far = 1.5) => { const t = reach(x, y, dx, dy, far); if (t !== null) k.place(part, x + dx * t, y + dy * t, z, facing(-dx, -dy)); return t !== null; };   // fixes a piece to the wall in that direction
  k.sconce = (x, y, dx, dy, z = 1.75) => { const t = reach(x, y, dx, dy, 1.6); if (t === null) return; k.place(P.sconce(), x + dx * t, y + dy * t, z, facing(-dx, -dy)); k.lamps.push([x + dx * (t - 0.14), y + dy * (t - 0.14), z + 0.16, 0.45]); };
  k.pendant = (x, y, z, cane = false, i = 1.1) => { k.place(P.pendant(k.H - z, cane), x, y, z); k.lamps.push([x, y, z - 0.03, i]); };
  k.beams = ([x0, y0, x1, y1], step, along = 'x', h = 0.17) => k.into(k.top, () => { const a0 = along === 'x' ? y0 : x0, a1 = along === 'x' ? y1 : x1, n = Math.max(1, Math.round((a1 - a0) / step)); for (let i = 0; i <= n; i++) { const a = Math.min(Math.max(a0 + ((a1 - a0) * i) / n, a0 + 0.06), a1 - 0.06); along === 'x' ? k.box(M.dark, x0, a - 0.06, x1, a + 0.06, k.H - h, k.H, 0.01) : k.box(M.dark, a - 0.06, y0, a + 0.06, y1, k.H - h, k.H, 0.01); } });
  k.window = (x, s, a, c, sill, head) => {                         // heavy kasavu cloth at the sides, sheer across, brass rail; s: side the room is on
    const e = Math.min(0.5, (c - a) * 0.22); k.curtain(x, s, a - 0.08, a + e, 0.03, head + 0.03, M.linen, 0.095, 0.036); k.curtain(x, s, c - e, c + 0.08, 0.03, head + 0.03, M.linen, 0.095, 0.036); k.curtain(x - s * 0.02, s, a + e, c - e, sill < 0.1 ? 0.03 : sill - 0.03, head + 0.01, M.sheer, 0.13, 0.009);
    k.put(M.brass, new THREE.CylinderGeometry(0.014, 0.014, c - a + 0.3, 14).rotateX(Math.PI / 2), x + s * 0.13, (a + c) / 2, head + 0.045); for (const y of [a - 0.17, c + 0.17]) k.put(M.brass, new THREE.SphereGeometry(0.027, 14, 10), x + s * 0.13, y, head + 0.045);
  };
  for (const [hx, hy, cx, cy, , , t, h] of f.doors) {               // teak linings around every doorway
    const L = Math.hypot(cx - hx, cy - hy), ux = (cx - hx) / L, uy = (cy - hy) / L, d = t / 2 + 0.018, p = (x, y) => k.b.box(M.dark, x - Math.abs(uy) * d - Math.abs(ux) * 0.022, y - Math.abs(ux) * d - Math.abs(uy) * 0.022, x + Math.abs(uy) * d + Math.abs(ux) * 0.022, y + Math.abs(ux) * d + Math.abs(uy) * 0.022, 0, h + 0.045);
    p(hx, hy); if (!f.doors.some((o) => o[0] !== hx && o[2] === cx && o[3] === cy || o[1] !== hy && o[2] === cx && o[3] === cy)) p(cx, cy);   // double doors have no middle post
    k.b.box(M.dark, Math.min(hx, cx) - Math.abs(uy) * d, Math.min(hy, cy) - Math.abs(ux) * d, Math.max(hx, cx) + Math.abs(uy) * d, Math.max(hy, cy) + Math.abs(ux) * d, h, h + 0.045);
  }
  return k;
}
const kitchen = (k, right0, shelfY = (right0 + 21.3) / 2) => {
  const z = 0.9, { place, model } = k; place(P.steelBench(2.55, 0.58, true), 10.825, 22.17); place(P.steelBench(+(21.3 - right0).toFixed(2), 0.54, true), 13.54, (right0 + 21.3) / 2, 0, facing(-1, 0)); place(P.steelBench(2.4, 1.1, false), 11.55, 19.4, 0, facing(1, 0));
  place(P.sink(), 10.1, 22.12, z); place(P.sink(), 11.3, 22.12, z); for (const y of [18.75, 19.5]) for (const s of [-1, 1]) place(P.hob(), 11.55 + s * 0.27, y, z, facing(s, 0)); place(P.hood(2.0, 1.2, k.H - 2.05), 11.55, 19.12, 2.05, Math.PI / 2);
  model('brass_pot_01', 11.25, 18.6, z + 0.07, 0, 0.95); model('brass_pot_02', 11.85, 18.9, z + 0.07, 0, 1); model('brass_pan_01', 11.3, 19.35, z + 0.07, 1.2, 1); model('brass_pot_01', 11.82, 19.65, z + 0.07, 1, 0.8); model('wooden_bowl_01', 11.4, 20.3, z, 0, 1); model('wicker_basket_01', 11.8, 20.3, z, 0.4, 1);
  k.box(M.wood, 13.36, right0 + 0.5, 13.66, right0 + 0.95, z, z + 0.03, 0.01); model('brass_pot_02', 13.52, right0 + 1.4, z, 0, 1); model('wooden_bowl_01', 13.5, right0 + 1.9, z, 1, 0.9); k.hang(P.potShelf(1.6), 13.2, shelfY, 1, 0, 1.45);
  k.lamps.push([10.8, 20.9, 2.35, 1.2], [11.55, 19.1, 2.0, 0.9], [12.8, 20.4, 2.35, 1], [11.5, 17.2, 2.35, 1.1]); for (const [x, y] of [[10.8, 20.9], [12.8, 20.4], [11.5, 17.2]]) k.into(k.top, () => { k.lathe(M.brass, x, y, k.H - 0.1, [[0.12, 0], [0.13, 0.03], [0.05, 0.1]], 24); k.put(M.glow, new THREE.SphereGeometry(0.07, 14, 10), x, y, k.H - 0.1); });
};
const washroom = (k) => {                                         // shared toilets beside the stair
  k.floorOf(M.slate, 0.2, 15.6, 3.9, 18.2); k.corner(M.slate); k.trim([0.2, 15.65, 3.9, 18.15], { tile: 2.1 }); k.b.box(M.wood, 0.25, 16.85, 1.4, 16.9, 0.15, 1.95); k.box(M.dark, 1.38, 16.835, 1.43, 16.915, 0, 1.98);
  for (const y of [16.4, 17.22]) k.place(P.toilet(), 0.51, y, 0.012, facing(1, 0)); for (const y of [17.5, 18.4]) k.place(P.basin(), 3.59, y, 0.012, facing(-1, 0)); k.lamps.push([2.2, 16.9, 2.4, 0.9]); k.zones.push([0.2, 15.6, 3.9, 20]);
};

function shop(f, ground) {                                        // handloom and brass showroom, an example tenant
  const k = floorKit(f), { place, H } = k; k.floorOf(M.fStone, 5.38, 0.2, 20.65, 15.5); k.floorOf(M.fStone, 0.2, 6.6, 5.38, 15.5); washroom(k);
  for (const r of [[0.2, 6.6, 20.65, 15.4], [5.38, 0.2, 20.65, 6.6]]) k.trim(r); k.beams([5.4, 0.2, 20.6, 6.6], 2.1); k.beams([0.2, 6.6, 20.6, 15.4], 2.2);
  for (const [i, y] of [8.2, 10.4, 12.6].entries()) place(P.shelf(1.96, i), 0.24, y, 0.012, facing(1, 0)); for (const [i, x] of [5.55, 7.55, 15.45, 17.55].entries()) place(P.shelf(1.9, i + 3), x, 15.42, 0.012, 0);
  for (const [i, x] of [4, 8, 11.3, 17].entries()) for (const [j, y] of [8.6, 11.6].entries()) { place(P.rug(2.5, 1.5, (i + j) % 2 ? 'indigo' : 'cover'), x, y, 0.012); place(P.display((i + j) % 2), x, y, 0.02, (i % 2) * Math.PI); }
  for (const x of [8, 17]) place(P.display(ground ? 1 : 0), x, 5.2, 0.012); place(P.counter(2.4, 0.6, 1), 18.4, 2.7, 0.012, facing(0, 1)); k.box(M.screen, 18.2, 2.55, 18.6, 2.57, 1.08, 1.34, 0.006); k.box(M.rubber, 18.36, 2.52, 18.44, 2.6, 1.01, 1.12, 0.006); k.model('brass_vase_01', 17.5, 2.7, 1.01, 0, 0.7); k.model('chinese_armchair', 18.4, 1.75, 0.012, facing(0, 1), 0.85);
  place(P.lampStand(1.5), 6.4, 1.2, 0.012); place(P.lampStand(1.5), 12.7, 1.2, 0.012); place(P.bigUruli(1.15), 9.55, 5.2, 0.012); place(P.plant(1), 19.8, 7.45, 0.012); place(P.plant(2), 6, 14.4, 0.012);
  k.hang(P.sariRail(1.7, 1), 6, 5.4, -1, 0); k.hang(P.sariRail(2.1, 2), 10.9, 14.9, 0, 1); k.hang(P.sariRail(1.7, 4), 2, 7, 0, -1); k.hang(P.mural(1.2), 0.9, 14.6, -1, 0, 1.1); k.hang(P.sariRail(1.3, 0), 20, 6.6, 1, 0);
  for (const [x, y] of [[4, 10.1], [8, 7], [8, 12.6], [12.5, 4], [11.3, 10.1], [17, 6.6], [17, 10.1], [14.2, 12.8]]) k.pendant(x, y, ground ? 2.7 : 2.3, false, 1.5); k.lamps.push([9, 2, H - 0.4, 1.3], [18.2, 2.6, H - 0.4, 1.3], [2.6, 13, H - 0.4, 1]);
  k.zones.push([0.2, 6.6, 9.5, 15.4], [9.5, 6.6, 20.6, 15.4], [5.4, 0.2, 12.5, 6.6], [12.5, 0.2, 20.6, 6.6]);
  if (ground) { place(ROOMS.reception(), 0, 0); k.lamps.push(...ROOMS.reception().lamps); k.floorOf(M.oxide, 4.3, 15.6, 7.1, 16.7); k.sconce(5.6, 16.1, 0, 1); }
  else {
    k.floorOf(M.oxide, 9.45, 15.5, 13.95, 22.5); k.floorOf(M.oxide, 4.3, 15.6, 9.45, 20.3); k.trim([9.45, 15.7, 13.9, 22.45]); k.beams([9.45, 15.7, 13.9, 22.4], 1.6); k.b.box(M.athan, 10.0, 18.4, 12.8, 21.2, 0.012, 0.018); for (const [a, c, d, e] of [[9.9, 18.3, 12.9, 18.4], [9.9, 21.2, 12.9, 21.3], [9.9, 18.4, 10, 21.2], [12.8, 18.4, 12.9, 21.2]]) k.b.box(M.granite, a, c, d, e, 0.012, 0.0185);
    place(P.divan('cover', 'indigo'), 10.95, 21.95, 0.018); place(P.divan('forest', 'cover'), 13.36, 19.1, 0.018, facing(-1, 0)); place(P.teaTable(), 11.05, 20.42, 0.018); place(P.plant(3), 13.45, 21.35, 0.012); k.hang(P.mural(1.2), 11, 22, 0, 1, 1.2); k.pendant(11.05, 20.4, 2.0, true); k.pendant(11.3, 17.3, 2.1, true); k.sconce(13.2, 16.6, 1, 0); k.zones.push([9.45, 15.6, 13.9, 22.5]);
  }
  return { ...k, box: [0.12, 0.12, 0.1, 20.72, 22.58, H - 0.12] };
}

function dining(f) {
  const k = floorKit(f), { place, H } = k; washroom(k);
  k.floorOf(M.oxide, 7.2, 0.2, 13.95, 15.5); for (const [a, c, d, e] of [[7.5, 0.5, 13.65, 0.6], [7.5, 15.1, 13.65, 15.2], [7.5, 0.6, 7.6, 15.1], [13.55, 0.6, 13.65, 15.1]]) k.b.box(M.granite, a, c, d, e, 0.01, 0.0135); k.wood(0.2, 6.65, 7.05, 13.3); k.floorOf(M.check, 5.4, 0.2, 7.05, 6.5); k.floorOf(M.check, 2.75, 13.45, 7.2, 15.5); k.floorOf(M.slate, 0.2, 13.5, 2.6, 15.6); k.floorOf(M.slate, 9.45, 15.7, 13.9, 22.5); k.floorOf(M.check, 4.3, 15.6, 9.3, 20.3);
  k.trim([7.2, 0.25, 13.95, 15.4]); k.trim([0.2, 6.65, 7.0, 13.25]); k.trim([5.4, 0.25, 7.0, 6.4]); k.trim([9.45, 15.75, 13.9, 22.45], { tile: 2.0 }); k.beams([7.2, 0.25, 13.95, 15.4], 1.5); k.beams([0.2, 6.65, 7.0, 13.25], 1.3); k.beams([5.4, 0.25, 7, 6.4], 1.5);
  for (const [x, ys] of [[8.75, [1.35, 5.1, 7.5, 9.9, 12.3]], [12.35, [1.6, 4.3, 7.9, 10.6]]]) for (const y of ys) { place(P.table4(), x, y, 0.012); k.pendant(x, y, 1.85, true, 0.95); }
  k.hang(P.mural(1.3), 7.7, 7.5, -1, 0, 1.1); k.hang(P.mural(1.3), 7.7, 11.1, -1, 0, 1.1); k.hang(P.cloths('forest'), 7.7, 5.1, -1, 0, 1.2); place(P.lampStand(1.4), 11.9, 15.1, 0.012); place(P.plant(1), 12.95, 14.7, 0.012); place(P.plant(2), 8.6, 14.45, 0.012);
  for (const x of [2.1, 4.75]) { place(P.sadyaTable(), x, 10.25, 0.018); k.pendant(x, 9, 1.95, false, 1.1); k.pendant(x, 11.5, 1.95, false, 1.1); } place(P.lampStand(1.4), 0.6, 6.95, 0.018); place(P.lampStand(1.4), 0.6, 12.95, 0.018); k.hang(P.mural(1.6), 3.6, 12.9, 0, 1, 1.0); k.hang(P.sariRail(1.7, 3), 2, 7, 0, -1); place(P.plant(3), 6.55, 12.4, 0.018); k.sconce(6.5, 9, 1, 0); k.sconce(6.5, 11.5, 1, 0);
  for (const [a, c] of [[7.454, 9.876], [10.384, 12.806]]) k.window(0.11, 1, a, c, 0, 2.95);
  for (const y of [0.95, 2.0]) k.model('chinese_armchair', 5.88, y, 0.012, facing(1, 0), 0.85); k.model('brass_vase_03', 5.75, 1.47, 0.012, 0, 2.2); place(P.bigUruli(0.65), 5.85, 3.2, 0.012); k.hang(P.cloths('cover'), 6.5, 5, 1, 0, 1.2); k.pendant(6.2, 2.6, 2.1, false, 1.3); k.sconce(4.8, 14.5, 0, 1); k.lamps.push([4.8, 14.4, 2.6, 0.8], [6.4, 17.3, 2.6, 0.8]);
  kitchen(k, 17.1, 18.8); place(P.fridge(), 13.52, 16.3, 0.012, facing(-1, 0));
  k.zones.push([7.2, 0.2, 13.95, 7.5], [7.2, 7.5, 13.95, 15.5], [0.2, 6.6, 7.05, 13.3], [5.4, 0.2, 7.1, 6.5], [9.45, 15.7, 13.9, 22.4], [2.7, 13.4, 9.3, 20]); return { ...k, box: [0.12, 0.12, 0.1, 14.02, 22.58, H - 0.12] };
}

const COVERS = ['cover', 'cover', 'indigo', 'forest', 'indigo', 'cover', 'forest', 'indigo'];
function hotel(f, lounge) {
  const k = floorKit(f), { place, H, reach } = k, z = 0.018, hall = (...r) => k.floorOf(M.check, ...r);
  k.wood(0.2, 6.6, 6.45, 9.98); k.wood(0.2, 13.47, 6.45, 17.1); k.wood(8.55, 0.2, 13.95, lounge ? 17.12 : 15.6); k.wood(9.45, 17.2, 13.92, 22.5); if (!lounge) hall(8.45, 15.65, 13.95, 17.12, 0.02);
  hall(6.55, 0.2, 8.5, 17.1); hall(5.4, 0.2, 6.55, 6.45); hall(7.1, 17.1, 9.32, 20.2); hall(4.2, 17.15, 7.1, 18.25); hall(0.2, 17.2, 4.2, 18.2); k.corner(M.check);
  const baths = [[4.2, 15.6, 6.45, 17.1], [4.05, 10.05, 6.45, 11.7], [4.05, 8.25, 6.45, 9.9], [11.5, 17.2, 13.9, 18.98], [8.55, 11.8, 10.5, 13.8], [8.55, 9.7, 10.5, 11.7], [8.55, 4.05, 10.5, 6.05], [8.55, 1.97, 10.5, 4]];
  baths.forEach((r) => { k.floorOf(M.slate, ...r, 0.022); k.trim(r, { tile: 2.1 }); });
  for (const r of [[0.2, 13.5, 4.0, 17.05], [4.0, 13.5, 6.45, 15.4], [0.2, 6.6, 3.95, 9.9], [3.95, 6.6, 6.45, 8.1], [9.45, 19.15, 13.95, 22.45], [9.45, 17.2, 11.35, 19.15], [10.6, 11.85, 13.95, lounge ? 17.05 : 15.45], [8.55, 13.95, 10.6, lounge ? 17.05 : 15.45], [10.6, 8.0, 13.95, 11.65], [8.55, 8.0, 10.6, 9.55], [10.6, 4.05, 13.95, 7.8], [8.55, 6.2, 10.6, 7.8], [10.6, 0.25, 13.95, 3.95], [8.55, 0.25, 10.6, 1.85], [6.6, 0.25, 8.4, 17.05], [5.4, 0.25, 6.6, 6.4]]) k.trim(r);
  // bedrooms; Room 2 is the hand-finished one in rooms.js
  place(ROOMS.hotel(), 0, 0); k.lamps.push(...ROOMS.hotel().lamps);
  BEDS.forEach(([x0, y0, x1, y1, s], i) => {
    if (i === 1) return; const mx = (x0 + x1) / 2, h = s > 0 ? y1 : y0, t = s > 0 ? Math.PI : 0, cloth = COVERS[i];
    place(P.bed(cloth), mx, h, z, t); for (const e of [-1, 1]) { const cx = e < 0 ? x0 - 0.3 : x1 + 0.3; place(P.bedside(e * s), cx, h - s * 0.18, z, s > 0 ? 0 : Math.PI); k.lamps.push([cx - e * 0.06, h - s * 0.2, 0.98, 0.55]); }
    k.hang(P.cloths(cloth), mx, h - s * 0.3, 0, s, 1.62, 1); const foot = h - s * 2.08; place(P.rug(2.3, 0.85, cloth), mx, foot - s * 0.42, z); place(P.fan(), mx, h - s * 1.5, H);
  });
  const ward = (x0, y0, x1, y1, side) => { if (side === 'n') place(P.wardrobe(x1 - x0), (x0 + x1) / 2, y0, z, Math.PI); else if (side === 's') place(P.wardrobe(x1 - x0), (x0 + x1) / 2, y1, z, 0); else place(P.wardrobe(y1 - y0), x0, (y0 + y1) / 2, z, facing(1, 0)); };
  ward(0.23, 13.6, 0.78, 15.2, 'e'); ward(4, 6.66, 5.5, 7.18, 'n'); ward(9.5, 17.22, 11.3, 17.74, 'n'); ward(8.9, 7.96, 10.6, 8.5, 'n'); ward(8.9, 7.28, 10.6, 7.8, 's'); ward(8.9, 0.24, 10.6, 0.76, 'n'); lounge ? ward(8.56, 13.985, 9.1, 15.185, 'e') : ward(9.6, 14.94, 11.3, 15.46, 's');
  for (const [x, y, dy] of [[2.4, 13.9, -1], [2.1, 7, -1], [12.3, 15.2, 1], [12.3, 8.3, -1], [12.3, 7.5, 1], [12.3, 0.6, -1]]) if (!(lounge && y === 15.2)) k.hang(P.television(), x, y, 0, dy, z, 1);
  for (const [i, [x, y, d]] of [[5.15, 16.76, 1], [5.13, 10.55, -1], [5.13, 9.49, 1], [12.56, 17.69, -1], [9.95, 12.19, -1], [9.95, 11.25, 1], [9.95, 4.49, -1], [9.95, 3.66, 1]].entries()) {      // d: side the toilet's wall is on
    const t = reach(x, y, 0, d, 0.9) ?? 0.32; place(P.toilet(), x, y + d * (t - 0.31), 0.022, facing(0, -d)); k.hang(P.shower(), i < 3 ? 6.02 : i === 3 ? 13.45 : 9.05, y, 0, d, 0, 0.9); k.lamps.push([baths[i][0] + (baths[i][2] - baths[i][0]) / 2, (baths[i][1] + baths[i][3]) / 2, 2.3, 0.75]);
  }
  for (const [x, y] of [[4.55, 16.32], [4.38, 11.18], [4.38, 8.78], [11.81, 18.51], [8.85, 13.46], [8.85, 10], [8.85, 5.75], [8.85, 2.3]]) { const t = reach(x, y, -1, 0, 0.8) ?? 0.32; place(P.basin(), x - t + 0.312, y, 0.022, facing(1, 0)); }
  for (const [i, r] of baths.entries()) k.hang(P.towels(), r[2] - 0.4, i < 3 ? (r[1] + r[3]) / 2 : r[1] + (i === 3 ? 1.35 : 1.0), 1, 0, 0, 0.8);
  for (const [a, c] of [[15.774, 16.996], [6.954, 9.376]]) k.window(0.11, 1, a, c, 0.6, 2.55); for (const [a, c] of [[0.634, 3.656], [4.32, 6.146], [8.304, 11.326], [12.014, 15.036], [20.55, 21.776]]) k.window(14.05, -1, a, c, 0.6, 2.55);
  k.lamps.push([5.2, 14.5, 2.6, 0.9], [5.2, 7.5, 2.6, 0.9], [10.6, 18.5, 2.6, 0.9], [9.6, 14.7, 2.6, 0.9], [9.6, 8.8, 2.6, 0.9], [9.6, 7, 2.6, 0.9], [9.6, 1.1, 2.6, 0.9]);
  if (lounge) { place(P.divan('indigo', 'cover'), 11.35, 16.6, z); place(P.teaTable(), 11.35, 15.52, z); k.pendant(11.35, 15.6, 2.0, true, 1); k.window(14.05, -1, 15.673, 16.886, 0.6, 2.55); }
  // passage
  for (const y of [1.6, 5, 8.6, 12.2, 15.2]) { k.sconce(7.5, y, 1, 0); k.sconce(7.5, y + 0.9, -1, 0); } for (const y of [3, 6.8, 10.4, 13.8]) k.lamps.push([7.5, y, 2.7, 0.55]); place(P.bigUruli(0.55), 7.75, 18.6, 0.012); k.hang(P.mural(0.9), 7.4, 9.2, -1, 0, 1.15); k.hang(P.cloths('cover'), 7.6, 4.0, 1, 0, 1.25); k.hang(P.cloths('indigo'), 7.6, 11.0, 1, 0, 1.25); k.lamps.push([8, 18.6, 2.6, 0.9], [5.6, 17.7, 2.6, 0.7], [2.4, 17.9, 2.5, 0.8]);
  place(P.shelf(1.9, 2), 1.4, 17.22, 0.012, Math.PI);             // linen store
  k.zones.push([0.2, 13.45, 6.5, 17.1], [0.2, 10, 6.5, 13.4], [0.2, 6.6, 6.5, 9.9], [9.45, 17.2, 13.9, 22.5], [10.5, 11.8, 13.95, lounge ? 17.1 : 15.5], [10.5, 8, 13.95, 11.7], [10.5, 4.05, 13.95, 7.85], [10.5, 0.2, 13.95, 3.95], [6.6, 0.2, 8.45, 8.5], [6.6, 8.5, 8.45, 17.1], [4.2, 17.15, 9.3, 20.2], ...baths.slice(3)); return { ...k, box: [0.12, 0.12, 0.1, 14.02, 22.58, H - 0.12] };
}

function terrace(f) {
  const k = floorKit(f), { place, H } = k; k.floorOf(M.fTerra, 0.25, 6.65, 9.45, 17.05); k.floorOf(M.fTerra, 5.4, 0.2, 9.3, 6.65); k.wood(9.45, 0.2, 13.9, 7.28); k.b.box(M.soil, 9.45, 7.4, 13.9, 15.25, 0, 0.012); k.b.box(M.grass, 9.45, 7.4, 13.9, 15.25, 0.012, 0.03); P.lawn(k, 9.5, 7.45, 13.85, 15.2, 0.028, 26000); k.floorOf(M.slate, 9.45, 15.55, 13.9, 22.5); k.floorOf(M.slate, 0.25, 17.2, 3.9, 18.2); k.corner(M.slate); k.floorOf(M.fTerra, 4.2, 17.2, 9.3, 20.3);
  k.trim([9.45, 0.25, 13.9, 7.25]); k.trim([9.45, 15.6, 13.9, 22.45], { tile: 2.0 }); k.trim([0.25, 17.2, 3.9, 18.15], { tile: 2.0 }); k.H = 2.45; k.beams([0.25, 6.7, 9.3, 17.0], 1.5, 'x', 0.12);      // under the tiled canopy
  for (const [x, y] of TABLES) place(P.table4(), x, y, 0.012); for (const [x, y] of [[2.6, 9], [2.6, 13], [6.8, 8.6], [6.8, 12.4], [4.8, 15.4]]) k.pendant(x, y, 1.95, true, 1.3); k.H = H; k.place(P.lampStand(1.3), 5.75, 3.6, 0.012); k.lamps.push([7.4, 3.5, 2.0, 1.1]);
  for (const [i, y] of [14.6, 13.1, 11.7, 10.2, 8.7].entries()) place(P.plant((i % 3) + 1), 13.36, y, 0.02); for (const x of [10.5, 11.3, 12.1]) place(P.plant(0), x, 14.95, 0.02); place(P.divan('forest', 'turmeric'), 11.1, 8.35, 0.02, Math.PI); place(P.bigUruli(1.55), 11.2, 11.4, 0.02); place(P.lampStand(1.3), 9.8, 14.9, 0.02); for (let i = 0; i < 6; i++) k.box(M.fTerra, 9.55 + (i % 2) * 0.12, 8.2 + i * 1.0, 10.0 + (i % 2) * 0.12, 8.75 + i * 1.0, 0.02, 0.05, 0.02); k.lamps.push([11.2, 11.2, 1.6, 0.9]);
  place(P.toilet(), 0.6, 17.75, 0.012, facing(1, 0)); for (const y of [19.1, 20]) place(P.basin(), 3.59, y, 0.012, facing(-1, 0)); kitchen(k, 18.35); k.lamps.push([2.2, 17.8, 2.3, 0.8], [7, 18.4, 2.5, 0.8]);
  for (const x of [11.3, 12.6]) place(P.treadmill(), x, 2.0, 0.018); place(P.dumbbells(), 13.62, 4.7, 0.018, facing(-1, 0)); place(P.bench(), 11.25, 6.05, 0.018); k.box(M.silver, 9.455, 3.2, 9.468, 6.6, 0.3, 2.1, 0.002); k.frame(M.dark, 9.47, 3.16, 9.47, 6.64, 0.26, 2.14, 0.05); k.pendant(11.6, 2.4, 2.2, false, 1.4); k.pendant(11.6, 5.4, 2.2, false, 1.4);
  k.zones.push([0.25, 6.65, 5, 17], [5, 6.65, 9.3, 17], [5.4, 0.2, 9.3, 6.6], [9.45, 0.2, 13.9, 7.3], [9.45, 7.4, 13.9, 15.25], [9.45, 15.6, 13.9, 22.4]); return { ...k, box: [0.12, 0.12, 0.1, 14.02, 22.58, H - 0.12] };
}

// floors with the same plan share one set of furniture and one light calculation
export const SPACE = [null, 'shop1', 'shop2', 'shop2', 'dine', 'hotel5', 'hotel6', 'hotel6', 'hotel6', 'terrace'];
export const SPACES = { shop1: [1, (f) => shop(f, true)], shop2: [2, (f) => shop(f, false)], dine: [4, dining], hotel5: [5, (f) => hotel(f, false)], hotel6: [6, (f) => hotel(f, true)], terrace: [9, terrace] };
