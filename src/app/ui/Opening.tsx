// Fades the brown title screen of the opening. It stands in index.html, outside the program, so it shows before anything has loaded.
import { useLayoutEffect } from 'react';
import { endIntro } from '../intro';
import { S, useViewer } from '../store';
export function Opening() {
  const stage = useViewer((s) => s.intro), el = document.getElementById('opening');
  useLayoutEffect(() => { if (!el) return; el.className = stage === 'play' ? 'parting' : ''; }, [el, stage]);
  useLayoutEffect(() => { if (!el) return; const tap = () => { if (S().intro === 'play') endIntro(); }; el.addEventListener('pointerdown', tap); return () => { el.removeEventListener('pointerdown', tap); el.className = 'done'; }; }, [el]);
  return null;
}
