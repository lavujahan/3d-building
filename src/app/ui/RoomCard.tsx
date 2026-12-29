// A room's picture: drag to look all around, arrows for the next room.
import { useEffect, useRef, useState } from 'react';
import { walkIn } from '../actions';
import { data } from '../rig';
import { roomsOn } from '../rooms360';
import { set } from '../store';
import { Button, focus } from './parts';

const TURN: Record<string, string> = { front: '', left: 'rotateY(90deg)', back: 'rotateY(180deg)', right: 'rotateY(-90deg)', up: 'rotateX(-90deg)', down: 'rotateX(90deg)' };
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
function Around({ id, name }: { id: string; name: string }) {
  const frame = useRef<HTMLDivElement>(null), cube = useRef<HTMLDivElement>(null), needle = useRef<HTMLElement>(null), [ready, count] = useState(0), [missing, miss] = useState(false);
  useEffect(() => {
    const el = frame.current!, v = { yaw: 0, pitch: -4, fov: 78, vy: 0, vp: 0, drift: still() ? 0 : 1 }; let id = 0, last = performance.now(), hold: [number, number] | null = null; const held = new Set<string>();
    const show = () => { const w = el.clientWidth, h = el.clientHeight, long = Math.max(w, h), p = long / 2 / Math.tan((v.fov * Math.PI) / 360), s = Math.ceil(long * 1.2); cube.current!.style.cssText = `--s:${s}px;position:absolute;left:50%;top:50%;width:0;height:0;transform-style:preserve-3d;transform:translateZ(${p}px) rotateX(${v.pitch}deg) rotateY(${v.yaw}deg)`; el.style.perspective = `${p}px`; if (needle.current) needle.current.style.transform = `rotate(${v.yaw}deg)`; };
    const step = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now; const kx = +held.has('ArrowRight') - +held.has('ArrowLeft'), ky = +held.has('ArrowUp') - +held.has('ArrowDown'); if (kx || ky) { v.vy = kx * 60; v.vp = ky * 40; }
      if (!hold) { v.yaw += (v.vy + v.drift * 3.2) * dt; v.pitch = clamp(v.pitch + v.vp * dt, -80, 80); const f = Math.exp(-4 * dt); v.vy *= f; v.vp *= f; } show(); id = requestAnimationFrame(step);
    };
    const down = (e: PointerEvent) => { hold = [e.clientX, e.clientY]; v.drift = v.vy = v.vp = 0; el.setPointerCapture(e.pointerId); }, up = () => { hold = null; };
    const move = (e: PointerEvent) => { if (!hold) return; const k = v.fov / Math.max(el.clientWidth, el.clientHeight), dx = -(e.clientX - hold[0]) * k, dy = (e.clientY - hold[1]) * k; hold = [e.clientX, e.clientY]; v.yaw += dx; v.pitch = clamp(v.pitch + dy, -80, 80); v.vy = clamp(dx * 40, -160, 160); v.vp = clamp(dy * 40, -100, 100); };
    const wheel = (e: WheelEvent) => { e.preventDefault(); v.fov = clamp(v.fov + e.deltaY * 0.03, 45, 95); }, kd = (e: KeyboardEvent) => { if (e.code.startsWith('Arrow') && e.target === el) { e.preventDefault(); v.drift = 0; held.add(e.code); } }, ku = (e: KeyboardEvent) => { held.delete(e.code); };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('wheel', wheel, { passive: false }); el.addEventListener('keydown', kd); addEventListener('keyup', ku); show(); id = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(id); removeEventListener('keyup', ku); };
  }, []);
  return <div ref={frame} tabIndex={0} role="img" aria-label={`${name}, picture you can look around in. Drag, or use the arrow keys.`} className={`relative h-full w-full cursor-grab touch-none overflow-hidden bg-[#2b221c] select-none active:cursor-grabbing ${focus}`}>
    <div ref={cube} className={`transition-opacity duration-500 ${ready < 6 ? 'opacity-0' : ''}`}>{Object.entries(TURN).map(([side, turn]) => <img key={side} src={`assets/rooms/${id}/${side}.webp`} alt="" draggable={false} onLoad={() => count((n) => n + 1)} onError={() => miss(true)} className="absolute max-w-none [backface-visibility:hidden]" style={{ width: 'calc(var(--s) + 2px)', height: 'calc(var(--s) + 2px)', left: 'calc(var(--s) / -2 - 1px)', top: 'calc(var(--s) / -2 - 1px)', transform: `${turn} translateZ(calc(var(--s) / -2))` }} />)}</div>
    {ready < 6 && <p className="absolute inset-0 grid place-items-center text-mute">{missing ? 'This picture has not been made yet.' : 'Loading the room…'}</p>}
    <span aria-hidden className="pointer-events-none absolute top-3 left-3 grid h-9 w-9 place-items-center rounded-full bg-panel"><i ref={needle} className="block h-7 w-7 rounded-full" style={{ background: 'conic-gradient(from -39deg, #e3b878 78deg, transparent 0)' }} /><i className="absolute h-1.5 w-1.5 rounded-full bg-white" /></span>
  </div>;
}
export default function RoomCard({ id, floor }: { id: string; floor: number }) {
  const list = roomsOn(floor), i = list.findIndex((r) => r.id === id), r = list[i], box = useRef<HTMLDivElement>(null), go = (n: number) => set({ room: list[(i + n + list.length) % list.length].id });
  useEffect(() => { const from = document.activeElement as HTMLElement | null; box.current?.focus({ preventScroll: true }); return () => from?.isConnected ? from.focus({ preventScroll: true }) : undefined; }, []);
  if (!r) return null; const f = data.floors[floor], label = f.labels.find((l: any) => l.name === r.name);
  return <div className="fixed inset-0 z-60 grid place-items-center bg-[#120d09b8] p-2.5 wide:p-6" onPointerDown={(e) => { if (e.target === e.currentTarget) set({ room: null }); }}>
    <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="room-name" className="rise relative flex h-[min(78vh,620px)] w-full max-w-[980px] flex-col gap-2 rounded-3xl border border-line bg-solid p-2 outline-none wide:h-[min(82vh,680px)]">
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-2xl"><Around key={id} id={id} name={r.name} />
        <button type="button" aria-label="Close" onClick={() => set({ room: null })} className={`absolute top-3 right-3 grid h-9 w-9 cursor-pointer place-items-center rounded-full bg-panel text-lg leading-none hover:bg-solid ${focus}`}>×</button></div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-2.5 pb-1.5"><div className="min-w-0"><p className="text-xs text-mute">{f.name}, {i + 1} of {list.length}</p><h2 id="room-name" aria-live="polite" className="font-title text-xl wide:text-2xl">{r.name}{label?.sub && <small className="ml-2.5 font-sans text-[13px] text-mute">{label.sub}</small>}</h2></div>
        <div className="flex items-center gap-1.5">{list.length > 1 && <><Button aria-label="Previous room" className="border border-line !px-3" onClick={() => go(-1)}>←</Button><Button aria-label="Next room" className="border border-line !px-3" onClick={() => go(1)}>→</Button></>}{!r.open && <Button className="bg-ink font-semibold text-dark hover:!bg-white" onClick={() => walkIn(id)}>Walk in here</Button>}</div></div>
    </div></div>;
}
