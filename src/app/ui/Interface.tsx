// Everything around the 3D picture.
import { lazy, memo, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { useProgress } from '@react-three/drei';
import { useShallow } from 'zustand/react/shallow';
import { SHOTS } from '../../tour.js';
import * as act from '../actions';
import { data, live, touch, VIEWS, TOTAL } from '../rig';
import { isInside, S, set, useViewer, type ViewName } from '../store';
import { keys } from '../walk';
import { refresh } from '../interiors';
import { endIntro } from '../intro';
import { roomsOn } from '../rooms360';
import { Contact } from './Contact';
import { Hint } from './Hint';
import { Markers } from './Markers';
import { Quick } from './Quick';
import { Opening } from './Opening';
import { Bar, Button, num, panel } from './parts';

const Details = lazy(() => import('./Details')), Info = lazy(() => import('./Info')), RoomCard = lazy(() => import('./RoomCard'));
const SHORT = ['B', 'G', '1', '2', '3', '4', '5', '6', '7', 'T'];

const Floors = memo(function Floors() {
  const floor = useViewer((s) => s.floor), rows: [number | null, string, string][] = [[null, 'All', 'Whole building'], ...[...SHORT.keys()].reverse().map((k): [number, string, string] => [k, SHORT[k], data.floors[k].name])];
  return <nav aria-label="Floors" className="fixed top-1/2 right-2 -translate-y-[54%] wide:right-4"><ul className="flex flex-col rounded-full border border-line bg-panel p-1">{rows.map(([k, short, name]) => <li key={short} className="group relative">
    <Button on={floor === k} aria-label={name} className="grid h-[30px] w-[34px] place-items-center !p-0 text-[13px] tabular-nums wide:h-[34px] wide:w-[38px]" onClick={() => { if (k === null) act.whole(); else act.chooseFloor(k); }}>{short}</Button>
    <span aria-hidden className="pointer-events-none absolute top-1/2 right-full mr-2 hidden -translate-y-1/2 rounded-full bg-panel px-3 py-1 text-[13px] whitespace-nowrap group-focus-within:block group-hover:block">{name}</span></li>)}</ul></nav>;
});
function Caption() {                           // what is on screen, in words
  const slider = useViewer((s) => !!s.cut || !!s.explode), floor = useViewer((s) => s.floor), f = floor === null ? null : data.floors[floor], rooms = roomsOn(floor).length;
  return <section aria-live="polite" className={`on-scene pointer-events-none fixed ${slider ? 'bottom-[136px]' : 'bottom-[92px]'} left-4 max-w-[min(420px,72vw)] text-white wide:left-6`}>
    <h2 className="font-title text-[26px] leading-tight wide:text-4xl">{f?.name ?? 'Whole building'}</h2><p className="mt-1">{f ? `${num(f.area)} m² (${num(f.sqft, 0)} sq ft)` : 'Basement, ground and 7 floors. 32 hotel rooms.'}</p><p className="mt-0.5 text-white/85">{!f ? 'Choose a floor to lift the roof off.' : rooms ? 'Tap a marker to look around the room.' : ''}</p>
    {f && <Button className="pointer-events-auto mt-2 border border-line bg-panel font-semibold text-accent [text-shadow:none]" onClick={() => set({ spec: true })}>Engineering details</Button>}</section>;
}
function Slider() {
  const { cut, cutPos, explode } = useViewer(useShallow((s) => ({ cut: s.cut, cutPos: s.cutPos, explode: s.explode }))); if (!cut && !explode) return null;
  return <Bar className="items-center !gap-2.5 !px-4 !py-[5px]"><label htmlFor="range" className="whitespace-nowrap">{cut ? 'Move the cut' : 'Spacing'}</label><input id="range" type="range" min={0} max={100} step="any" value={cut ? cutPos : explode * 16} onChange={(e) => act.slide(+e.target.value)} className="w-[min(300px,42vw)] accent-accent" />{cut && <Button onClick={act.turnCut}>Turn cut 90°</Button>}</Bar>;
}
// Every button in one row. It scrolls sideways: by finger, by wheel, or with the arrows that show at its ends on a computer.
function Row({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null), [ends, tell] = useState([false, false]);
  useEffect(() => {
    const el = box.current!, look = () => { const l = el.scrollLeft > 4, r = el.scrollLeft < el.scrollWidth - el.clientWidth - 4; tell((e) => (e[0] === l && e[1] === r ? e : [l, r])); }, wheel = (e: WheelEvent) => { if (el.scrollWidth <= el.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; e.preventDefault(); el.scrollLeft += e.deltaY; };
    look(); const size = new ResizeObserver(look); size.observe(el); el.addEventListener('scroll', look, { passive: true }); el.addEventListener('wheel', wheel, { passive: false }); return () => { size.disconnect(); el.removeEventListener('scroll', look); el.removeEventListener('wheel', wheel); };
  }, []);
  const arrow = (i: number) => ends[i] && <button type="button" aria-label={i ? 'More buttons' : 'Earlier buttons'} onClick={() => box.current!.scrollBy({ left: (i ? 1 : -1) * box.current!.clientWidth * 0.7, behavior: 'smooth' })} className={`absolute inset-y-0 z-1 hidden w-9 cursor-pointer rounded-full bg-solid text-lg hover:text-accent wide:block ${i ? 'right-0' : 'left-0'}`}>{i ? '›' : '‹'}</button>;
  return <div role="group" aria-label="Main menu" className="pointer-events-auto relative max-w-full overflow-hidden rounded-full border border-line bg-panel">{arrow(0)}
    <div ref={box} className="relative flex touch-pan-x gap-0.5 overflow-x-auto overscroll-contain p-1 [scrollbar-width:none]" style={{ maskImage: `linear-gradient(90deg, ${ends[0] ? '#0000, #000 44px' : '#000, #000'}, ${ends[1] ? '#000 calc(100% - 44px), #0000' : '#000'})` }}>{children}</div>{arrow(1)}</div>;
}
function Menus() {
  const s = useViewer(useShallow(({ view, walk, tour, quad, doll, evening, cut, explode, floor }) => ({ view, still: !walk && tour === null && !quad, walk, quad, doll, evening, cut: !!cut, explode: !!explode, floor })));
  const items: [string, boolean | undefined, () => void][] = [
    ['Walk inside', s.walk, act.toggleWalk], ['Tour', undefined, act.startTour], ['Open roof', s.doll, act.toggleDoll], ['Evening', s.evening, act.toggleEvening],
    ...(Object.keys(VIEWS) as ViewName[]).map((v): [string, boolean, () => void] => [VIEWS[v][0], s.still && s.view === v, () => act.chooseView(v)]),
    ['Cut view', s.cut, act.toggleCut], ['Floors apart', s.explode, act.toggleExplode], ['4 views', s.quad, act.toggleQuad]];
  return <footer className="pointer-events-none fixed inset-x-0 bottom-[23px] z-40 flex flex-col items-center gap-2 px-2.5 wide:px-4">
    {!s.walk && <Slider />}<Row>{items.map(([name, on, go]) => <Button key={name} on={on} onClick={go} className="shrink-0">{name}</Button>)}</Row>
  </footer>;
}
const STEPS: [string, string, string][] = [['KeyA', 'Step left', '◀'], ['KeyW', 'Walk forward', '▲'], ['KeyS', 'Walk back', '▼'], ['KeyD', 'Step right', '▶']];
const WalkPad = () => <div className="fixed bottom-[84px] left-1/2 -translate-x-1/2 text-center">
  <p className={`${panel} mb-1.5 px-3 py-[5px] text-xs whitespace-nowrap wide:text-sm`}>Drag to look. W A S D or the arrows to walk.</p>
  <div className="whitespace-nowrap">{STEPS.map(([k, name, sign]) => { const up = () => { keys.delete(k); }; return <button key={k} type="button" aria-label={name} className={`${panel} mx-0.5 h-[42px] w-[46px] touch-none select-none hover:bg-hover`} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); keys.add(k); touch(); }} onPointerUp={up} onPointerCancel={up}>{sign}</button>; })}</div>
