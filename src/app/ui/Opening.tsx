// The clouds and the title of the opening. index.html holds the same clouds, so they are there before the program has loaded.
import { endIntro } from '../intro';
import { useViewer } from '../store';
export function Opening() {
  const stage = useViewer((s) => s.intro); if (!stage) return null;
  return <div className="fixed inset-0 z-50 overflow-hidden" onPointerDown={() => { if (stage === 'play') endIntro(); }}>
    <div className={`clouds ${stage === 'play' ? 'parting' : ''}`} />
    <div className="opening-title on-scene"><h1>Commercial cum Hotel</h1><p>Thondayad, Calicut</p></div></div>;
}
