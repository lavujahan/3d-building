// A round marker on every room that has a picture. They follow the 3D view without re-rendering the page.
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useShallow } from 'zustand/react/shallow';
import { data, live, touch } from '../rig';
import { roomsOn, type RoomView } from '../rooms360';
import { isInside, set, useViewer } from '../store';
import { focus } from './parts';

const spot = (r: RoomView, k: number) => { const l = data.floors[k].labels.find((q: any) => q.name === r.name), [x, y] = l ? [l.x, l.y] : [(r.at[0] + r.look[0]) / 2, (r.at[1] + r.look[1]) / 2]; return new THREE.Vector3(x, data.levels[k] + (r.up ?? 0) + 1.1, -y); };
export function Markers() {
  const { floor, show } = useViewer(useShallow((s) => ({ floor: s.floor, show: s.floor !== null && !isInside(s) && !s.quad && !s.lifting && !s.photo && !s.intro }))), box = useRef<HTMLDivElement>(null), rooms = show ? roomsOn(floor) : [];
  useEffect(() => {
    if (!show || floor === null) return; const at = roomsOn(floor).map((r) => spot(r, floor)), v = new THREE.Vector3();
    live.after = (cam) => at.forEach((p, i) => { const el = box.current?.children[i] as HTMLElement | undefined; if (!el) return; v.copy(p).project(cam); el.style.transform = `translate(${((v.x + 1) / 2) * live.W}px, ${((1 - v.y) / 2) * live.H}px)`; el.style.visibility = v.z < 1 ? 'visible' : 'hidden'; }); touch(); return () => { live.after = null; };
  }, [show, floor]);
  return <div ref={box} className="pointer-events-none fixed inset-0 overflow-hidden">{rooms.map((r) => <div key={r.id} className="invisible absolute top-0 left-0">
    <button type="button" onClick={() => set({ room: r.id })} aria-label={`Look around ${r.name}`} className={`rise group pointer-events-auto absolute flex h-8 -translate-x-4 -translate-y-1/2 cursor-pointer items-center rounded-full whitespace-nowrap ${focus}`}>
      <span className="relative grid h-8 w-8 place-items-center"><i className="marker-ring absolute h-5 w-5 rounded-full border border-white/80" /><i className="h-[18px] w-[18px] rounded-full border-[5px] border-white bg-accent shadow-[0_1px_5px_#0009] transition-transform group-hover:scale-125" /></span>
      <span className="rounded-full bg-panel px-2 py-0.5 text-[11.5px] text-ink wide:text-[13px]">{r.name}</span></button></div>)}</div>;
}