</div>;
function Tour({ i }: { i: number }) {
  const q = SHOTS[i] as any, before = SHOTS.slice(0, i).reduce((a: number, w: any) => a + w.secs, 0);
  useEffect(() => { let id = 0; const bar = document.getElementById('tour-bar')!, fade = document.getElementById('tour-fade')!; const f = () => { const t = live.tourT; fade.style.opacity = String(Math.max(0, 1 - t / 0.4, 1 - (q.secs - t) / 0.4)); bar.style.transform = `scaleX(${(before + t) / TOTAL})`; id = requestAnimationFrame(f); }; f(); return () => cancelAnimationFrame(id); }, [q, before]);
  return <><div id="tour-fade" className="pointer-events-none fixed inset-0 bg-[#120d09]" /><div className={`${panel} fixed bottom-7 left-1/2 flex w-[min(440px,calc(100%-24px))] -translate-x-1/2 items-center justify-between overflow-hidden pt-2.5 pr-2.5 pb-[13px] pl-[18px]`}>
    <div><span className="text-mute">{data.floors[q.floor].name}</span><b className="block text-xl font-bold">{q.name}</b></div><Button onClick={act.stopTour}>Stop tour</Button><i id="tour-bar" className="absolute bottom-0 left-0 h-1 w-full origin-left bg-accent" /></div></>;
}
function Loading() {                           // shown while a floor's furniture and light arrive
  const { active, progress } = useProgress(), busy = useViewer((s) => s.busy); useEffect(() => { if (!active) refresh(); }, [active]); if (!active && !busy) return null;
  return <div role="status" className="pointer-events-none fixed inset-x-0 top-0 h-[3px] bg-accent/20"><span className="sr-only">Loading</span><div className="h-full origin-left bg-accent transition-transform duration-300" style={{ transform: `scaleX(${active ? progress / 100 : 0.7})` }} /></div>;
}
export function Interface() {
  const { inside, walk, tour, quad, spec, info, floor, room, intro } = useViewer(useShallow((s) => ({ inside: isInside(s), walk: s.walk, tour: s.tour, quad: s.quad, spec: s.spec, info: s.info, floor: s.floor, room: s.room, intro: s.intro })));
  useEffect(() => { const esc = (e: KeyboardEvent) => { if (e.code !== 'Escape') return; const s = S(); if (s.intro) endIntro(); else if (s.room) set({ room: null }); else if (s.info) set({ info: null }); else if (s.spec) set({ spec: false }); else if (s.walk) act.setWalk(false); else if (s.tour !== null) act.stopTour(); }; addEventListener('keydown', esc); return () => removeEventListener('keydown', esc); }, []);
  // The menu is made during the opening, too faint to see but above the brown screen, as the browser does not draw what is covered. The browser needs up to a second to prepare its first drawing of it; left for later, that stopped the picture just when the visitor began to turn it.
  return <>
    {intro && <Opening />}
    <div inert={!!room || !!intro} className={`transition-opacity duration-400 ${intro ? 'relative z-60 opacity-[0.004]' : ''}`}>
      <header className="on-scene pointer-events-none fixed top-3 left-4 text-white wide:top-5 wide:left-6"><h1 className="font-title text-lg leading-tight wide:text-xl">Commercial cum Hotel</h1><p className="text-[13px] text-white/85">Thondayad, Calicut</p></header>
      {quad && <div className="pointer-events-none fixed inset-0 grid grid-cols-2 grid-rows-2">{['Top', 'Road front', 'Pool side', '3D'].map((t, i) => <span key={t} className={`on-scene border border-[#8fa0a6] px-4 py-3 font-semibold text-white ${i === 1 ? 'text-left' : i % 2 ? 'text-right' : 'text-center'}`}>{t}</span>)}</div>}
      {tour !== null ? <Tour i={tour} /> : <><Markers /><Floors />{!quad && !inside && !spec && !info && <Caption />}<Menus /></>}
      <Contact />{tour === null && <Quick />}
      {walk && inside && <WalkPad />}
      <p className="pointer-events-none fixed inset-x-0 bottom-0 bg-[#1a151199] text-center text-[9.5px] leading-4 whitespace-nowrap wide:text-[11px]">Map data © <a className="pointer-events-auto underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>, <a className="pointer-events-auto underline" href="https://sites.research.google/open-buildings/" target="_blank" rel="noopener">Google Open Buildings</a>. Trees: <a className="pointer-events-auto underline" href="https://registry.opendata.aws/dataforgood-fb-forests/" target="_blank" rel="noopener">Meta, WRI</a><span className="max-wide:hidden">. Neighbouring building heights are estimates.</span></p>
    </div>
    <Suspense fallback={null}>{info && <Info key={info} />}{spec && floor !== null && <Details key={floor} k={floor} />}{room && floor !== null && <RoomCard id={room} floor={floor} />}</Suspense>
    {!intro && <><Hint /><Loading /></>}
  </>;
}
