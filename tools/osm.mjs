// Turns OpenStreetMap data around the site into src/surroundings.json, in the building's own plan metres.
//   node tools/osm.mjs            fetches fresh map data
//   node tools/osm.mjs raw.json   uses a saved Overpass reply
// Map data (c) OpenStreetMap contributors, ODbL.
import fs from 'node:fs';
const LAT = 11.262959, LON = 75.81649, R = 650;                   // the point given for the site
const Q = `[out:json][timeout:40];(nwr(around:${R},${LAT},${LON})[building];way(around:900,${LAT},${LON})[highway];nwr(around:900,${LAT},${LON})[natural];nwr(around:900,${LAT},${LON})[landuse];nwr(around:900,${LAT},${LON})[waterway];nwr(around:900,${LAT},${LON})[leisure];nwr(around:500,${LAT},${LON})[amenity];nwr(around:500,${LAT},${LON})[shop];);out body geom;`;
const raw = process.argv[2] ? JSON.parse(fs.readFileSync(process.argv[2])) : await (await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', headers: { 'User-Agent': 'building-viewer/1.0' }, body: new URLSearchParams({ data: Q }) })).json();

// The north arrow on the drawing points to the road side, and the front boundary runs along the service road (OSM way 1356887171).
// Along the front, left to right as seen from the road, is plan x; away from the road is plan y.
const KX = 111320 * Math.cos((LAT * Math.PI) / 180), KY = 110574, U = (() => { const a = [-231.4, 43.9], l = Math.hypot(...a); return [a[0] / l, a[1] / l]; })(), V = [-U[1], U[0]], AT = [11, -5.9];      // the point sits at the middle of the front boundary
const plan = (g) => { const e = (g.lon - LON) * KX, n = (g.lat - LAT) * KY; return [+(e * U[0] + n * U[1] + AT[0]).toFixed(2), +(e * V[0] + n * V[1] + AT[1]).toFixed(2)]; };
const area = (p) => Math.abs(p.reduce((s, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return s + x * b - a * y; }, 0) / 2), mid = (p) => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
const inR = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [d, e] = r[j]; if (b > y !== e > y && x < ((d - a) * (y - b)) / (e - b) + a) c = !c; } return c; };
const open = (p) => (p.length > 1 && p[0][0] === p.at(-1)[0] && p[0][1] === p.at(-1)[1] ? p.slice(0, -1) : p);
const ways = raw.elements.filter((e) => e.type === 'way' && e.geometry), plot = JSON.parse(fs.readFileSync(new URL('../src/building.json', import.meta.url))).site.plot[0];

const zones = ways.filter((e) => e.tags?.landuse || e.tags?.leisure || e.tags?.natural).map((e) => ({ kind: e.tags.natural ?? e.tags.leisure ?? e.tags.landuse, flats: e.tags.residential === 'apartments', name: e.tags.name, p: open(e.geometry.map(plan)) }));
const parts = raw.elements.filter((e) => e.tags?.building).flatMap((e) => (e.type === 'relation' ? e.members.filter((m) => m.role === 'outer' && m.geometry).map((m) => ({ id: e.id, tags: e.tags, geometry: m.geometry })) : e.geometry ? [e] : []));
const PRIVATE = (e) => ['house', 'yes'].includes(e.tags.building) && !e.tags.amenity && !e.tags.shop && !e.tags.leisure;      // homes named after the people in them stay unnamed
const skipped = [], buildings = parts.map((e) => {
  const p = open(e.geometry.map(plan)), a = area(p), c = mid(p), t = e.tags; if (inR(c, plot) || p.some((q) => inR(q, plot))) { skipped.push(e.id); return null; }
  const flats = zones.some((z) => z.flats && inR(c, z.p)), temple = t.amenity === 'place_of_worship', known = parseFloat(t.height) || (parseFloat(t['building:levels']) * 3.2 || 0);
  const levels = temple ? 1 : flats && a > 150 ? 11 : t.building === 'school' ? 3 : t.building === 'commercial' || t.shop ? 3 : t.building === 'house' ? 2 : a < 90 ? 1 : a < 260 ? 2 : a < 700 ? 3 : 4;
  return { p, h: +(known || levels * 3.2 + 0.4).toFixed(1), est: !known, kind: temple ? 'temple' : flats ? 'flats' : t.building === 'house' || (t.building === 'yes' && a < 260 && !t.shop) ? 'house' : t.building === 'yes' ? 'block' : t.building, name: PRIVATE(e) ? undefined : t.name };
}).filter(Boolean);

