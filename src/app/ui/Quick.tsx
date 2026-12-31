// Three ways to know more, in a row under the name: highlights, returns, and the real street on Google.
import { set, useViewer } from '../store';
import { focus } from './parts';

const STREET = 'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=11.26307,75.81652&heading=191&pitch=5&fov=90';   // the picture on NH 66 in front of the plot, turned towards it
const look = `on-scene pointer-events-auto flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-line bg-panel px-2.5 text-[13px] whitespace-nowrap [text-shadow:none] transition-colors hover:bg-solid wide:px-3.5 wide:text-sm ${focus}`;
const Icon = ({ d }: { d: string }) => <svg aria-hidden viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-accent"><path d={d} /></svg>;
export function Quick() {
  const open = useViewer((s) => s.info !== null || s.spec); if (open) return null;
  return <nav aria-label="About the project" className="pointer-events-none fixed top-[62px] left-3 z-10 flex gap-1.5 wide:top-[74px] wide:left-6 wide:gap-2">
    <button type="button" className={look} onClick={() => set({ info: 'highlights', spec: false })}><Icon d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1L3.200 9.400l6.1-.8z" />Highlights</button>
    <button type="button" className={look} onClick={() => set({ info: 'returns', spec: false })}><Icon d="M4 20h16M6.500 16v-3M12 16v-6M17.500 16V8M4.500 8.500L10 5l3 1.500L19 3M15.500 3H19v3.500" />Returns</button>
    <a className={look} href={STREET} target="_blank" rel="noopener" aria-label="Google Street View of the site, opens in a new tab"><Icon d="M12 8a2.500 2.500 0 100-5 2.500 2.500 0 000 5zM8.500 15v-2.500a2.500 2.500 0 012.500-2.500h2a2.500 2.500 0 012.500 2.500V15M10.500 17v-3M13.500 17v-3M7 16.500c-2 .5-3.500 1.200-3.500 2C3.500 20 7.500 21 12 21s8.500-1 8.500-2.500c0-.8-1.500-1.500-3.500-2" />Street View</a>
  </nav>;
}
