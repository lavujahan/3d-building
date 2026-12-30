// Detailed floors: loaded the first time they are needed, then kept.
import * as THREE from 'three';
import { openFloor, spaces, forget, assemble } from '../realrooms.js';
import { SPACE } from '../spaces.js';
import { phone } from '../device.js';
import { ENTRANCES } from '../entrance.js';
import { upload, warm } from './draw';
import { addLevels, flatten, merge, shapesOf } from './lod';
import { around, data, live, model, touch } from './rig';
import { S, set } from './store';

export interface Space { name: string; root: THREE.Group; tops: THREE.Object3D[] }
const prepared = new Set<string>();            // floors whose light shapes and materials are ready to draw
export const spaceOf = (k: number | null): Space | null => (k !== null && prepared.has(SPACE[k] as string) ? (spaces as any)[SPACE[k] as string] : null);
export const refresh = () => { live.shadows(); forget(); touch(); };
const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
// Waits until nobody has moved the view for a moment, so work in the background never makes the picture stop. Not for longer than max ms, nor once it is wanted now.
async function quiet(now: () => boolean, max = 20000) { const from = performance.now(); while (performance.now() - from < max && !now() && (live.held || performance.now() - live.moved < 700 || S().lifting)) await wait(100); }
export function loadFloor(k: number) {         // the simple furniture stays until the light version is complete, so moving around stays smooth meanwhile
  const shown = () => S().floor === k, pause = () => quiet(shown);
  openFloor(k, data, () => {
    const name = SPACE[k] as string, s = (spaces as any)[name] as Space; s.root.position.y = data.levels[k]; merge(s.root, s.tops);
    addLevels(s.root, undefined, undefined, pause).catch(console.warn).then(pause).then(() => warm(s.root)).then(() => upload(s.root, shapesOf, pause)).catch(console.warn).then(() => { prepared.add(name); if (shown()) { set({ loaded: S().loaded + 1 }); refresh(); } });   // a floor nobody is looking at changes nothing on the screen
  }, pause);
}
// While nobody is moving the view, the floors are made ready one by one, so that opening them is instant. Not on phones, to save data and memory.
export async function prepareAll() {
  if (phone || innerWidth <= 760 || (navigator as any).connection?.saveData) return;
  for (const k of [6, 1, 4, 5, 2, 9]) { while (live.held || performance.now() - live.moved < 1500 || document.hidden || S().lifting || S().photo) await wait(500); loadFloor(k); for (let i = 0; !spaceOf(k) && i < 60; i++) await wait(500); }
}
let begun = false, settled = false; export const entrancesReady = () => settled;
export function loadEntrances() {
  if (begun) return; begun = true; const e = ENTRANCES() as any;
  Promise.all([assemble(e.gateway, 'gateway'), assemble(e.porches, 'porches')]).then(async ([g, p]: any[]) => {
    merge(g.root, g.tops); merge(p.root, p.tops); model.site.add(g.root); model.floors[1].add(p.root); const cars = model.floors[0].userData.furniture as THREE.Object3D;
    await Promise.all([addLevels(g.root), addLevels(p.root), addLevels(cars), addLevels(around.getObjectByName('Neighbours')!, 60, 0.04)]); await flatten(g.root); await flatten(p.root); refresh(); settled = true;
  }).catch((e) => { settled = true; console.error(e); });
}
