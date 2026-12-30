// Realistic rooms: scanned furniture plus Kerala pieces modelled here. x, y are plan metres, z is height above the floor.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { M } from './materials.js';
import { Bin } from './model.js';

const TAU = Math.PI * 2, noise = (x, y) => Math.sin(x * 9.1 + y * 3.7) * 0.5 + Math.sin(x * 17.3 - y * 12.9 + 1.3) * 0.3 + Math.sin(x * 5.2 + y * 23.1 + 4) * 0.2;

export function kit() {
  const b = new Bin(), top = new Bin(), fine = new Bin(), models = [], parts = [];      // top: ceilings, hidden from above; fine: small things the light calculation skips
  let to = b; const put = (m, g, x, y, z) => to.add(m, g.translate(x, z, -y)), into = (bin, f) => { const was = to; to = bin; f(); to = was; };
  const place = (part, x, y, z = 0, turn = 0) => parts.push({ part, x, y, z, turn });
  const box = (m, x0, y0, x1, y1, z0, z1, r = 0.006) => { const w = x1 - x0, h = z1 - z0, d = y1 - y0; put(m, new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2)), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); };
  const lathe = (m, x, y, z, pts, seg = 28) => put(m, new THREE.LatheGeometry(smooth(pts), seg), x, y, z);     // pts: [radius, height]
  const grid = (m, nu, nv, f) => {                                          // smooth sheet from f(u, v) -> [x, y, z]
    const p = [], ix = [], uv = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [x, y, z] = f(i / nu, j / nv); p.push(x, z, -y); uv.push(i / nu, j / nv); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; ix.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); to.add(m, g);
  };
  const pillow = (m, x, y, z, w, d, h, turn = 0, lean = 0) => {              // soft cushion with pinched corners
    for (const s of [1, -1]) { const n = 22, p = [], ix = [];
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = (i / n) * 2 - 1, v = (j / n) * 2 - 1, e = Math.pow(Math.max(0, (1 - u ** 4) * (1 - v ** 4)), 0.4), pin = 1 - 0.035 * (u * u * (1 - v * v) + v * v * (1 - u * u)); p.push((u * w * pin) / 2, s * (e * h) / 2 + e * noise(u + x, v + y) * 0.006, (v * d * pin) / 2); }
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, q = [a, a + n + 1, a + n + 2, a, a + n + 2, a + 1]; ix.push(...(s > 0 ? q : q.reverse())); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2)); g.setIndex(ix); g.computeVertexNormals(); g.rotateX(lean).rotateY(turn); put(m, g, x, y, z); }
  };
  const model = (name, x, y, z = 0, turn = 0, scale = 1, only) => models.push({ name, x, y, z, turn, scale, only });
  const frame = (m, x0, y0, x1, y1, z0, z1, t = 0.05) => {                    // raised frame around a panel (plan line x0,y0 - x1,y1)
    const al = Math.abs(x1 - x0) > Math.abs(y1 - y0), d = 0.018; if (al) { box(m, x0, y0 - d, x1, y0 + d, z0, z0 + t); box(m, x0, y0 - d, x1, y0 + d, z1 - t, z1); box(m, x0, y0 - d, x0 + t, y0 + d, z0, z1); box(m, x1 - t, y0 - d, x1, y0 + d, z0, z1); }
    else { box(m, x0 - d, y0, x0 + d, y1, z0, z0 + t); box(m, x0 - d, y0, x0 + d, y1, z1 - t, z1); box(m, x0 - d, y0, x0 + d, y0 + t, z0, z1); box(m, x0 - d, y1 - t, x0 + d, y1, z0, z1); }
  };
  const planks = (x0, y0, y1, xEnd) => {                                    // teak boards with small gaps and slightly different tones
    const w = 0.142, L = 1.9; for (let r = 0, y = y0; y < y1 - 0.02; r++, y += w) for (let x = x0 - ((r * 0.73) % 1) * L; x < xEnd(y); x += L) {
      const a = Math.max(x, x0), c = Math.min(x + L, xEnd(y)), e = Math.min(y + w, y1); if (c - a < 0.03) continue;
      const g = new THREE.BoxGeometry(c - a - 0.002, 0.012, e - y - 0.002).toNonIndexed(), k = 0.78 + ((Math.sin(r * 12.9 + x * 7.7) * 43758.5) % 1 + 1) % 1 * 0.34, col = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < col.length; i += 3) { col[i] = k; col[i + 1] = k * 0.985; col[i + 2] = k * 0.96; }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3)); put(M.plank, g, (a + c) / 2, (y + e) / 2, 0.012);
    }
  };
  const curtain = (x, s, y0, y1, z0, z1, m, pleat = 0.1, amp = 0.035) => {   // hangs beside a wall on plan line x, s: side the room is on
    const n = Math.round(((y1 - y0) / pleat) * 12), f = (o) => (u, v) => { const y = y0 + (y1 - y0) * u, ph = ((y - y0) / pleat) * TAU, k = 0.55 + 0.45 * (1 - v); return [x + s * (0.13 + o + amp * k * Math.sin(ph + 0.6 * Math.sin(ph * 0.31)) + 0.006 * Math.sin(v * 5 + u * 9)), y + 0.012 * Math.cos(ph) * k, z0 + (z1 - z0) * v]; };
    grid(m, n, 14, f(0)); if (m === M.linen) { const g = f(0.0025); for (const [a, c] of [[0.02, 0.055], [0.066, 0.072]]) grid(M.gold, n, 1, (u, v) => g(u, a + (c - a) * v)); }
  };
  const diya = (x, y, h) => {                                               // nilavilakku, turned from one profile
    const p = [[0.001, 0], [0.17, 0], [0.175, 0.012], [0.15, 0.03], [0.1, 0.05], [0.05, 0.075], [0.028, 0.11], [0.03, 0.16], [0.05, 0.19], [0.03, 0.22], [0.022, 0.3], [0.024, 0.4], [0.045, 0.43], [0.024, 0.46], [0.02, 0.5], [0.03, 0.53], [0.09, 0.545], [0.14, 0.565], [0.145, 0.575], [0.09, 0.568], [0.03, 0.57], [0.02, 0.62], [0.022, 0.7], [0.04, 0.725], [0.022, 0.75], [0.03, 0.79], [0.08, 0.805], [0.118, 0.826], [0.122, 0.836], [0.08, 0.826], [0.025, 0.83], [0.022, 0.87], [0.036, 0.9], [0.018, 0.93], [0.012, 0.97], [0.001, 1]];
    lathe(M.brass, x, y, 0, p.map(([r, z]) => [r * (h / 1.15), z * h]), 40);
    for (const [r, z, n] of [[0.106, 0.838, 5], [0.128, 0.577, 5]]) for (let i = 0; i < n; i++) { const a = (i / n) * TAU + z * 5; lathe(M.flame, x + Math.cos(a) * r * (h / 1.15), y + Math.sin(a) * r * (h / 1.15), z * h, [[0.001, 0], [0.007, 0.008], [0.008, 0.016], [0.004, 0.032], [0.001, 0.045]], 8); }
  };
  const flower = (m, x, y, z, r) => { for (let l = 0; l < 3; l++) { const q = r * (1 - l * 0.27), n = 11 - l * 2; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + l * 0.4, g = new THREE.SphereGeometry(q * 0.34, 6, 4); g.scale(1.25, 0.4, 0.75).rotateZ(0.35 + l * 0.35).translate(q * 0.66, 0, 0).rotateY(a); put(m, g, x, y, z + l * r * 0.2); } } };
  const uruli = (x, y, s) => {
    lathe(M.brass, x, y, 0, [[0.001, 0.07], [0.16, 0.05], [0.2, 0.0], [0.215, 0.0], [0.2, 0.06], [0.33, 0.13], [0.42, 0.24], [0.44, 0.27], [0.5, 0.285], [0.505, 0.295], [0.45, 0.297], [0.42, 0.27], [0.32, 0.15], [0.001, 0.1]].map(([r, z]) => [r * s, z * s]), 56);
    for (const a of [0.6, 0.6 + Math.PI]) { const g = new THREE.TorusGeometry(0.075 * s, 0.014 * s, 8, 20); g.rotateY(-a + Math.PI / 2); put(M.brass, g, x + Math.cos(a) * 0.5 * s, y + Math.sin(a) * 0.5 * s, 0.32 * s); }
    put(M.still, new THREE.CircleGeometry(0.4 * s, 40).rotateX(-Math.PI / 2), x, y, 0.235 * s);
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.36 * s * Math.sqrt((i + 0.4) / 26); flower([M.flower, M.petalRed, M.linen, M.flower][i % 4], x + Math.cos(a) * r, y + Math.sin(a) * r, 0.245 * s, 0.042 * s); }
  };
  const chain = (x, y, z0, z1) => { const n = Math.floor((z1 - z0) / 0.045); for (let i = 0; i < n; i++) { const g = new THREE.TorusGeometry(0.017, 0.0045, 5, 10); g.scale(0.75, 1.55, 1); if (i % 2) g.rotateY(Math.PI / 2); put(M.brass, g, x, y, z0 + (i + 0.5) * 0.045); } };
  const post = (m, x, y, h, r) => lathe(m, x, y, 0, [[0.001, 0], [r * 0.7, 0], [r * 0.85, 0.05], [r * 0.6, 0.09], [r, 0.14], [r, 0.2], [r * 0.7, 0.23], [r, 0.27], [r, h * 0.55], [r * 0.7, h * 0.58], [r * 1.05, h * 0.64], [r * 0.72, h * 0.72], [r * 0.6, h * 0.84], [r * 0.95, h * 0.88], [r * 0.5, h * 0.92], [r * 0.9, h * 0.96], [r * 0.5, h * 0.99], [0.001, h]], 20);
  return { b, top, fine, parts, place, into, models, put, box, lathe, grid, pillow, model, frame, planks, curtain, diya, flower, uruli, chain, post };
}
function smooth(pts) { const c = new THREE.CatmullRomCurve3(pts.map(([r, z]) => new THREE.Vector3(r, z, 0)), false, 'centripetal'); return c.getPoints(pts.length * 4).map((p) => new THREE.Vector2(Math.max(p.x, 0), p.y)); }