// roads: flyovers are raised, with ramps easing down along the roads that lead onto them
const W = { trunk: 7.4, primary: 8, secondary: 7.5, tertiary: 6.5, trunk_link: 5, unclassified: 5, residential: 4.4, living_street: 4, service: 3.4, track: 2.6, footway: 1.6 }, TOP = 6.6, RAMP = 150, lift = new Map(), roads = ways.filter((e) => e.tags?.highway && W[e.tags.highway]);
const fly = roads.filter((e) => e.tags.bridge === 'yes' && e.tags.highway === 'trunk'); fly.forEach((e) => e.nodes.forEach((n) => lift.set(n, 0)));
for (let go = true; go; ) { go = false; for (const e of roads.filter((r) => r.tags.highway === 'trunk')) for (let i = 1; i < e.nodes.length; i++) { const d = Math.hypot((e.geometry[i].lon - e.geometry[i - 1].lon) * KX, (e.geometry[i].lat - e.geometry[i - 1].lat) * KY); for (const [a, b] of [[i, i - 1], [i - 1, i]]) { const v = (lift.get(e.nodes[a]) ?? 1e9) + (fly.includes(e) ? 0 : d); if (v < RAMP && v < (lift.get(e.nodes[b]) ?? 1e9) - 0.01) { lift.set(e.nodes[b], v); go = true; } } } }
const dense = (e) => {                                             // extra points so ramps curve smoothly
  const out = [], hAt = (d) => { if (d >= RAMP) return 0; const t = 1 - d / RAMP; return TOP * t * t * (3 - 2 * t); };
  e.geometry.forEach((g, i) => { const p = plan(g), d = lift.get(e.nodes[i]) ?? RAMP; if (i) { const [q, dq] = out.last, L = Math.hypot(p[0] - q[0], p[1] - q[1]), n = Math.min(d, dq) < RAMP ? Math.ceil(L / 12) : 1; for (let k = 1; k < n; k++) { const t = k / n, dd = fly.includes(e) ? 0 : Math.min(RAMP, d < dq ? d + L * (1 - t) : dq + L * t, dq + L * t, d + L * (1 - t)); out.push([+(q[0] + (p[0] - q[0]) * t).toFixed(2), +(q[1] + (p[1] - q[1]) * t).toFixed(2), +hAt(dd).toFixed(2)]); } } out.push([...p, +(e.tags.highway === 'trunk' ? hAt(d) : 0).toFixed(2)]); out.last = [p, d]; }); return [...out];
};
const out = {
  source: 'OpenStreetMap contributors (ODbL)', lat: LAT, lon: LON, radius: R, north: [+U[1].toFixed(4), +V[1].toFixed(4)],
  buildings, roads: roads.map((e) => ({ kind: e.tags.highway, w: e.tags.lanes ? Math.max(3.4, +e.tags.lanes * 3.5 + 0.6) : e.tags.oneway === 'yes' && e.tags.highway === 'tertiary' ? 5.5 : W[e.tags.highway], bridge: fly.includes(e) || undefined, oneway: e.tags.oneway === 'yes' || undefined, name: e.tags.name, ref: e.tags.ref, p: dense(e) })),
  areas: zones.filter((z) => ['water', 'pitch', 'playground', 'park', 'plant_nursery', 'greenfield', 'grass'].includes(z.kind)).map(({ kind, name, p }) => ({ kind, name, p })),
  places: raw.elements.filter((e) => e.tags?.name && (e.tags.amenity || e.tags.shop || e.tags.leisure || e.tags.landuse || (e.tags.building && !PRIVATE(e)))).map((e) => { const c = e.lat ? plan(e) : e.geometry ? mid(e.geometry.map(plan)) : null; return c && { name: e.tags.name, x: +c[0].toFixed(1), y: +c[1].toFixed(1) }; }).filter((q) => q && Math.hypot(q.x - 10, q.y - 10) < 420),
};
fs.writeFileSync(new URL('../src/surroundings.json', import.meta.url), JSON.stringify(out));
const count = (l, k) => l.reduce((m, q) => ((m[q[k]] = (m[q[k]] ?? 0) + 1), m), {});
console.log('buildings', buildings.length, count(buildings, 'kind'), 'estimated heights', buildings.filter((b) => b.est).length, '| left out on your plot', skipped, '| roads', out.roads.length, 'flyovers', fly.length, '| areas', count(out.areas, 'kind'), '| north in plan', out.north);
if (process.argv[3]) { for (const e of fly) console.log('flyover', e.id, e.geometry.map(plan).join(' ')); console.log(out.places.map((q) => `${q.name}@${q.x},${q.y}`).join(' | ')); console.log(buildings.filter((b) => Math.hypot(b.p[0][0] - 10, b.p[0][1] - 10) < 110).map((b) => b.kind + ' h' + b.h + ' ' + (b.name ?? '') + ' ' + b.p.slice(0, 4).join(' ')).join('\n')); for (const r of out.roads.filter((r) => r.kind === 'trunk' || r.kind === 'tertiary')) console.log(r.kind, r.w, r.ref ?? '', r.p.filter((q) => Math.hypot(q[0], q[1]) < 250).map((q) => q.map(Math.round).join(',')).join(' ')); }
