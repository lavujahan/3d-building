// What is written over the opening shot.
import { data } from '../rig';
import { endIntro } from '../intro';
import { useViewer } from '../store';
import { Button } from './parts';
export function Opening() {
  const stage = useViewer((s) => s.intro); if (!stage) return null;
  return <div className="pointer-events-none fixed inset-0 z-50">
    <div className={`absolute inset-0 bg-gradient-to-b from-[#f0d3b8] to-[#c98f70] transition-opacity duration-[2200ms] ${stage === 'play' ? 'opacity-0' : ''}`} />
    <div className="on-scene absolute inset-x-6 bottom-[16vh] text-center text-white"><h1 className="font-title text-4xl text-balance wide:text-6xl">Commercial cum Hotel</h1><p className="mt-2 text-base wide:text-lg">Thondayad, Calicut</p><p className="sr-only">{data.floors.length} floors</p></div>
    <Button className="pointer-events-auto absolute right-4 bottom-8 border border-line bg-panel hover:!bg-solid" onClick={endIntro}>Skip</Button></div>;
}