export function cot(k, x0, h, cover) {                                       // carved cot, headboard at y = h, foot towards larger y
  const { box, lathe, grid, pillow, post, put } = k, x1 = x0 + 1.84, f = h + 2.08, mx = (x0 + x1) / 2;
  for (const x of [x0, x1]) { post(M.dark, x, h, 1.32, 0.045); post(M.dark, x, f, 0.72, 0.045); box(M.dark, x - 0.02, h, x + 0.02, f, 0.24, 0.4, 0.01); }
  box(M.dark, x0, f - 0.02, x1, f + 0.02, 0.24, 0.4, 0.01); box(M.dark, x0, f - 0.018, x1, f + 0.018, 0.52, 0.57, 0.015); for (let i = 1; i < 14; i++) lathe(M.dark, x0 + ((x1 - x0) * i) / 14, f, 0.4, [[0.008, 0], [0.014, 0.03], [0.008, 0.05], [0.013, 0.08], [0.008, 0.12]], 10);
  box(M.dark, x0, h - 0.02, x1, h + 0.02, 0.5, 0.58, 0.012); box(M.cane, x0 + 0.05, h - 0.006, x1 - 0.05, h + 0.006, 0.58, 0.95, 0.003); for (const t of [1 / 3, 2 / 3]) box(M.dark, x0 + (x1 - x0) * t - 0.025, h - 0.018, x0 + (x1 - x0) * t + 0.025, h + 0.018, 0.58, 0.95);
  { const s = new THREE.Shape(), n = 40, W = x1 - x0; s.moveTo(0, 0); for (let i = 0; i <= n; i++) { const u = i / n; s.lineTo(u * W, 0.1 + 0.2 * Math.pow(Math.sin(Math.PI * u), 1.6) + 0.025 * Math.cos(u * TAU * 3)); } s.lineTo(W, 0); const g = new THREE.ExtrudeGeometry(s, { depth: 0.036, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 }); put(M.dark, g, x0, h + 0.018, 0.95); }
  { const g = new THREE.TorusGeometry(0.055, 0.009, 8, 30); put(M.brass, g, mx, h + 0.03, 1.1); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, p = new THREE.SphereGeometry(0.02, 8, 6); p.scale(1.5, 0.7, 0.35).rotateZ(a); put(M.brass, p, mx + Math.cos(a) * 0.03, h + 0.03, 1.1 + Math.sin(a) * 0.03); } }
  // mattress, sheet with soft creases, folded kasavu cover, pillows
  box(M.linen, x0 + 0.04, h + 0.05, x1 - 0.04, f - 0.05, 0.34, 0.55, 0.05);
  const drape = (m, ya, yb, z, drop, o, e = 0) => grid(m, 70, 44, (u, v) => { const W = (x1 - x0) / 2 - 0.02 + o, L = 2 * W + 2 * drop, s = u * L - L / 2, y = ya + (yb - ya) * v, a = Math.abs(s), r = 0.05; let x, zz; if (a < W - r) { x = s; zz = z; } else { const t = a - (W - r), q = r * Math.PI / 2; if (t < q) { x = Math.sign(s) * (W - r + r * Math.sin(t / r)); zz = z - r + r * Math.cos(t / r); } else { const dn = t - q; x = Math.sign(s) * (W + dn * (0.06 + 0.1 * Math.sin(y * 17 + Math.sin(y * 7)))); zz = z - r - dn; } } return [mx + x, y, zz + (a < W ? noise(x * 0.7 + e, y * 0.8) * 0.0065 : 0)]; });
  drape(M.linen, h + 0.5, f - 0.06, 0.572, 0.16, 0.012); drape(cover, f - 0.78, f - 0.1, 0.592, 0.2, 0.03, 3); for (const [a, c] of [[-0.775, -0.715], [-0.7, -0.69], [-0.165, -0.105], [-0.19, -0.18]]) drape(M.gold, f + a, f + c, 0.5955, 0.2, 0.034, 3);
  pillow(M.linen, x0 + 0.49, h + 0.3, 0.68, 0.72, 0.46, 0.2, 0.04, 0.32); pillow(M.linen, x1 - 0.49, h + 0.3, 0.68, 0.72, 0.46, 0.2, -0.05, 0.32); pillow(cover, x0 + 0.52, h + 0.52, 0.71, 0.42, 0.42, 0.15, 0.16, 0.72); pillow(M.gold, x1 - 0.54, h + 0.52, 0.71, 0.42, 0.42, 0.15, -0.2, 0.72);
}

