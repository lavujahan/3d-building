// Cameras and the parts of the scene that change every frame, outside React so movement never re-renders the page.
import * as THREE from 'three';
import raw from '../building.json';
import { buildModel } from '../model.js';
import { buildSurroundings, places } from '../surroundings.js';
import { SHOTS } from '../tour.js';
import { stack } from './lod';
import { makeLabels } from './labels';
import { S, isInside, outdoors, set, type ViewName } from './store';

export interface Floor { name: string; level: number; height: number; clear: number; area: number; sqft: number; [k: string]: any }
export const data = raw as unknown as { floors: Floor[]; levels: number[]; site: any; roofs: any };
export const model = buildModel(data, true) as { floors: THREE.Group[]; roof: THREE.Group; site: THREE.Group; cover: THREE.Group };
export const whole = stack(model.floors);
export const around = buildSurroundings(data.site.plot[0]) as THREE.Group;
export const { overlay, labels, spots } = makeLabels(data, places);

export const FLAT = new Set<ViewName>(['front', 'pool', 'rear', 'ramp']);
export const VIEWS: Record<ViewName, [string, [number, number, number]]> = { aerial: ['Aerial 3D', [0.72, 0.62, 0.92]], iso: ['Isometric', [1, 1, 1]], area: ['Surroundings', [0.42, 0.62, 0.92]], front: ['Road front', [0, 0.04, 1]], pool: ['Pool side', [1, 0.04, 0]], rear: ['Rear', [0, 0.04, -1]], ramp: ['Ramp side', [-1, 0.04, 0]], top: ['Top', [0, 1, 0.0001]] };

export const persp = new THREE.PerspectiveCamera(38, 1, 0.1, 2200), isoCam = new THREE.OrthographicCamera();
interface Orbit { target: THREE.Vector3; enableDamping: boolean; dampingFactor: number; minPolarAngle: number; maxPolarAngle: number; getAzimuthalAngle(): number; update(): void }
type Fly = { t: number; turn: [number, number] } | { t: number; p0: THREE.Vector3; p1: THREE.Vector3; c0: THREE.Vector3; c1: THREE.Vector3 };
// live: values that change from frame to frame
export const live = { controls: null as Orbit | null, fly: null as Fly | null, dirty: 3, invalidate: () => {}, shadows: () => {}, after: null as ((cam: THREE.Camera) => void) | null, tourT: 0, W: 1, H: 1, moved: 0, side: 0 };   // moved: when the picture last changed; side: px the scene stands to the right, to clear the details panel
export const touch = () => { live.dirty = 3; live.moved = performance.now(); live.invalidate(); };
export const target = () => live.controls!.target;
// The end of a glide. The controls go on creeping by less than a pixel for seconds; this drops what is left, so the picture comes to rest once.
let resting = false; export const moved = () => { if (!resting) touch(); };
export function rest() {
  const k = live.controls; if (!k?.enableDamping) return; const p = persp.position.clone(), c = k.target.clone(); resting = true;
  k.enableDamping = false; k.update(); persp.position.copy(p); k.target.copy(c); k.update(); k.enableDamping = true; resting = false;
}
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const rad = THREE.MathUtils.degToRad;

export function subject() {                    // what the camera should frame: centre and radius
  const s = S();
  if (s.view === 'area') return { c: new THREE.Vector3(10, 0, 0), r: 112 };
  if (s.floor !== null) { const z = data.floors[s.floor].level, b = s.floor === 0; return { c: new THREE.Vector3(b ? 12 : 10, z + 1, b ? -13 : -11), r: b ? 18 : s.floor > 4 ? 14 : 15.5 }; }
  const top = 34 + s.explode * 9; return { c: new THREE.Vector3(10, top / 2 - 1, -11), r: Math.max(20, top / 2 + 3) };
}
export const lift = () => (innerWidth < 760 ? 70 : 62);   // px the scene is raised so the toolbars don't cover it
function pose(name: ViewName, dir?: [number, number, number]) {                // where the camera stands for a view
  const s = S(), { c, r } = subject(), d = new THREE.Vector3(...(dir ? dir : name === 'aerial' && s.floor !== null ? [0.5, 1.25, 0.8] as const : VIEWS[name][1])).normalize(), half = rad(persp.fov / 2);
  const dist = (r * (name === 'iso' && s.floor === null ? 1.24 : 1.08)) / Math.sin(Math.min(Math.atan(Math.tan(half) * (s.quad ? 0.68 : 1 - (2 * lift()) / innerHeight)), Math.atan((Math.tan(half) * innerWidth) / innerHeight)));
  return { c, pos: c.clone().addScaledVector(d, Math.min(dist, 620)) };
}
export const hero = () => pose('aerial', [0.78, 0.2, 1]);   // where the opening ends: low enough to see the sky
export function goto(name: ViewName, instant = false) {
  if (S().view !== name) set({ view: name }); const k = live.controls; if (!k) return;
  k.enableDamping = name !== 'iso'; k.minPolarAngle = 0; k.maxPolarAngle = Math.PI * 0.55; const { c, pos } = pose(name);
  if (instant || calm()) { live.fly = null; persp.position.copy(pos); k.target.copy(c); k.update(); } else live.fly = { t: 0, p0: persp.position.clone(), p1: pos, c0: k.target.clone(), c1: c };
  touch();
}

