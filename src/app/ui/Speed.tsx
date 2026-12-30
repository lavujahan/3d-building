// Shown only when the address ends in ?speed: how fast this device draws, and the longest stop. For finding out what a real phone does.
import { useEffect, useState } from 'react';
import { engine } from '../engine';
import { S } from '../store';
export default function Speed() {
  const [text, show] = useState('');
  useEffect(() => {
    let last = 0, id = 0, menu = 0, worst = 0, at = 0, shown = 0; const gaps: [number, number][] = [];
    const f = (t: number) => {
      if (last) gaps.push([t, t - last]); last = t; while (gaps.length && t - gaps[0][0] > 5000) gaps.shift(); if (!menu && !S().intro) menu = t; const g = gaps[gaps.length - 1]; if (menu && t - menu > 100 && g && g[1] > worst) { worst = g[1]; at = (t - menu) / 1000; }
      if (t - shown > 500 && engine.gl) { shown = t; const s = gaps.map((x) => x[1]).sort((a, b) => a - b), i = engine.gl.info; show([`usual picture ${(s[s.length >> 1] ?? 0).toFixed(0)} ms`, `longest stop, last 5 s: ${(s[s.length - 1] ?? 0).toFixed(0)} ms`, `longest stop since the menu: ${worst.toFixed(0)} ms, after ${at.toFixed(1)} s`, `menu ready after ${(menu / 1000).toFixed(1)} s`, `${(i.render.triangles / 1000).toFixed(0)} thousand triangles, ${i.render.calls} calls, sharpness ${engine.gl.getPixelRatio()}`].join('\n')); }
      id = requestAnimationFrame(f);
    };
    id = requestAnimationFrame(f); return () => cancelAnimationFrame(id);
  }, []);
  return <pre className="pointer-events-none fixed top-16 left-3 z-[60] rounded bg-black/75 px-3 py-2 font-sans text-xs leading-5 text-white">{text}</pre>;
}