function hotelRoom() {
  const k = kit(), { box, lathe, grid, pillow, model, frame, post, put } = k, top = 3.0;
  k.planks(0.23, 10.03, 13.41, (y) => (y < 11.72 ? 3.95 : 6.5));
  // skirting and a teak cornice
  for (const [a, c, d, e] of [[0.23, 10.03, 3.95, 10.045], [0.23, 13.395, 6.49, 13.41], [0.23, 10.04, 0.245, 13.4], [3.935, 10.04, 3.95, 11.78]]) { box(M.dark, a, c, d, e, 0.012, 0.11, 0.004); const w = d - a > e - c; box(M.dark, a - (w ? 0 : a > 3 ? 0.05 : 0), c - (w && c > 12 ? 0.05 : 0), d + (w ? 0 : a > 3 ? 0 : 0.05), e + (w && c < 12 ? 0.05 : 0), top - 0.09, top, 0.012); }
  cot(k, 1.16, 10.18, M.cover);
  // bedside tables, lamps, small things
  for (const [x, s] of [[0.72, 1], [3.45, -1]]) {
    model('ClassicNightstand_01', x, 10.29, 0.012, Math.PI, 0.86);
    lathe(M.brass, x + s * 0.06, 10.25, 0.614, [[0.001, 0], [0.075, 0], [0.08, 0.01], [0.03, 0.03], [0.015, 0.06], [0.045, 0.11], [0.055, 0.15], [0.03, 0.2], [0.012, 0.23], [0.01, 0.3], [0.001, 0.31]]);
    put(M.lampshade, new THREE.CylinderGeometry(0.1, 0.16, 0.2, 36, 1, true), x + s * 0.06, 10.25, 0.98); put(M.glow, new THREE.SphereGeometry(0.03, 12, 10), x + s * 0.06, 10.25, 0.95);
  }
  model('brass_vase_03', 0.56, 10.38, 0.614, 0, 0.9); model('wooden_bowl_01', 3.52, 10.42, 0.614, 0.4, 0.55); [[M.cover, 0], [M.linen, 0.026], [M.leaf, 0.05]].forEach(([m, z], i) => box(m, 0.79 + i * 0.008, 10.32, 0.93, 10.44, 0.614 + z, 0.638 + z, 0.002));
  // framed kasavu cloths above the cot
  for (const x of [1.62, 2.54]) { box(M.linen, x - 0.3, 10.035, x + 0.3, 10.045, 1.62, 2.32, 0.002); frame(M.dark, x - 0.33, 10.045, x + 0.33, 10.045, 1.58, 2.36, 0.035); box(M.gold, x - 0.2, 10.045, x + 0.2, 10.049, 1.74, 1.8, 0.001); box(M.gold, x - 0.2, 10.045, x + 0.2, 10.049, 2.14, 2.2, 0.001); box(M.cover, x - 0.2, 10.045, x + 0.2, 10.048, 1.82, 2.12, 0.001); for (let i = 0; i < 9; i++) box(M.gold, x - 0.2, 10.046, x + 0.2, 10.0486, 1.84 + i * 0.0325, 1.844 + i * 0.0325, 0.001); }
  // window: heavy cloth at the sides, sheer across, teak rail, stone sill
  k.curtain(0.11, 1, 10.1, 10.62, 0.03, 2.6, M.linen, 0.095, 0.04); k.curtain(0.11, 1, 12.84, 13.34, 0.03, 2.6, M.linen, 0.095, 0.04); k.curtain(0.08, 1, 10.6, 12.86, 0.57, 2.58, M.sheer, 0.13, 0.009);
  { const g = new THREE.CylinderGeometry(0.016, 0.016, 3.26, 16).rotateX(Math.PI / 2); put(M.brass, g, 0.24, 11.72, 2.62); for (const y of [10.09, 13.35]) put(M.brass, new THREE.SphereGeometry(0.03, 16, 12), 0.24, y, 2.62); }
  // television over a slim teak shelf
  box(M.screen, 1.55, 13.36, 2.75, 13.4, 1.0, 1.68, 0.008); box(M.dark, 1.45, 13.16, 2.85, 13.41, 0.48, 0.66, 0.012); frame(M.dark, 1.5, 13.158, 2.14, 13.158, 0.5, 0.64, 0.02); frame(M.dark, 2.16, 13.158, 2.8, 13.158, 0.5, 0.64, 0.02); model('brass_pot_02', 2.6, 13.28, 0.66, 0.5, 0.55); model('potted_plant_04', 1.62, 13.28, 0.66, 0, 0.75);
  // wardrobe
  { const a = 4.12, c = 5.5, y = 12.86; box(M.wood, a, y, c, 13.39, 0.09, 2.16, 0.008); box(M.dark, a + 0.02, y + 0.04, c - 0.02, 13.39, 0.012, 0.09); box(M.dark, a - 0.04, y - 0.04, c + 0.04, 13.4, 2.16, 2.22, 0.02); box(M.dark, a - 0.02, y - 0.02, c + 0.02, 13.4, 2.12, 2.16, 0.01);
    for (let i = 0; i < 3; i++) { const p = a + 0.02 + (i * (c - a - 0.04)) / 3, q = p + (c - a - 0.04) / 3 - 0.006; frame(M.wood, p, y - 0.012, q, y - 0.012, 0.11, 0.86, 0.065); frame(M.wood, p, y - 0.012, q, y - 0.012, 0.87, 2.1, 0.065); box(M.dark, p + 0.1, y - 0.014, q - 0.1, y + 0.002, 0.21, 0.76, 0.01); for (let s = 0; s < 22; s++) box(M.wood, p + 0.068, y - 0.018, q - 0.068, y - 0.002, 0.945 + s * 0.05, 0.98 + s * 0.05, 0.004); put(M.brass, new THREE.SphereGeometry(0.015, 14, 10), i === 1 ? p + 0.032 : q - 0.032, y - 0.045, 1.12); } }
  model('chinese_armchair', 0.78, 12.9, 0.012, Math.PI - 0.85, 0.92); pillow(M.cover, 0.82, 12.88, 0.53, 0.42, 0.4, 0.1, 0.72);
  model('potted_plant_02', 3.62, 13.05, 0.012, 1, 0.85);
  // woven rug, ceiling fan, hanging lantern
  box(M.cover, 0.95, 11.3, 3.35, 12.78, 0.013, 0.024, 0.004); for (const [a, c] of [[1.0, 1.06], [1.09, 1.105], [3.24, 3.3], [3.195, 3.21]]) box(M.gold, a, 11.31, c, 12.77, 0.02, 0.0262, 0.001); for (let y = 11.31; y < 12.78; y += 0.018) for (const x of [0.92, 3.38]) box(M.linen, x - 0.03, y, x + 0.03, y + 0.007, 0.013, 0.018, 0.002);
  { const x = 2.08, y = 11.8; lathe(M.brass, x, y, 2.62, [[0.001, 0], [0.05, 0.005], [0.09, 0.03], [0.1, 0.07], [0.08, 0.1], [0.03, 0.12], [0.014, 0.14], [0.014, 0.32], [0.05, 0.35], [0.055, 0.38]]); for (let i = 0; i < 4; i++) { const g = new RoundedBoxGeometry(0.52, 0.008, 0.125, 2, 0.003); g.rotateX(0.2).translate(0.4, 0, 0).rotateY(i * Math.PI / 2 + 0.5); put(M.wood, g, x, y, 2.675); const q = new THREE.BoxGeometry(0.12, 0.006, 0.03); q.translate(0.13, 0, 0).rotateY(i * Math.PI / 2 + 0.5); put(M.brass, q, x, y, 2.68); } }
  return { ...k, floor: 6, box: [0.12, 10.0, 0, 6.55, 13.45, 3.02], lamps: [[0.78, 10.25, 0.98, 0.55], [3.39, 10.25, 0.98, 0.55], [5.2, 12.3, 2.7, 1.1]], centre: [3.0, 12.35, 1.5] };
}

