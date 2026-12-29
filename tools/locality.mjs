// Turns the open building outlines and tree heights in tools/data into src/locality.json, in the building's own plan metres.
//   node tools/open-buildings.mjs && python tools/tree-heights.py && node tools/locality.mjs
// The outlines and tree heights come from satellite pictures and sit a few metres off the OpenStreetMap roads, so both are moved to match the roads first.
import fs from 'node:fs';
const read = (f) => fs.readFileSync(new URL(f, import.meta.url)), raw = JSON.parse(read('./data/buildings.json')), J = JSON.parse(read('./data/chm.json')), C = read('./data/chm.bin'), map = JSON.parse(read('../src/surroundings.json')), plot = JSON.parse(read('../src/building.json')).site.plot[0];
const LAT = map.lat, LON = map.lon, R = 650, KX = 111320 * Math.cos((LAT * Math.PI) / 180), KY = 110574, AT = [11, -5.9], u = (() => { const a = [-231.4, 43.9], l = Math.hypot(...a); return [a[0] / l, a[1] / l]; })(), v = [-u[1], u[0]];
const plan = (e, n) => [e * u[0] + n * u[1] + AT[0], e * v[0] + n * v[1] + AT[1]], un = ([x, y]) => { const a = x - AT[0], b = y - AT[1]; return [a * u[0] + b * v[0], a * u[1] + b * v[1]]; };
const area = (p) => Math.abs(p.reduce((s, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return s + x * b - a * y; }, 0) / 2), mid = (p) => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
const inR = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [d, e] = r[j]; if (b > y !== e > y && x < ((d - a) * (y - b)) / (e - b) + a) c = !c; } return c; };
const seg = ([x, y], a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); };
const edge = (q, p) => p.reduce((m, a, i) => Math.min(m, seg(q, a, p[(i + 1) % p.length])), 1e9), rnd = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const G = 25, grid = new Map(), cell = (x, y) => `${Math.floor(x / G)},${Math.floor(y / G)}`, near = (x, y) => { const o = new Set(); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const k of grid.get(cell(x + i * G, y + j * G)) ?? []) o.add(k); return o; };
for (const r of map.roads) for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 10) || 1, s = { a, b, w: r.w / 2 }; for (let k = 0; k <= n; k++) { const c = cell(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n); if (!grid.has(c)) grid.set(c, new Set()); grid.get(c).add(s); } }
const road = (q) => { let m = 1e9; for (const s of near(...q)) m = Math.min(m, seg(q, s.a, s.b) - s.w); return m; };          // metres to the nearest road's edge

// ---- buildings ----
const same = new Map(); for (const q of raw) { if (q.tags.bf_source !== 'google') continue; const p = q.p[0].map(([lo, la]) => plan((lo - LON) * KX - 3.6, (la - LAT) * KY)), a = area(p), k = [q.tags.area_in_meters, q.tags.confidence, q.tags.geohash].join(); if (a > 12 && !(same.get(k)?.a >= a)) same.set(k, { p, a }); }
const out = { plot: 0, osm: 0, road: 0, double: 0, moved: 0 }, homes = [];
for (const q of [...same.values()].sort((a, b) => b.a - a.a)) {
  let p = q.p; const m = mid(p); if (Math.hypot(m[0] - 10, m[1] - 10) > R) continue;
  if (p.some((c) => inR(c, plot) || edge(c, plot) < 0.8) || plot.some((c) => inR(c, p)) || inR(m, plot)) { out.plot++; continue; }
  if (map.buildings.some((b) => Math.abs(b.p[0][0] - m[0]) < 90 && Math.abs(b.p[0][1] - m[1]) < 90 && (inR(m, b.p) || inR(mid(b.p), p) || p.some((c) => inR(c, b.p))))) { out.osm++; continue; }
  const pts = (l) => l.flatMap((a, i) => { const b = l[(i + 1) % l.length]; return [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]]; }), gap = () => Math.min(road(mid(p)), ...pts(p).map(road)); let g = gap();
  if (g < 0.5) { let best = [g, p]; for (let s = 1; s <= 5; s += 1) for (let a = 0; a < 12; a++) { const t = p.map(([x, y]) => [x + s * Math.cos(a * 0.5236), y + s * Math.sin(a * 0.5236)]), d = Math.min(road(mid(t)), ...pts(t).map(road)); if (best[0] < 0.5 && d > best[0]) best = [d, t]; } if (best[0] < 0.5) { out.road++; continue; } p = best[1]; out.moved++; if (p.some((c) => inR(c, plot))) { out.plot++; continue; } }
  const c = mid(p); if (homes.some((b) => Math.abs(b.m[0] - c[0]) < 45 && Math.abs(b.m[1] - c[1]) < 45 && (inR(c, b.p) || p.some((e) => inR(e, b.p) && edge(e, b.p) > 0.7)))) { out.double++; continue; }
  const r = rnd(c[0], c[1]), levels = q.a < 55 ? 1 : q.a < 110 ? (r < 0.6 ? 1 : 2) : q.a < 320 ? (r < 0.25 ? 1 : 2) : q.a < 800 ? 3 : 4; homes.push({ p, m: c, a: q.a, h: +(q.a < 25 ? 2.8 : levels * 3.2 + 0.4).toFixed(1) });   // no source gives heights here: estimated from size
}
const solid = new Map(); for (const b of [...homes, ...map.buildings.map((b) => ({ p: b.p, m: mid(b.p) }))]) { const X = b.p.map((q) => q[0]), Y = b.p.map((q) => q[1]); for (let x = Math.floor((Math.min(...X) - 6) / G); x <= Math.floor((Math.max(...X) + 6) / G); x++) for (let y = Math.floor((Math.min(...Y) - 6) / G); y <= Math.floor((Math.max(...Y) + 6) / G); y++) { const k = `${x},${y}`; if (!solid.has(k)) solid.set(k, []); solid.get(k).push(b.p); } }

