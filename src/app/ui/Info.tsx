// The two panels opened from the row under the name.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import * as act from '../actions';
import { S, set } from '../store';
import { Button, focus } from './parts';

function Sheet({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  const body = useRef<HTMLDivElement>(null); useEffect(() => body.current?.focus({ preventScroll: true }), []);
  return <section aria-labelledby="info-name" className="rise fixed inset-x-2 top-2 bottom-6 z-50 flex flex-col rounded-2xl border border-line bg-solid wide:top-[76px] wide:right-auto wide:bottom-[84px] wide:left-6 wide:w-[400px]">
    <header className="flex items-center justify-between border-b border-line py-2 pr-2 pl-4"><h2 id="info-name" className="text-lg leading-tight font-bold">{title} <small className="block text-xs font-normal text-mute">{note}</small></h2><Button className="font-semibold text-accent" onClick={() => set({ info: null })}>Close</Button></header>
    <div ref={body} tabIndex={0} aria-label={title} className="overflow-y-auto overscroll-contain rounded-b-2xl px-4 [color-scheme:dark] [scrollbar-width:thin] pt-3 pb-4 outline-none">{children}</div></section>;
}

// ---- highlights: only what the drawings show. The number is the floor a tap opens.
const ITEMS: [string, string, number | null][] = [
  ['32 hotel rooms', 'On four floors, each room with its own bathroom', 5],
  ['Three showroom floors', 'Over 9,600 sq ft of rentable carpet area', 1],
  ['Restaurant and banquet', 'On the third floor, opening to the pool deck', 4],
  ['Swimming pool and kids pool', 'Third-floor deck', 4],
  ['Gym and breakfast terrace', 'At the top, with a planted garden', 9],
  ['Basement parking', '15 cars, reached by a ramp', 0],
  ['Two lifts, two fire stairs', 'Fire tank and 25,000 litre rain water tank below', null],
  ['On NH 66 at Thondayad', 'See the building in its neighbourhood', -1],
];
const Highlights = () => <Sheet title="Project highlights" note="Tap one to see it in the building"><ul>{ITEMS.map(([name, text, go]) => {
  const words = <span><b className="block text-base font-semibold">{name}</b><span className="text-mute">{text}</span></span>, row = 'flex w-full items-center justify-between gap-3 border-b border-line py-3 text-left';
  return <li key={name}>{go === null ? <div className={row}>{words}</div> : <button type="button" className={`${row} cursor-pointer hover:text-accent ${focus}`} onClick={() => { act.leave(); set({ info: null, quad: false }); if (go < 0) act.chooseView('area'); else act.chooseFloor(go); }}>{words}<span aria-hidden className="text-xl text-accent">›</span></button>}</li>; })}</ul>
  <p className="mt-3 text-xs text-mute">From the architect’s working drawings.</p></Sheet>;

// ---- returns: a sum on the visitor's own figures. The starting figures are examples and say so; put none here that sounds like a promise.
const YEARS = 10, VALUE = '#c08a3e', RENT = '#4a8fd8';   // the pair is checked for colour-blind readers on the panel colour
const money = (lakh: number) => (lakh >= 100 ? `₹${(lakh / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })} crore` : `₹${lakh.toLocaleString('en-IN', { maximumFractionDigits: 1 })} lakh`);
function Returns() {
  const [price, setPrice] = useState(100), [rent, setRent] = useState(5), [growth, setGrowth] = useState(5), [year, look] = useState(YEARS);
  let sum = 0; const rows = Array.from({ length: YEARS + 1 }, (_, n) => { if (n) sum += (price * (1 + growth / 100) ** (n - 1) * rent) / 100; return { n, value: price * (1 + growth / 100) ** n, rent: sum }; });
  const most = rows[YEARS].value + rows[YEARS].rent, raw = most / 3, unit = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map((k) => k * unit).find((k) => k >= raw)!, top = step * Math.ceil(most / step), at = rows[year];
  const field = (id: string, name: string, shown: string, v: number, put: (n: number) => void, [min, max, by]: number[]) => <div className="mt-3"><div className="flex justify-between gap-3"><label htmlFor={id}>{name}</label><output htmlFor={id} className="font-semibold tabular-nums">{shown}</output></div><input id={id} type="range" min={min} max={max} step={by} value={v} onChange={(e) => put(+e.target.value)} className="mt-1 h-6 w-full accent-accent" /></div>;
  const key = (c: string, name: string, v: number) => <div className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-[3px]" style={{ background: c }} />{name}<b className="ml-auto font-semibold tabular-nums">{money(v)}</b></div>;
  return <Sheet title="Returns calculator" note="Example figures. Move the sliders to try your own.">
    <p className="text-mute">{year ? `After ${year} year${year > 1 ? 's' : ''}` : 'On the day you buy'}</p><p className="mb-2 text-[28px] leading-tight font-semibold">{money(at.value + at.rent)}</p>
    {key(VALUE, 'Property value', at.value)}{key(RENT, 'Rent received so far', at.rent)}
    <div className="relative mt-4 h-[150px]" onPointerLeave={() => look(YEARS)}>
      {Array.from({ length: Math.round(top / step) + 1 }, (_, i) => <div key={i} aria-hidden className="absolute inset-x-0 border-t border-line" style={{ bottom: `${((i * step) / top) * 100}%` }}>{i > 0 && <span className="absolute top-0.5 left-0 text-[11px] text-mute">{money(i * step)}</span>}</div>)}
      <div role="group" aria-label="Value and rent, year by year" className="absolute inset-y-0 right-0 left-[62px] flex">{rows.map((r) => <button key={r.n} type="button" aria-label={`Year ${r.n}: property value ${money(r.value)}, rent received ${money(r.rent)}`} onPointerEnter={() => look(r.n)} onFocus={() => look(r.n)} onClick={() => look(r.n)} className={`flex h-full flex-1 cursor-pointer flex-col items-center justify-end gap-[2px] transition-opacity ${focus} ${r.n === year ? '' : 'opacity-60'}`}>
        {r.rent > 0 && <i className="w-[62%] rounded-t" style={{ height: `${(r.rent / top) * 100}%`, background: RENT }} />}<i className={`w-[62%] ${r.rent > 0 ? '' : 'rounded-t'}`} style={{ height: `${(r.value / top) * 100}%`, background: VALUE }} /></button>)}</div></div>
    <div aria-hidden className="mt-1 ml-[62px] flex text-center text-[11px] text-mute">{rows.map((r) => <span key={r.n} className={`flex-1 ${r.n === year ? 'font-bold text-ink' : ''}`}>{r.n}</span>)}</div><p aria-hidden className="ml-[62px] text-center text-[11px] text-mute">Years</p>
    {field('price', 'Price', money(price), price, setPrice, [25, 2000, 25])}{field('rent', 'Rent in a year, as part of the value', `${rent}%`, rent, setRent, [0, 12, 0.5])}{field('growth', 'Change in value each year', `${growth}%`, growth, setGrowth, [-5, 15, 0.5])}
    <details className="mt-3"><summary className={`cursor-pointer text-accent ${focus}`}>Show as a table</summary><table className="mt-2 w-full tabular-nums"><thead><tr className="text-mute">{['Year', 'Property value', 'Rent so far'].map((t, i) => <th key={t} scope="col" className={`py-1 font-normal ${i ? 'text-right' : 'text-left'}`}>{t}</th>)}</tr></thead><tbody>{rows.map((r) => <tr key={r.n} className="border-t border-line"><th scope="row" className="py-1 text-left font-normal">{r.n}</th><td className="text-right">{money(r.value)}</td><td className="text-right">{money(r.rent)}</td></tr>)}</tbody></table></details>
    <p className="mt-3 text-xs text-mute">This is arithmetic on the figures you choose. It is not a forecast, an offer or a promise of returns for this property. Tax, loan interest, upkeep and empty months are left out.</p></Sheet>;
}
export default function Info() { return S().info === 'returns' ? <Returns /> : <Highlights />; }