// ---- isometric: a parallel camera that follows persp, so turning, zooming and panning work as in the other views
export const ISO_TILT = Math.acos(1 / Math.sqrt(3));
export const isoOn = () => { const s = S(); return s.view === 'iso' && !s.quad && !isInside(s); };
const halfHeight = () => persp.position.distanceTo(target()) * Math.tan(rad(persp.fov / 2)), away = () => persp.position.clone().sub(target()).normalize();
export function syncIso() {
  const { W, H } = live, d = Math.max(400, persp.position.distanceTo(target()) * 1.7), hh = halfHeight(), hw = (hh * W) / H;
  Object.assign(isoCam, { left: -hw, right: hw, top: hh, bottom: -hh, near: 1, far: d + 1400 }); isoCam.userData.d = d; isoCam.position.copy(target()).addScaledVector(away(), d); isoCam.lookAt(target()); isoCam.setViewOffset(W, H, -live.side, lift(), W, H); isoCam.updateMatrixWorld(); return isoCam;
}
export function isoPhotoCam() {                // Photo needs a perspective camera: a very long lens from far away looks the same
  const c = new THREE.PerspectiveCamera(2, live.W / live.H, 1, 10), d = halfHeight() / Math.tan(rad(1));
  c.position.copy(target()).addScaledVector(away(), d); c.lookAt(target()); c.near = Math.max(1, d - 600); c.far = d + 1400; c.userData.back = d - persp.position.distanceTo(target()); c.updateProjectionMatrix(); c.updateMatrixWorld(); return c;
}
export function snapIso() {                    // after a turn, settle on the nearest of the four true isometric corners
  if (!isoOn() || live.fly) return; const from = live.controls!.getAzimuthalAngle(), q = Math.PI / 2, to = Math.round((from - q / 2) / q) * q + q / 2;
  if (Math.abs(to - from) > 0.001) { live.fly = { t: calm() ? 1 : 0, turn: [from, to] }; touch(); }
}
const ease = (t: number) => t * t * (3 - 2 * t);
export function stepFly(raw: number) {
  const f = live.fly; if (!f) { if (isoOn()) live.controls!.minPolarAngle = live.controls!.maxPolarAngle = ISO_TILT; return; }
  if ('turn' in f) { f.t = Math.min(1, f.t + Math.min(raw, 0.15) / 0.4); persp.position.setFromSphericalCoords(persp.position.distanceTo(target()), ISO_TILT, f.turn[0] + (f.turn[1] - f.turn[0]) * ease(f.t)).add(target()); }
  else { f.t = Math.min(1, f.t + Math.min(raw, 0.15) / 1.15); const e = f.t < 0.5 ? 4 * f.t ** 3 : 1 - (-2 * f.t + 2) ** 3 / 2; persp.position.lerpVectors(f.p0, f.p1, e); target().lerpVectors(f.c0, f.c1, e); }
  if (f.t === 1) live.fly = null; touch();
}
export const activeCamera = () => (isoOn() ? syncIso() : persp);

// ---- guided tour: the camera's place along the current stop
export const TOTAL = SHOTS.reduce((a: number, q: any) => a + q.secs, 0);
export function placeTour(i: number, t: number) {
  const q = SHOTS[i] as any, u = Math.min(1, t / q.secs), e = 0.35 * u + 0.65 * ease(u), z = data.floors[q.floor].level, at = (a: number[], b: number[]) => new THREE.Vector3(a[0] + (b[0] - a[0]) * e, z + a[2] + (b[2] - a[2]) * e, -(a[1] + (b[1] - a[1]) * e));
  persp.position.copy(at(q.from, q.to)); persp.lookAt(at(q.look, q.lookTo));
}
export const indoors = () => { const s = S(); return !outdoors(s) && (s.tour === null || !(SHOTS[s.tour] as any).all); };
