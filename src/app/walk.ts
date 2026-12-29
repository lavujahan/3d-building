// Walking: keys, looking around, and what stops you.
import { solids } from '../interior.js';
import { DOOR, groundAt, outSolids } from '../entrance.js';
import { data, live, persp, touch } from './rig';
import { S, set } from './store';
type Ring = [number, number][];
export const keys = new Set<string>(), look = { yaw: 0, pitch: 0 };
export const SPAWN = [[8, 12], [9.565, -5.9], [11, 3], [11, 3], [10.5, 3], [7.5, 7], [7.5, 7], [7.5, 7], [7.5, 7], [7.3, 3]];
export const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
const inside = (x: number, y: number, r: Ring) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [d, e] = r[j]; if (b > y !== e > y && x < ((d - a) * (y - b)) / (e - b) + a) c = !c; } return c; };
export const inPolys = (x: number, y: number, ps: Ring[][]) => ps.some(([e, ...h]) => inside(x, y, e) && !h.some((q) => inside(x, y, q)));
export const isOut = () => S().floor === 1 && !inside(persp.position.x, -persp.position.z, data.floors[1].slab[0][0]);
const openAir = (x: number, y: number) => S().floor === 1 && !inside(x, y, data.floors[1].slab[0][0]) && inside(x, y, data.site.plot[0]) && !inPolys(x, y, data.site.rampPoly) && !inPolys(x, y, data.site.fence);
const near = ([a, b, c, d]: number[], x: number, y: number) => x > a - 0.18 && x < c + 0.18 && y > b - 0.18 && y < d + 0.18;
export function blocked(x: number, y: number) {
  const k = S().floor!, f = data.floors[k]; if (k === 1 && (outSolids as number[][]).some((s) => near(s, x, y))) return true;
  for (let i = 0; i < 8; i++) {
    const px = x + Math.cos((i * Math.PI) / 4) * 0.22, py = y + Math.sin((i * Math.PI) / 4) * 0.22;
    if ((!inPolys(px, py, f.slab) && !openAir(px, py)) || inPolys(px, py, f.walls) || inPolys(px, py, f.wallsOut) || inPolys(px, py, f.cols) || (f.low && inPolys(px, py, f.low))) return true;
    if (k === 4 && px > 14.15) return true;     // the raised deck is reached by steps
  }
  if ((solids as unknown as number[][][])[k].some((s) => s[4] > 0.25 && near(s, x, y))) return true;
  if (k === 1 && Math.abs(y - 0.11) < 0.9 && x > DOOR[0] + 0.55 && x < DOOR[1] - 0.55) return false;   // through the main doors
  return f.win.some(([a, b, c, d]: number[]) => { const L2 = (c - a) ** 2 + (d - b) ** 2, t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / L2)); return Math.hypot(x - a - t * (c - a), y - b - t * (d - b)) < 0.3; });
}
export function spawn() { const k = S().floor!, [x, y] = SPAWN[k]; persp.position.set(x, (k === 1 ? groundAt(x, y) : data.floors[k].level) + 1.62, -y); look.yaw = 0; look.pitch = -0.04; keys.clear(); live.fly = null; }
export function stepWalk(dt: number) {
  const on = (a: string, b: string) => (keys.has(a) || keys.has(b) ? 1 : 0), f = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'), s = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft');
  if (f || s) {
    const v = (2.6 * dt) / Math.hypot(f, s), sn = Math.sin(look.yaw), cs = Math.cos(look.yaw), dx = (-sn * f + cs * s) * v, dy = (cs * f + sn * s) * v, x = persp.position.x, y = -persp.position.z;
    if (!blocked(x + dx, y)) persp.position.x += dx; if (!blocked(persp.position.x, y + dy)) persp.position.z -= dy; touch();
  }
  if (S().floor === 1) { const to = groundAt(persp.position.x, -persp.position.z) + 1.62, h = persp.position.y; if (Math.abs(to - h) > 0.002) { persp.position.y += (to - h) * Math.min(1, dt * 9); touch(); } }
  const o = isOut(); if (o !== S().out) set({ out: o }); persp.rotation.set(look.pitch, look.yaw, 0, 'YXZ');
}
