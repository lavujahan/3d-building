// The opening: clouds cover the screen for a moment, then the building at sunset, then the menu.
import * as THREE from 'three';
import { entrancesReady, prepareAll } from './interiors';
import { warmLift } from './lift';
import { calm, hero, live, persp, target, touch } from './rig';
import { S, set } from './store';

const CLOUDS = 1500, EXTRA = 800, SECS = 2.6;  // ms of clouds, counted from the moment the page opens, so loading is part of it; ms more at most while the entrance is still arriving; seconds of the building before the menu
const intro = { t: 0, from: 0, drawn: 0 };
function path(u: number, out: THREE.Vector3) { // a short, slowing move to the resting place
  const end = hero(), e = (1 - u) ** 2.6, sph = new THREE.Spherical().setFromVector3(end.pos.clone().sub(end.c)); sph.radius *= 1 + e * 0.22; sph.theta -= e * 0.3; return out.setFromSpherical(sph).add(end.c);
}
export function playIntro() { if (!live.controls) return; if (calm()) { set({ intro: null, evening: true }); return; } live.fly = null; intro.t = intro.from = intro.drawn = 0; set({ intro: 'wait', evening: true, floor: null, explode: 0, cut: null, quad: false, view: 'aerial' }); touch(); }
export function endIntro() { if (!S().intro) return; const { pos, c } = hero(); persp.position.copy(pos); target().copy(c); live.controls!.update(); set({ intro: null }); touch(); setTimeout(() => warmLift().catch(console.warn).then(prepareAll), 400); }
export function stepIntro(raw: number) {
  const s = S(); if (!s.intro) return; touch();
  // under the clouds a few pictures are drawn unseen, as the first ones are slow
  if (s.intro === 'wait') { const now = performance.now(); intro.from ||= now; if (++intro.drawn > 3 && now > CLOUDS && (entrancesReady() || now - intro.from > EXTRA)) set({ intro: 'play' }); } else intro.t += Math.min(raw, 0.1);
  const u = intro.t / SECS; if (u >= 1) return endIntro(); path(u, persp.position); target().copy(hero().c); persp.lookAt(target());
}
