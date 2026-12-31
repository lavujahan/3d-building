// What each button does.
import { SHOTS } from '../tour.js';
import { goto, live, persp, touch } from './rig';
import { loadFloor } from './interiors';
import { changeFloor } from './lift';
import { ROOM_VIEWS, yawOf } from './rooms360';
import { isInside, S, set, type ViewName } from './store';
import { forCut, forEvening, forFloor, forInside, forQuad, forWhole, whenReady } from './shaders';
import { isOut, look, spawn } from './walk';

const lens = (fov: number) => { persp.fov = fov; persp.updateProjectionMatrix(); };
export function setWalk(on: boolean) {
  if (S().tour !== null) endTour();
  if (on) { set({ walk: true, quad: false, cut: null, explode: 0, floor: S().floor ?? 1 }); lens(68); spawn(); set({ out: isOut() }); touch(); }
  else { lens(38); set({ walk: false, out: false }); goto('aerial', true); }
}
export const toggleWalk = () => { if (S().walk) setWalk(false); else whenReady(forInside, () => setWalk(true)); };
export const toggleEvening = () => whenReady(forEvening, () => set({ evening: !S().evening }));
export function leave() { if (S().walk) setWalk(false); if (S().tour !== null) stopTour(); }
export const whole = () => whenReady(forFloor(null), () => { leave(); pick(null); });
function pick(k: number | null) {
  if (S().tour !== null) stopTour();
  if (S().walk) { if (k === null) { setWalk(false); set({ floor: null }); goto('aerial'); return; } set({ floor: k }); spawn(); set({ out: isOut() }); touch(); return; }
  changeFloor(k); set(k === null ? { floor: null } : { floor: k, explode: 0, cut: null }); const v = S().view; goto(k !== null && (v === 'top' || v === 'iso') ? v : k === null && v === 'iso' ? 'iso' : 'aerial');
}
// Choosing a floor also opens its engineering details. On a phone they would cover the whole screen, so there the button beside the floor name opens them.
export const chooseFloor = (k: number) => whenReady(forFloor(k), () => { if (S().floor !== k || isInside(S())) pick(k); if (!S().doll && innerWidth > 760) set({ spec: true }); });
export const chooseView = (v: ViewName) => (v === 'area' ? whenReady(forWhole, () => show(v)) : show(v));
function show(v: ViewName) { leave(); set({ quad: false, view: v, ...(v === 'area' ? { floor: null, cut: null, explode: 0 } : {}) }); goto(v); }
const flat = () => (S().view === 'iso' ? 'iso' : 'aerial');
export const toggleDoll = () => whenReady(() => forFloor(S().doll ? null : S().floor ?? 5)(), doll);
function doll() { leave(); const on = !S().doll; if (on && S().floor === null && !S().quad && !S().cut && !S().explode) changeFloor(5); else if (!on) changeFloor(null); set({ quad: false, cut: null, explode: 0, spec: false, floor: on ? S().floor ?? 5 : null }); set({ doll: on }); goto('aerial'); }
export const toggleCut = () => whenReady(forCut, cut);
function cut() { leave(); const on = !S().cut; set(on ? { cut: 'x', explode: 0, floor: null, cutPos: 25.4 } : { cut: null }); goto(on ? 'pool' : 'aerial'); }
export function turnCut() { const x = S().cut !== 'x'; set({ cut: x ? 'x' : 'y', cutPos: x ? 25.4 : 70 }); goto(x ? 'pool' : 'front'); }
export const toggleExplode = () => whenReady(forWhole, explode);
function explode() { leave(); set(S().explode ? { explode: 0 } : { explode: 3, cut: null, floor: null }); goto(flat()); }
export const toggleQuad = () => whenReady(forQuad, quad);
function quad() { leave(); set({ quad: !S().quad }); goto('aerial', true); }
export function slide(v: number) { set(S().cut ? { cutPos: v } : { explode: Math.max(0.3, v / 16) }); }

export const startTour = () => whenReady(forInside, tour);
function tour() { if (S().walk) setWalk(false); live.fly = null; lens(innerWidth < innerHeight ? 80 : 62); showStop(0); }
export function showStop(i: number) {
  if (i >= SHOTS.length) return stopTour(); live.tourT = 0; set({ quad: false, cut: null, explode: 0, tour: i, floor: SHOTS[i].floor });
  for (const q of SHOTS.slice(i, i + 5)) loadFloor(q.floor); touch();
}
function endTour() { set({ tour: null }); lens(38); }
export function stopTour() { endTour(); set({ floor: null }); goto('aerial', true); }

export const walkIn = (id: string) => whenReady(forInside, () => stand(id));
function stand(id: string) {           // from a room's picture card: stand in the same spot
  const r = ROOM_VIEWS.find((q) => q.id === id)!; setWalk(true); persp.position.x = r.at[0]; persp.position.z = -r.at[1]; look.yaw = yawOf(r); touch();
}
