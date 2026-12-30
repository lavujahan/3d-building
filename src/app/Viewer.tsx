// The canvas. It draws only when something changes, and lowers its resolution while moving if the computer is slow. A phone keeps one resolution, moving or still: changing it resizes the canvas, which blinks.
import { useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { SHOTS } from '../tour.js';
import { phone } from '../device.js';
import { begin, draw, fit, scaled } from './draw';
import { chooseFloor, showStop } from './actions';
import { activeCamera, FLAT, goto, isoOn, live, model, moved, persp, placeTour, rest, snapIso, stepFly, touch } from './rig';
import { engine } from './engine';
import { lodStats } from './lod';
import { hidden, playIntro, stepIntro } from './intro';
import { stepLift } from './lift';
import { Scene } from './Scene';
import { isInside, S, useViewer } from './store';
import { keys, look, MOVE, stepWalk } from './walk';

// Slow computer: lower the drawing resolution one step at a time until movement is smooth. Once the view has been still for REST ms it is redrawn at full resolution; not sooner, or the picture would jump between sharp and soft at every click of the wheel.
const FULL = Math.min(devicePixelRatio, phone ? 1.6 : 2), STEPS = (phone ? [FULL, 1.25, 1, 0.8] : [FULL, 1, 0.8, 0.65]).filter((r, i, a) => !i || r < a[i - 1]), REST = 300, RETRY = 60000;
const pace = { step: 0, slow: 0, run: 0, sharp: true, idle: true, beat: 1 / 60, last: 0, drawn: 0, lowered: 0, timer: 0 };
function measureBeat() { let n = 0, last = 0, best = 1; const f = (t: number) => { if (last) best = Math.min(best, (t - last) / 1000); last = t; if (++n < 40) requestAnimationFrame(f); else pace.beat = Math.min(1 / 30, Math.max(1 / 240, best)); }; requestAnimationFrame(f); }   // the screen's own frame time
function ratio(gl: THREE.WebGLRenderer, full: boolean) { pace.sharp = full; const r = STEPS[full ? 0 : pace.step]; if (scaled(r / FULL)) return; if (gl.getPixelRatio() !== r) { gl.setPixelRatio(r); fit(); } }
function judge(raw: number) { if (raw > 0.2) { pace.run = pace.slow = 0; return; } pace.run++; if (raw > pace.beat * 1.3 + 0.001) pace.slow++; if (pace.run >= 24) { if (pace.slow > 13 && pace.step < STEPS.length - 1) { pace.step++; pace.lowered = performance.now(); pace.sharp = true; } pace.run = pace.slow = 0; } }

// Phone: only when it stays under about 35 pictures a second does it go one step coarser, and then for good. The new size empties the canvas, so it is drawn again at once.
function judgePhone(gl: THREE.WebGLRenderer, scene: THREE.Scene, raw: number) {
  if (S().intro || raw > 0.25) { pace.run = pace.slow = 0; return; } pace.run++; if (raw > 0.028) pace.slow++;
  if (pace.run >= 30) { if (pace.slow > 20 && pace.step < STEPS.length - 1) { gl.setPixelRatio(STEPS[++pace.step]); draw(gl, scene); } pace.run = pace.slow = 0; }
}
// Turning glides to a stop in the same time on every screen, however many pictures a second it manages.
const GLIDE = phone ? 0.86 : 0.95, STILL = 1.5e-4, was = { p: new THREE.Vector3(), c: new THREE.Vector3(), going: false };
function glide() {
  const k = live.controls; if (!k || isInside(S()) || S().intro || live.fly) return; const by = (was.p.distanceTo(persp.position) + was.c.distanceTo(k.target)) / Math.max(1, persp.position.distanceTo(k.target)); was.p.copy(persp.position); was.c.copy(k.target);
  if (by > STILL) { was.going = true; touch(); } else if (was.going) { was.going = false; rest(); }
}

export const stats = { frames: 0, ms: 0 };
function Loop() {
  const gl = useThree((s) => s.gl), scene = useThree((s) => s.scene), size = useThree((s) => s.size), invalidate = useThree((s) => s.invalidate);
  useEffect(() => { live.invalidate = () => invalidate(); measureBeat(); touch(); if (import.meta.env.DEV) Object.assign(window, { __app: { S, live, gl, renderer: gl, scene, persp, goto, pace, stats, lodStats, draw: () => draw(gl, scene) } }); }, [gl, scene, invalidate]);
  useEffect(() => { live.W = size.width; live.H = size.height; persp.aspect = size.width / size.height; gl.setPixelRatio(phone ? STEPS[pace.step] : FULL); scaled(1); pace.sharp = true; fit(); touch(); }, [gl, size]);
  const step = () => { const now = performance.now(), raw = pace.idle ? pace.beat : (now - pace.last) / 1000; pace.last = now; return raw; };
  const raw = useRef(0);
  useFrame(() => {                             // before the orbit controls
    raw.current = step(); const s = S(); if (s.photo) return; if (live.controls) live.controls.dampingFactor = 1 - GLIDE ** Math.min(6, raw.current * 60); if (live.controls) { stepFly(raw.current); stepIntro(raw.current); } stepLift(raw.current);
    if (s.tour !== null) { const q = SHOTS[s.tour]; live.tourT += Math.min(raw.current, 0.25); if (live.tourT >= q.secs) showStop(s.tour + 1); const t = S().tour; if (t !== null) { placeTour(t, live.tourT); touch(); } }
    else if (s.walk) { stepWalk(Math.min(raw.current, 0.1)); if (keys.size) touch(); }
  }, -2);
  useFrame(() => {                             // draws; Fiber leaves drawing to the highest number
    if (S().photo) { pace.idle = true; return; } glide();
    if (hidden()) return;                      // still behind the brown screen, and not ready to be drawn
    if (live.dirty > 0) { live.dirty--; if (!phone && pace.sharp && pace.step) ratio(gl, false); const t = pace.drawn = performance.now(); draw(gl, scene); stats.frames++; stats.ms += performance.now() - t; if (!pace.idle) { if (phone) judgePhone(gl, scene, raw.current); else judge(raw.current); } pace.idle = false; invalidate(); }
    else {
      const now = performance.now(); clearTimeout(pace.timer); if (!pace.sharp) { const left = REST - (now - pace.drawn); if (left > 0) pace.timer = window.setTimeout(invalidate, left + 5); else { ratio(gl, true); draw(gl, scene); if (pace.step && now - pace.lowered > RETRY) { pace.step--; pace.lowered = now; } } }   // now and then try a finer step again: the computer may only have been busy
      pace.idle = true;
    }
  }, 1);
  return null;
}
function Controls() {
  const still = useViewer((s) => isInside(s) || !!s.intro), ready = (c: unknown) => { if (c && live.controls !== c) { live.controls = c as typeof live.controls; goto('aerial', true); if (!document.title.startsWith('Room')) playIntro(); } };
  return <OrbitControls ref={ready as any} camera={persp} enabled={!still} enableDamping maxDistance={900} minDistance={3} onChange={moved} onEnd={snapIso} />;
}
function useWalking(el: HTMLElement | null) {
  useEffect(() => {
    if (!el) return; let drag: [number, number] | null = null, at = [0, 0]; const click = (e: MouseEvent) => { if (Math.hypot(e.offsetX - at[0], e.offsetY - at[1]) <= 5) pick(e.offsetX, e.offsetY); };
    const down = (e: PointerEvent) => { live.held = true; at = [e.offsetX, e.offsetY]; if (S().walk) { drag = [e.clientX, e.clientY]; el.setPointerCapture(e.pointerId); } else live.fly = null; }, up = () => { drag = null; live.held = false; };
    const move = (e: PointerEvent) => { if (!S().walk || !drag) return; look.yaw += (e.clientX - drag[0]) * 0.004; look.pitch = Math.max(-1.2, Math.min(1.2, look.pitch + (e.clientY - drag[1]) * 0.004)); drag = [e.clientX, e.clientY]; touch(); };
    const kd = (e: KeyboardEvent) => { if (S().walk && MOVE.includes(e.code)) { keys.add(e.code); e.preventDefault(); touch(); } }, ku = (e: KeyboardEvent) => keys.delete(e.code), clear = () => keys.clear();
    el.addEventListener('pointerdown', down, true); el.addEventListener('click', click); el.addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('blur', clear);
    return () => { el.removeEventListener('pointerdown', down, true); el.removeEventListener('click', click); el.removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', clear); };
  }, [el]);
}
function Walking() { useWalking(useThree((s) => s.gl.domElement)); return null; }

export function Viewer() {
  return <Canvas aria-label="3D model of the building" className="!fixed inset-0 touch-none" frameloop="demand" dpr={STEPS[0]} shadows={{ type: THREE.PCFShadowMap }} camera={persp as any} gl={{ antialias: true }} resize={{ debounce: 0 }}
    onCreated={({ gl, scene, size }) => { Object.assign(engine, { gl, scene }); live.W = size.width; live.H = size.height; begin(gl, scene); }}><Controls /><Walking /><Scene /><Loop /></Canvas>;
}
// A click (not a drag) on the building opens that floor. Only a click searches the shapes: Fiber's own events would search them on every turn of the wheel, which made zooming stick.
const ray = new THREE.Raycaster(), shown = (o: THREE.Object3D | null) => { for (; o; o = o.parent) if (!o.visible) return false; return true; }; ray.layers.enable(1);
function pick(x: number, y: number) {
  const s = S(); if (s.floor !== null || isInside(s) || s.intro || s.quad || s.cut || s.lifting) return;
  ray.setFromCamera(new THREE.Vector2((x / live.W) * 2 - 1, 1 - (y / live.H) * 2), activeCamera()); ray.near = !isoOn() && FLAT.has(s.view) ? persp.near : 0;   // aimed with the camera in use, which in Isometric is the parallel one
  const hit = ray.intersectObjects([...model.floors, model.roof], true).find((h) => shown(h.object)); if (!hit) return; let o: THREE.Object3D | null = hit.object; while (o && o.userData.k === undefined) o = o.parent; chooseFloor(o ? o.userData.k : 9);
}
