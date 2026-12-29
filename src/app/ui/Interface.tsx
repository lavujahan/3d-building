// Everything around the 3D picture.
import { lazy, memo, Suspense, useEffect, useRef, useState } from 'react';
import { useProgress } from '@react-three/drei';
import { useShallow } from 'zustand/react/shallow';
import { SHOTS } from '../../tour.js';
import * as act from '../actions';
import { data, live, touch, VIEWS, TOTAL } from '../rig';
import { isInside, S, set, useViewer, type ViewName } from '../store';
import { keys } from '../walk';
import { refresh } from '../interiors';
import { endIntro, playIntro } from '../intro';
import { roomsOn } from '../rooms360';
import { Markers } from './Markers';
import { Opening } from './Opening';
import { Bar, Button, num, panel } from './parts';

const Details = lazy(() => import('./Details')), Photo = lazy(() => import('./Photo')), RoomCard = lazy(() => import('./RoomCard'));
const SHORT = ['B', 'G', '1', '2', '3', '4', '5', '6', '7', 'T'];

const Floors = memo(function Floors() {
  const floor = useViewer((s) => s.floor), rows: [number | null, string, string][] = [[null, 'All', 'Whole building'], ...[...SHORT.keys()].reverse().map((k): [number, string, string] => [k, SHORT[k], data.floors[k].name])];
  return <nav aria-label="Floors" className="fixed top-1/2 right-2 -translate-y-[54%] wide:right-4"><ul className="flex flex-col rounded-full border border-line bg-panel p-1">{rows.map(([k, short, name]) => <li key={short} className="group relative">
    <Button on={floor === k} aria-label={name} className="grid h-[30px] w-[34px] place-items-center !p-0 text-[13px] tabular-nums wide:h-[34px] wide:w-[38px]" onClick={() => { if (k === null) { act.leave(); act.pick(null); } else act.chooseFloor(k); }}>{short}</Button>
    <span aria-hidden className="pointer-events-none absolute top-1/2 right-full mr-2 hidden -translate-y-1/2 rounded-full bg-panel px-3 py-1 text-[13px] whitespace-nowrap group-focus-within:block group-hover:block">{name}</span></li>)}</ul></nav>;
});
function Caption() {                           // what is on screen, in words
  const floor = useViewer((s) => s.floor), f = floor === null ? null : data.floors[floor], rooms = roomsOn(floor).length;
  return <section aria-live="polite" className="on-scene pointer-events-none fixed bottom-[92px] left-4 max-w-[min(420px,72vw)] text-white wide:bottom-8 wide:left-6">
    <h2 className="font-title text-[26px] leading-tight wide:text-4xl">{f?.name ?? 'Whole building'}</h2><p className="mt-1">{f ? `${num(f.area)} m² (${num(f.sqft, 0)} sq ft)` : 'Basement, ground and 7 floors. 32 hotel rooms.'}</p><p className="mt-0.5 text-white/85">{!f ? 'Choose a floor to lift the roof off.' : rooms ? 'Tap a marker to look around the room.' : ''}</p>
    {f && <Button className="pointer-events-auto mt-2 border border-line bg-panel font-semibold text-accent [text-shadow:none]" onClick={() => set({ spec: true })}>Engineering details</Button>}</section>;
}
function Slider() {
  const { cut, cutPos, explode } = useViewer(useShallow((s) => ({ cut: s.cut, cutPos: s.cutPos, explode: s.explode }))); if (!cut && !explode) return null;
  return <Bar className="items-center !gap-2.5 !px-4 !py-[5px]"><label htmlFor="range" className="whitespace-nowrap">{cut ? 'Move the cut' : 'Spacing'}</label><input id="range" type="range" min={0} max={100} step="any" value={cut ? cutPos : explode * 16} onChange={(e) => act.slide(+e.target.value)} className="w-[min(300px,42vw)] accent-accent" />{cut && <Button onClick={act.turnCut}>Turn cut 90°</Button>}</Bar>;
}
function Menus() {
  const [more, open] = useState(false), box = useRef<HTMLDivElement>(null), s = useViewer(useShallow(({ view, walk, tour, quad, doll, evening, cut, explode, floor }) => ({ view, still: !walk && tour === null && !quad, walk, quad, doll, evening, cut: !!cut, explode: !!explode, floor })));
  useEffect(() => { if (!more) return; const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) open(false); }, esc = (e: KeyboardEvent) => { if (e.code === 'Escape') { e.stopImmediatePropagation(); open(false); box.current?.querySelector<HTMLElement>('[aria-expanded]')?.focus(); } }; addEventListener('pointerdown', away); addEventListener('keydown', esc, true); return () => { removeEventListener('pointerdown', away); removeEventListener('keydown', esc, true); }; }, [more]);
  const main: [string, boolean | undefined, () => void][] = [['Walk inside', s.walk, () => act.setWalk(!S().walk)], ['Tour', undefined, act.startTour], ['Dollhouse', s.doll, act.toggleDoll], ['Evening', s.evening, () => set({ evening: !S().evening })]];
  const tools: [string, boolean | undefined, () => void][] = [['Photo', undefined, () => { if (!S().quad) set({ photo: true }); }], ['Section cut', s.cut, act.toggleCut], ['Exploded', s.explode, act.toggleExplode], ['4 views', s.quad, act.toggleQuad], ['Play opening', undefined, () => { act.leave(); playIntro(); }], ...(s.floor === null || s.walk || s.quad ? [] : [['Engineering details', undefined, () => set({ spec: true })] as [string, undefined, () => void]])];
  const group = (title: string, items: typeof main) => <div role="group" aria-label={title}><h3 className="px-3 pb-1 text-xs text-mute">{title}</h3><div className="flex flex-wrap gap-0.5">{items.map(([name, on, go]) => <Button key={name} on={on} onClick={() => { open(false); go(); }}>{name}</Button>)}</div></div>;
  return <footer ref={box} className="pointer-events-none fixed inset-x-0 bottom-[23px] z-40 flex flex-col items-center gap-2 px-2.5 wide:items-end wide:pr-4">
    {more && <div id="more" className={`${panel} rise pointer-events-auto flex w-[min(400px,100%)] flex-col gap-3 !bg-solid p-3`}>{group('Views', (Object.keys(VIEWS) as ViewName[]).map((v) => [VIEWS[v][0], s.still && s.view === v, () => act.chooseView(v)]))}{group('Tools', tools)}</div>}
    {!s.walk && <Slider />}
    <Bar label="Main menu">{main.map(([name, on, go]) => <Button key={name} on={on} onClick={go} className="max-wide:px-2">{name}</Button>)}<Button aria-expanded={more} aria-controls="more" onClick={() => open(!more)} className={`max-wide:px-2 ${more ? 'bg-hover' : ''}`}>More</Button></Bar>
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
    <div><span className="text-mute">{data.floors[q.floor].name}</span><b className="block text-xl font-bold">{q.name}</b></div><p className="flex"><Button onClick={() => set({ photo: true })}>Photo</Button><Button onClick={act.stopTour}>Stop tour</Button></p><i id="tour-bar" className="absolute bottom-0 left-0 h-1 w-full origin-left bg-accent" /></div></>;
}
function Loading() {                           // shown while a floor's furniture and light arrive
  const { active, progress } = useProgress(); useEffect(() => { if (!active) refresh(); }, [active]); if (!active) return null;
  return <div role="status" className="pointer-events-none fixed inset-x-0 top-0 h-[3px] bg-accent/20"><span className="sr-only">Loading</span><div className="h-full origin-left bg-accent transition-transform duration-300" style={{ transform: `scaleX(${progress / 100})` }} /></div>;
}
export function Interface() {
  const { inside, walk, tour, quad, spec, photo, floor, room, intro } = useViewer(useShallow((s) => ({ inside: isInside(s), walk: s.walk, tour: s.tour, quad: s.quad, spec: s.spec, photo: s.photo, floor: s.floor, room: s.room, intro: s.intro })));
  useEffect(() => { const esc = (e: KeyboardEvent) => { if (e.code !== 'Escape') return; const s = S(); if (s.intro) endIntro(); else if (s.photo) set({ photo: false }); else if (s.room) set({ room: null }); else if (s.spec) set({ spec: false }); else if (s.walk) act.setWalk(false); else if (s.tour !== null) act.stopTour(); }; addEventListener('keydown', esc); return () => removeEventListener('keydown', esc); }, []);
  if (intro) return <Opening />;
  return <>
    <div inert={!!room || photo}>
      <header className="on-scene pointer-events-none fixed top-3 left-4 text-white wide:top-5 wide:left-6"><h1 className="font-title text-lg leading-tight wide:text-xl">Commercial cum Hotel</h1><p className="text-[13px] text-white/85">Thondayad, Calicut</p></header>
      {quad && <div className="pointer-events-none fixed inset-0 grid grid-cols-2 grid-rows-2">{['Top', 'Road front', 'Pool side', '3D'].map((t, i) => <span key={t} className={`on-scene border border-[#8fa0a6] px-4 py-3 font-semibold text-white ${i % 2 ? 'text-right' : 'text-center'}`}>{t}</span>)}</div>}
      {tour !== null ? <Tour i={tour} /> : <><Markers /><Floors />{!quad && !inside && !spec && <Caption />}<Menus /></>}
      {walk && inside && <WalkPad />}
      <p className="pointer-events-none fixed inset-x-0 bottom-0 bg-[#1a151199] text-center text-[9.5px] leading-4 whitespace-nowrap wide:text-[11px]">Map data © <a className="pointer-events-auto underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>, <a className="pointer-events-auto underline" href="https://sites.research.google/open-buildings/" target="_blank" rel="noopener">Google Open Buildings</a>. Trees: <a className="pointer-events-auto underline" href="https://registry.opendata.aws/dataforgood-fb-forests/" target="_blank" rel="noopener">Meta, WRI</a><span className="max-wide:hidden">. Neighbouring building heights are estimates.</span></p>
    </div>
    <Suspense fallback={null}>{spec && floor !== null && <Details key={floor} k={floor} />}{room && floor !== null && <RoomCard id={room} floor={floor} />}{photo && <Photo />}</Suspense>
    <Loading />
  </>;
}
