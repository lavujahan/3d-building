// The opening: a brown screen with the name for a moment, then the building at sunset, then the menu.
import * as THREE from 'three';
import { prepare } from './draw';
import { entrancesReady, prepareAll } from './interiors';
import { warmLift } from './lift';
import { calm, hero, live, persp, target, touch } from './rig';
import { S, set } from './store';

const TITLE = 1500, MOST = 20000, SECS = 2.6;  // ms the name shows at least, counted from the moment the page opens, so loading is part of it; ms at most while things are still being made ready; seconds of the building before the menu
let made = false; export const hidden = () => S().intro === 'wait' && !made;
// Everything heavy happens here, while there is nothing to turn yet. Anything left for later would stop the picture just when the visitor first moves it.
async function make() {
  const from = performance.now(), wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms)); while (!entrancesReady() && performance.now() - from < MOST / 2) await wait(50);
  path(0, persp.position); persp.lookAt(hero().c); persp.updateMatrixWorld(); await Promise.race([prepare().then(warmLift), wait(MOST / 2)]).catch(console.warn); made = true; touch();
}
const intro = { t: 0, drawn: 0 };
function path(u: number, out: THREE.Vector3) { // a short, slowing move to the resting place
  const end = hero(), e = (1 - u) ** 2.6, sph = new THREE.Spherical().setFromVector3(end.pos.clone().sub(end.c)); sph.radius *= 1 + e * 0.22; sph.theta -= e * 0.3; return out.setFromSpherical(sph).add(end.c);
}
export function playIntro() { if (!live.controls) return; live.fly = null; intro.t = intro.drawn = 0; set({ intro: 'wait', evening: true, floor: null, explode: 0, cut: null, quad: false, view: 'aerial' }); touch(); make(); }
export function endIntro() { if (!S().intro) return; const { pos, c } = hero(); persp.position.copy(pos); target().copy(c); live.controls!.update(); set({ intro: null }); touch(); setTimeout(prepareAll, 400); }
export function stepIntro(raw: number) {
  const s = S(); if (!s.intro) return; touch();
  if (!made) return;
  // under the brown screen a few pictures are drawn unseen, as the first ones are slow
  if (s.intro === 'wait') { const now = performance.now(); if (++intro.drawn > 3 && now > TITLE) { if (calm()) return endIntro(); set({ intro: 'play' }); } } else intro.t += Math.min(raw, 0.1);
  const u = intro.t / SECS; if (u >= 1) return endIntro(); path(u, persp.position); target().copy(hero().c); persp.lookAt(target());
}
