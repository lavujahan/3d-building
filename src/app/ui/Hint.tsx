// Phones: for two seconds after the opening, how to move the view.
import { useEffect, useState } from 'react';
import { phone } from '../../device.js';
import { panel } from './parts';
const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const, tip = { fill: '#e3b878', stroke: '#fff', strokeWidth: 2 };
export function Hint() {
  const [on, show] = useState(phone); useEffect(() => { const t = setTimeout(() => show(false), 2500); return () => clearTimeout(t); }, []); if (!on) return null;
  return <div role="status" className={`${panel} hint pointer-events-none fixed top-[42%] left-1/2 z-45 flex w-[min(300px,calc(100%-90px))] -translate-x-1/2 -translate-y-1/2 p-3 text-center`}>
    <div className="flex-1"><svg viewBox="0 0 72 60" aria-hidden className="mx-auto h-[60px]"><path {...line} d="M8 40a30 13 0 0 0 56 0M8 40l-3 8M8 40l8 3M64 40l3 8M64 40l-8 3" /><circle className="hint-turn" cx="36" cy="26" r="9" {...tip} /></svg><b className="block">1 finger</b>Rotate</div>
    <div className="flex-1 border-l border-line"><svg viewBox="0 0 72 60" aria-hidden className="mx-auto h-[60px]"><path {...line} d="M36 3v9M32 7l4-4 4 4M36 57v-9M32 53l4 4 4-4M4 30h9M8 26l-4 4 4 4M68 30h-9M64 26l4 4-4 4" /><g className="hint-slide"><circle cx="28" cy="30" r="7" {...tip} /><circle cx="44" cy="30" r="7" {...tip} /></g></svg><b className="block">2 fingers</b>Move up, down, left, right</div></div>;
}
