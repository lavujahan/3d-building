// Makes the look-around room pictures. Runs only from tools/rooms.html, driven by tools/rooms.mjs.
import * as THREE from 'three';
import { createRoot } from 'react-dom/client';
import { SHOTS } from '../tour.js';
import { SIDES, takeAround } from '../around.js';
import { thumb } from '../photo.js';
import { draw, lights, room } from './draw';
import { engine } from './engine';
import { loadFloor, spaceOf } from './interiors';
import { forceNear } from './lod';
import { photoLight } from './photoLight';
import { data, persp } from './rig';
import { ROOM_VIEWS, yawOf, type RoomView } from './rooms360';
import { set } from './store';
import { Viewer } from './Viewer';

createRoot(document.getElementById('root')!).render(<Viewer />);
const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms)), deck = SHOTS.findIndex((q: any) => q.name === 'Pool deck'), roof = SHOTS.findIndex((q: any) => q.name === 'Breakfast terrace');
async function enter(r: RoomView) {           // photo: true keeps the viewer still while pictures are taken
  set({ photo: true, floor: r.from, walk: !r.open, tour: r.open ? (r.from === 4 ? deck : roof) : null }); loadFloor(r.from); for (let i = 0; !spaceOf(r.from); i++) { if (i > 150) throw new Error('The floor did not load.'); await wait(200); }
  if (r.from !== last) for (let still = 0, n = -1; still < 5;) { await wait(500); const now = performance.getEntriesByType('resource').length; still = now === n ? still + 1 : 0; n = now; }
  last = r.from; forceNear(true); persp.fov = 90; persp.position.set(r.at[0], data.levels[r.from] + (r.up ?? 0) + 1.55, -r.at[1]); return engine;
}
let last = -1;
const live = (yaw: number, pitch = 0) => { persp.rotation.set(pitch, yaw, 0, 'YXZ'); persp.updateMatrixWorld(true); for (let i = 0; i < 40; i++) draw(engine.gl, engine.scene); return engine.gl.domElement; };
const api = {
  ids: ROOM_VIEWS.map((r) => r.id), ready: () => !!engine.gl && !!lights.sun,
  async preview(id: string) {                  // quick look at the standing spot: front, left, back, right in the live view
    const r = ROOM_VIEWS.find((q) => q.id === id)!; await enter(r); const c = document.createElement('canvas'); c.width = 1200; c.height = 300; const g = c.getContext('2d')!; for (let i = 0; i < 4; i++) g.drawImage(live(yawOf(r) + (i * Math.PI) / 2), i * 300, 0, 298, 298); g.font = '22px sans-serif'; g.fillStyle = '#f0f'; g.fillText(id, 8, 26); return c.toDataURL('image/jpeg', 0.8);
  },
  async make(id: string, size: number, samples: number) {
    const r = ROOM_VIEWS.find((q) => q.id === id)!; await enter(r); live(yawOf(r)); const { gl, scene } = engine, light = photoLight(gl, scene);
    const { blobs, exposure } = await takeAround({ renderer: gl, scene, at: persp.position.clone(), yaw: yawOf(r), size, sun: lights.sun, evening: false, ...light, windows: r.open ? [] : light.windows, log: (m: string) => console.log(`[rooms] ${id} ${m} ${(performance.now() / 1000).toFixed(1)}`), exposure: r.open ? 1.15 : room ? gl.toneMappingExposure : 5, samples, live: r.open ? null : (c: THREE.Camera) => { const e = new THREE.Euler().setFromQuaternion(c.quaternion, 'YXZ'); return thumb(live(e.y)); } } as any);
    await Promise.all((blobs as Blob[]).map((b, i) => fetch(`/save/${id}/${SIDES[i][0]}.webp`, { method: 'POST', body: b }))); return exposure;
  },
};
Object.assign(window, { rooms: api });
