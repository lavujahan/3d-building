// Photo: a slow, realistic picture of the current view.
import { useEffect, useRef, useState } from 'react';
import { draw, lights, room } from '../draw';
import { photoLight } from '../photoLight';
import { forceNear } from '../lod';
import { isoOn, isoPhotoCam, live, persp, touch } from '../rig';
import { isInside, S, set } from '../store';
import { engine } from '../engine';
import { Button } from './parts';

export default function Photo() {
  const box = useRef<HTMLDivElement>(null), photo = useRef<any>(null), [say, tell] = useState('Getting the room ready…'), [save, allow] = useState(false);
  useEffect(() => {
    let open = true; const canvas = document.createElement('canvas'); box.current!.prepend(canvas);
    (async () => {
      await new Promise((ok) => setTimeout(ok, 60)); if (!open) return; const { gl, scene } = engine, s = S(), { W, H } = live, f = Math.min(1, 1280 / W, 800 / H), inside = isInside(s), t0 = performance.now();
      forceNear(true); draw(gl, scene); const { lamps, windows } = photoLight(gl, scene);
      try {
        const { takePhoto, thumb } = await import('../../photo.js'); draw(gl, scene); const look = inside ? thumb(gl.domElement) : null;
        const shot = await takePhoto({ renderer: gl, scene, camera: isoOn() ? isoPhotoCam() : persp, canvas, width: Math.round(W * f), height: Math.round(H * f), sun: lights.sun, evening: s.evening, lamps, windows, exposure: room ? gl.toneMappingExposure : inside ? 5 : s.evening ? 4 : 1.15, look, samples: 64, onProgress: (stage: string, v?: number) => {
          if (!open) return; if (stage === 'done') { tell(`Finished in ${Math.max(1, Math.round((performance.now() - t0) / 60000))} min`); allow(true); } else if (stage === 'rendering') { tell(`Taking the photo: ${Math.round((v ?? 0) * 100)}%`); allow(true); } else if (stage === 'smoothing') { tell('Smoothing the photo…'); allow(false); } else if (stage !== 'denoising') tell('Getting the room ready…');
        } } as any); if (open) photo.current = shot; else shot.stop();
      } catch (e: any) { console.error(e); if (open) tell(e.message.startsWith('This browser') ? e.message : 'The photo could not be made on this device.'); }
    })();
    return () => { open = false; photo.current?.stop(); photo.current = null; box.current?.querySelectorAll('canvas').forEach((c) => c.remove()); canvas.remove(); forceNear(false); touch(); };
  }, []);
  const keep = async () => { const b = await photo.current?.save(); if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${room?.name ?? 'building'}-photo.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  return <div role="dialog" aria-label="Photo" className="fixed inset-0 z-120 grid place-items-center bg-[#15110d] [&_canvas]:max-h-screen [&_canvas]:max-w-[100vw]"><div ref={box} className="contents" />
    <div className="fixed bottom-6 left-1/2 z-10 flex w-[calc(100%-24px)] -translate-x-1/2 items-center gap-2 rounded-full bg-panel py-2 pr-2.5 pl-[18px] wide:w-max"><span aria-live="polite" className="flex-1 wide:min-w-[190px]">{say}</span>{save && <Button onClick={keep}>Save picture</Button>}<Button onClick={() => set({ photo: false })}>Close</Button></div></div>;
}
