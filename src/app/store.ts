// What the viewer is showing. Everything on screen follows from this.
import { create } from 'zustand';

export type ViewName = 'aerial' | 'iso' | 'area' | 'front' | 'pool' | 'rear' | 'ramp' | 'top';
export interface ViewerState {
  floor: number | null; view: ViewName; doll: boolean; quad: boolean; walk: boolean;
  tour: number | null;                 // index of the tour stop
  out: boolean;                        // walking in the grounds, not indoors
  evening: boolean; explode: number; cut: 'x' | 'y' | null; cutPos: number;
  spec: boolean; photo: boolean;
  info: 'highlights' | 'returns' | null;   // the panel opened from the row under the name
  intro: 'wait' | 'play' | null;       // the opening: the name, then the building
  lifting: { floors: number[]; roof: boolean; cover: boolean } | null;   // floors on their way up or down
  room: string | null;                 // the room whose picture card is open
  busy: boolean;                       // a button waits for its programs
  loaded: number;                      // goes up when a detailed floor is ready
}
const opening = typeof document !== 'undefined' && !document.title.startsWith('Room');   // from the first moment, or the menu would show before the name; not on the page that makes the room pictures
export const useViewer = create<ViewerState>(() => ({ floor: null, view: 'aerial', doll: false, quad: false, walk: false, tour: null, out: false, evening: false, explode: 0, cut: null, cutPos: 50, spec: false, photo: false, info: null, intro: opening ? 'wait' : null, lifting: null, room: null, busy: false, loaded: 0 }));
export const S = useViewer.getState;
export function set(p: Partial<ViewerState>) {
  const n = { ...S(), ...p }, moving = n.walk || n.tour !== null || n.quad;
  if (n.floor === null || moving || n.cut || n.explode) p = { ...p, doll: false };
  if (n.floor === null || moving) p = { ...p, spec: false };
  if (n.info && (n.tour !== null || (p.spec && !p.info))) p = { ...p, info: null };
  if (n.room && (n.floor !== S().floor || moving)) p = { ...p, room: null };
  useViewer.setState(p);
}
export const isInside = (s: ViewerState) => s.walk || s.tour !== null;
export const outdoors = (s: ViewerState) => s.walk && s.floor === 1 && s.out;
