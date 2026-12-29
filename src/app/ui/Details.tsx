// Engineering details of one floor, from the architect's drawings.
import { useRef, useEffect, type ReactNode } from 'react';
import { DETAILS, LIFT, PROJECT_NOTES } from '../../details.js';
import { data } from '../rig';
import { set } from '../store';
import { Button, num } from './parts';
const level = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : '±'}${num(Math.abs(v))} m`, H = ({ children }: { children: ReactNode }) => <h3 className="mt-[18px] mb-1.5 font-bold">{children}</h3>;
const Rows = ({ rows }: { rows: [string, ReactNode][] }) => <dl className="grid grid-cols-[auto_1fr] gap-x-3.5 gap-y-[5px]">{rows.filter((r) => r[1]).map(([k, v]) => [<dt key={k} className="text-mute">{k}</dt>, <dd key={k + 'v'} className="text-right">{v}</dd>])}</dl>;
const List = ({ title, items }: { title: string; items?: string[] }) => (items?.length ? <><H>{title}</H><ul className="list-disc pl-[18px]">{items.map((t) => <li key={t} className="my-[3px]">{t}</li>)}</ul></> : null);
const cell = 'border-b border-line py-1.5 align-top', small = 'block text-xs font-normal text-mute';
export default function Details({ k }: { k: number }) {
  const f = data.floors[k], d = DETAILS[k] as any, n = f.stairs?.[0]?.n, body = useRef<HTMLDivElement>(null); useEffect(() => body.current?.focus({ preventScroll: true }), []);
  return <section aria-labelledby="spec-name" className="rise fixed inset-x-2 top-2 bottom-6 z-50 flex flex-col rounded-2xl border border-line bg-solid wide:top-[76px] wide:right-auto wide:bottom-[84px] wide:left-6 wide:w-[372px]">
    <header className="flex items-center justify-between border-b border-line py-2 pr-2 pl-4"><h2 id="spec-name" className="text-lg leading-tight font-bold">{f.name} <small className="block text-xs font-normal text-mute">Engineering details</small></h2><Button className="font-semibold text-accent" onClick={() => set({ spec: false })}>Close</Button></header>
    <div ref={body} tabIndex={0} aria-label="Floor details" className="overflow-y-auto overscroll-contain rounded-b-2xl px-4 [color-scheme:dark] [scrollbar-width:thin] pt-3 pb-4 outline-none">
      <Rows rows={[['Floor area', `${num(f.area)} m² (${num(f.sqft, 0)} sq ft)`], ['Carpet area', d.carpet], ['Floor to floor', `${num(f.height)} m`], ['Clear height below beams', `${num(f.clear)} m`], ['Finished level on plan', level(d.plan)], ['Slab level on section AA', level(f.level)]]} />
      <H>Rooms</H><table className="w-full border-collapse tabular-nums"><thead><tr className="text-mute">{['Room', 'Size (m)', 'Area (m²)'].map((t, i) => <th key={t} scope="col" className={`${cell} font-normal ${i ? 'pl-2.5 text-right' : 'text-left'}`}>{t}</th>)}</tr></thead>
        <tbody>{d.rooms.map(([name, a, b, note, area]: [string, number, number, string, number | null | undefined], i: number) => { const A = area === undefined && a ? a * b : area; return <tr key={i}><th scope="row" className={`${cell} text-left font-medium`}>{name}{note && <small className={small}>{note}</small>}</th><td className={`${cell} pl-2.5 text-right whitespace-nowrap`}>{a ? `${num(a)} × ${num(b)}` : '–'}</td><td className={`${cell} pl-2.5 text-right whitespace-nowrap`}>{A ? <>{num(A)}<small className={small}>{num(A * 10.7639, 0)} sq ft</small></> : '–'}</td></tr>; })}</tbody></table>
      <List title="Doors" items={d.doors} /><List title="Windows" items={d.windows} />
      <H>Stairs and lifts</H><Rows rows={[['Stairs', '2, both marked as fire stairs in the report'], ['Steps to next floor', k !== 9 && n ? `${n} risers of 15 cm, treads 30 cm` : null], ['Flight width', '1.25 m'], ['Lifts', LIFT]]} />
      <H>Structure</H><Rows rows={d.structure} /><List title="Features" items={d.features} /><List title="Check with the architect" items={[...(d.notes ?? []), ...PROJECT_NOTES]} />
      <p className="mt-[18px] text-xs text-mute">From the architect’s working drawings and project report. Room areas are length × width; “–” means the plan gives no size, or the shape is not a rectangle. Structural sizes must be taken from the structural drawings.</p>
    </div></section>;
}