function reception() {
  const k = kit(), { box, lathe, pillow, model, frame, put } = k, top = 4.05;
  // red-oxide tile floor with a black granite border, skirting, boarded teak ceiling on beams
  box(M.oxide, 7.1, 15.67, 13.94, 20.28, 0.006, 0.016, 0.001); box(M.oxide, 9.44, 20.28, 13.94, 22.5, 0.006, 0.016, 0.001);
  for (const [a, c, d, e] of [[9.6, 15.85, 13.75, 15.95], [9.6, 19.35, 13.75, 19.45], [9.6, 15.95, 9.7, 19.35], [13.65, 15.95, 13.75, 19.35]]) box(M.granite, a, c, d, e, 0.01, 0.0175, 0.001);
  for (const [a, c, d, e] of [[9.44, 22.49, 12.36, 22.505], [9.44, 20.5, 9.455, 22.5], [9.45, 15.66, 13.44, 15.675], [13.92, 18.2, 13.94, 19.66], [13.92, 20.56, 13.94, 22.0]]) box(M.dark, a, c, d, e, 0.016, 0.14, 0.004);
  k.into(k.top, () => {
  for (let y = 15.67, i = 0; y < 22.4; y += 0.2, i++) box(M.wood, y > 20.2 ? 9.45 : 7.1, y, 13.92, Math.min(y + 0.194, 22.4), top - 0.05, top - 0.005, 0.004);
  for (const y of [15.85, 17.0, 18.15, 19.3, 20.45, 21.6]) box(M.dark, y > 20.4 ? 9.45 : 7.1, y - 0.07, 13.93, y + 0.07, top - 0.26, top - 0.05, 0.012); for (const x of [7.9, 9.5, 11.6, 13.82]) box(M.dark, x - 0.08, 15.7, x + 0.08, x > 9 ? 22.2 : 20.25, top - 0.22, top - 0.05, 0.012);
  });
  // counter
  box(M.wood, 10.1, 20.1, 12.7, 20.7, 0.1, 1.04, 0.01); box(M.dark, 10.16, 20.14, 12.64, 20.66, 0.016, 0.1); box(M.granite, 10.02, 20.0, 12.78, 20.76, 1.04, 1.085, 0.012); box(M.dark, 10.08, 20.075, 12.72, 20.1, 0.96, 1.04, 0.01); box(M.dark, 10.08, 20.075, 12.72, 20.1, 0.1, 0.2, 0.01);
  for (let i = 0; i < 5; i++) { const a = 10.12 + i * 0.514, c = a + 0.49; frame(M.wood, a, 20.088, c, 20.088, 0.22, 0.94, 0.06); box(M.dark, a + 0.09, 20.085, c - 0.09, 20.105, 0.31, 0.85, 0.02); for (let j = 0; j < 12; j++) { const t = (j / 12) * TAU, g = new THREE.SphereGeometry(0.05, 8, 6); g.scale(1, 0.38, 0.3).translate(0.055, 0, 0).rotateZ(t); put(M.brass, g, (a + c) / 2, 20.082, 0.58); } put(M.brass, new THREE.SphereGeometry(0.028, 14, 10), (a + c) / 2, 20.078, 0.58); }
  { const g = new THREE.CylinderGeometry(0.018, 0.018, 2.5, 16).rotateZ(Math.PI / 2); put(M.brass, g, 11.4, 20.0, 0.17); }
  model('brass_vase_01', 12.45, 20.35, 1.085, 0, 0.75); model('brass_pot_02', 10.4, 20.32, 1.085, 0.3, 0.6); box(M.cover, 11.1, 20.28, 11.48, 20.55, 1.085, 1.11, 0.004); lathe(M.brass, 11.75, 20.2, 1.085, [[0.001, 0], [0.045, 0], [0.047, 0.01], [0.04, 0.03], [0.02, 0.045], [0.006, 0.05], [0.008, 0.06], [0.001, 0.065]]);
  model('chinese_armchair', 10.85, 21.45, 0.016, 0, 0.8); model('chinese_armchair', 12.05, 21.45, 0.016, 0, 0.8);
  // jali screen with light behind, framed in rosewood
  { const a = 9.95, c = 12.2, z0 = 1.2, z1 = 3.3, y = 22.4, s = 0.15; box(M.jaliGlow, a, 22.485, c, 22.495, z0, z1, 0.001); frame(M.dark, a - 0.05, y, c + 0.05, y, z0 - 0.05, z1 + 0.05, 0.09); box(M.dark, a - 0.06, y - 0.03, c + 0.06, 22.5, z0 - 0.09, z0 - 0.03, 0.01); box(M.dark, a - 0.06, y - 0.03, c + 0.06, 22.5, z1 + 0.03, z1 + 0.1, 0.01);
    const W = c - a, H = z1 - z0, bar = (x, z, dx, dz) => { const L = Math.hypot(dx, dz), g = new RoundedBoxGeometry(L, 0.022, 0.024, 1, 0.004); g.rotateZ(Math.atan2(dz, dx)); put(M.wood, g, x + dx / 2, y, z + dz / 2); };
    for (let q = -H; q < W; q += s) { const x = Math.max(q, 0), e = Math.min(q + H, W); if (e - x > 0.02) { bar(a + x, z0 + x - q, e - x, e - x); bar(a + x, z1 - (x - q), e - x, -(e - x)); } }
    for (let i = 0; i * s < W; i++) for (let j = 0; j * s < H; j++) if ((i + j) % 2 === 0 && i && j) { const g = new THREE.SphereGeometry(0.017, 8, 6); g.scale(1, 1, 0.5); put(M.brass, g, a + i * s, y - 0.014, z0 + j * s); } }
  // aattukattil, the swing bed on brass chains
  { const a = 10.2, c = 12.2, p = 15.88, q = 16.56; box(M.dark, a, p, c, q, 0.4, 0.46, 0.012); for (const y of [p + 0.03, q - 0.03]) box(M.dark, a, y - 0.025, c, y + 0.025, 0.32, 0.4, 0.01); box(M.linen, a + 0.07, p + 0.06, c - 0.07, q - 0.03, 0.455, 0.545, 0.035); for (const x of [a + 0.13, a + 0.16]) box(M.gold, x, p + 0.062, x + (x > a + 0.14 ? 0.05 : 0.012), q - 0.032, 0.46, 0.5475, 0.03);
    box(M.dark, a, p, c, p + 0.035, 0.8, 0.86, 0.014); for (let i = 1; i < 18; i++) lathe(M.dark, a + ((c - a) * i) / 18, p + 0.018, 0.46, [[0.009, 0], [0.016, 0.05], [0.009, 0.09], [0.017, 0.17], [0.009, 0.25], [0.015, 0.3], [0.009, 0.345]], 10);
    for (const x of [a + 0.02, c - 0.02]) { box(M.dark, x - 0.02, p, x + 0.02, q, 0.68, 0.73, 0.014); for (let i = 1; i < 6; i++) lathe(M.dark, x, p + ((q - p) * i) / 6, 0.46, [[0.009, 0], [0.016, 0.05], [0.009, 0.1], [0.016, 0.16], [0.009, 0.22]], 10); for (const y of [p + 0.02, q - 0.02]) k.chain(x, y, y < 16 ? 0.86 : 0.73, top - 0.2); }
    pillow(M.cover, a + 0.4, p + 0.2, 0.71, 0.42, 0.42, 0.15, 0, -1.15 + Math.PI); pillow(M.gold, c - 0.42, p + 0.2, 0.71, 0.42, 0.42, 0.15, 0.1, -1.15 + Math.PI); pillow(M.linen, c - 0.8, p + 0.22, 0.7, 0.4, 0.4, 0.14, -0.1, -1.1 + Math.PI); }
  k.diya(10.0, 19.66, 1.25); k.diya(12.8, 19.66, 1.25); k.uruli(11.4, 18.3, 0.95);
  model('chinese_armchair', 13.36, 18.82, 0.016, -Math.PI / 2, 0.9); model('chinese_armchair', 13.36, 20.02, 0.016, -Math.PI / 2, 0.9); model('brass_vase_03', 13.7, 19.42, 0.016, 0, 2.2);
  model('potted_plant_01', 9.92, 21.9, 0.016, 0.6, 1.15); model('potted_plant_02', 13.35, 21.6, 0.016, 2, 1.05); model('potted_plant_02', 9.98, 16.15, 0.016, 0, 1.1);
  for (const [x, y, z] of [[10.75, 20.35, 2.3], [12.05, 20.35, 2.3], [11.4, 18.3, 2.45]]) { model('brass_diya_lantern', x, y, z, 0.4, 2.1); lathe(M.brass, x, y, z + 0.76, [[0.004, 0], [0.004, 0.5], [0.004, top - 0.2 - z - 0.8], [0.05, top - 0.2 - z - 0.77]], 8); }
  return { ...k, floor: 1, box: [7.0, 15.55, 0, 14.0, 22.6, 4.08], lamps: [[10.75, 20.35, 2.38, 1.5], [12.05, 20.35, 2.38, 1.5], [11.4, 18.3, 2.53, 1.7], [8.3, 18, 3.2, 1.5], [11.07, 22.25, 2.2, 0.8]], centre: [11.6, 18.9, 1.6] };
}

export const ROOMS = { hotel: hotelRoom, reception };

// Every distinct set of pieces in a floor with the places it stands: [[kit, [matrix, ...]], ...]
export function flatten(root) {
  const out = new Map(), walk = (k, m) => { (out.get(k) ?? out.set(k, []).get(k)).push(m); for (const p of k.parts) walk(p.part, m.clone().multiply(new THREE.Matrix4().makeRotationY(p.turn).setPosition(p.x, p.z, -p.y))); };
  walk(root, new THREE.Matrix4()); return [...out];
}
// Where the two rooms with their own finer light are, and their lamps. Both rooms are built for this, so it is asked for in the worker.
export const roomFacts = () => Object.fromEntries(['hotel', 'reception'].map((n) => { const { box, lamps, centre } = ROOMS[n](); return [n, { box, lamps, centre }]; }));