// ---- trees ---- a tree at every top in the height map, the tallest first, each keeping its own crown clear of the next
const h = (e, n) => { const i = Math.round(e / J.m - J.x0), j = Math.round(-n / J.m - J.y0); return i < 1 || j < 1 || i >= J.w - 1 || j >= J.h - 1 ? 0 : C[j * J.w + i]; };
const score = (dx, dy) => { let s = 0; for (const b of homes) { const [e, n] = un(b.m); s += Math.min(12, h(e + dx, n + dy)); } return s / homes.length; }; let shift = [9e9, 0, 0]; for (let dx = -14; dx <= 6; dx++) for (let dy = -10; dy <= 6; dy++) { const s = score(dx, dy); if (s < shift[0]) shift = [s, dx, dy]; }
const tops = []; for (let j = 1; j < J.h - 1; j++) for (let i = 1; i < J.w - 1; i++) { const q = C[j * J.w + i]; if (q < 4 || q > 24) continue; let s = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) s += C[(j + a) * J.w + i + b]; tops.push([s / 9 + rnd(i, j) * 0.3, i, j]); }
tops.sort((a, b) => b[0] - a[0]); const taken = new Map(), trees = [], lost = { road: 0, building: 0 }, K = 8;
for (const [H, i, j] of tops) {
  const [x, y] = plan((i + J.x0) * J.m - shift[1], -(j + J.y0) * J.m - shift[2]), d = Math.hypot(x - 10, y - 10); if (d > R || inR([x, y], plot)) continue; const far = d > 260 ? 1.75 : d > 130 ? 1.35 : 1, r = Math.min(5.2, Math.max(2.5, H * 0.33)) * far;
  const a = Math.floor(x / K), b = Math.floor(y / K); let ok = true; for (let e = -2; ok && e <= 2; e++) for (let f = -2; ok && f <= 2; f++) for (const t of taken.get(`${a + e},${b + f}`) ?? []) if (Math.hypot(t[0] - x, t[1] - y) < (t[3] + r) * 0.72) { ok = false; break; } if (!ok) continue;
  if (road([x, y]) < 0.9) { lost.road++; continue; } if ((solid.get(cell(x, y)) ?? []).some((p) => inR([x, y], p) || edge([x, y], p) < 1.1) || edge([x, y], plot) < 2.2) { lost.building++; continue; }
  const t = [x, y, H, r]; trees.push(t); const k = `${a},${b}`; if (!taken.has(k)) taken.set(k, []); taken.get(k).push(t);
}
fs.writeFileSync(new URL('../src/locality.json', import.meta.url), JSON.stringify({ source: 'Buildings: Google Open Buildings (CC BY 4.0) via VIDA. Trees: canopy height map by Meta and WRI (CC BY 4.0). Heights of buildings are estimates.', homes: homes.map((b) => [b.h, ...b.p.flat().map((q) => +q.toFixed(1))]), trees: trees.flatMap(([x, y, H, r]) => [+x.toFixed(1), +y.toFixed(1), +H.toFixed(1), +r.toFixed(1)]) }));
const within = (l, f, d) => l.filter((q) => Math.hypot(f(q)[0] - 10, f(q)[1] - 10) < d).length; console.log('buildings', homes.length, 'left out', out, '| tree map moved by', shift.slice(1), 'mean height on roofs', shift[0].toFixed(2), '| trees', trees.length, 'within 60/130/260 m', [60, 130, 260].map((d) => within(trees, (q) => q, d)), 'left out', lost, '| nearest buildings', homes.filter((b) => Math.hypot(b.m[0] - 10, b.m[1] - 10) < 70).length);
