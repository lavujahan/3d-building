// The lamps and windows that light a photo taken from where the camera is.
import type * as THREE from 'three';
import { SHOTS } from '../tour.js';
import { lamps } from '../interior.js';
import { room, roomLight } from './draw';
import { data, persp } from './rig';
import { isInside, S } from './store';
import { inPolys } from './walk';

export function photoLight(gl: THREE.WebGLRenderer, scene: THREE.Scene) {
  const s = S(), inside = isInside(s), stop = s.tour === null ? null : (SHOTS[s.tour] as any);
  roomLight(gl, scene); const p = persp.position, dist = (a: number[]) => Math.hypot(a[0] - p.x, a[1] + p.z), lv = s.floor === null ? 0 : data.levels[s.floor];
  const all = s.floor === null ? [] : room ? [...room.lamps].sort((a, b) => dist(a) - dist(b)).slice(0, 8).map(([x, y, z, i]) => [x, lv + z, -y, i]) : (lamps as unknown as number[][][])[s.floor].map(([x, y, z]) => [x, lv + z, -y, 0.9]);
  const windows: object[] = []; if (inside && !stop?.all) for (const [x0, y0, x1, y1, sill, head] of [...data.floors[s.floor!].win, ...(s.floor === 1 ? [[14.05, 16.15, 14.05, 18.18, 0, 2.4]] : [])]) {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, h = (sill + head) / 2; if (Math.hypot(cx - p.x, cy + p.z) > 9) continue; let nx = y1 - y0, ny = x0 - x1; const len = Math.hypot(nx, ny); nx /= len; ny /= len; if (!inPolys(cx + nx * 0.6, cy + ny * 0.6, data.floors[s.floor!].slab)) { nx = -nx; ny = -ny; }
    windows.push({ width: len, height: head - sill, at: [cx - nx * 0.12, lv + h, -(cy - ny * 0.12)], to: [cx + nx, lv + h, -(cy + ny)] });
  }
  return { lamps: all, windows };
}
