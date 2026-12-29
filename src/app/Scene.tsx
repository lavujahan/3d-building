// The building as React Three Fiber components: which floors, rooms and lights are present follows from the viewer state.
import { useEffect, useLayoutEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SPACE } from '../spaces.js';
import { phone } from '../device.js';
import { SHOTS } from '../tour.js';
import { loadEntrances, loadFloor, spaceOf } from './interiors';
import { around, data, FLAT, labels, live, model, spots, touch, whole } from './rig';
import { lights } from './draw';
import { roomsOn } from './rooms360';
import { isInside, outdoors, S, useViewer } from './store';

function FloorLevel({ k }: { k: number }) {
  const g = model.floors[k], furniture = g.userData.furniture as THREE.Object3D;
  const visible = useViewer((s) => { if (s.lifting?.floors.includes(k)) return true; const ins = isInside(s), out = outdoors(s), indoors = !out && (s.tour === null || !(SHOTS[s.tour] as any).all); return out ? k > 0 : ins ? !indoors || Math.abs(k - s.floor!) < 2 || (k === 4 && s.floor! > 4) : s.floor === null || k <= s.floor; });   // indoors: this floor, the slabs above and below, the pool deck below
  const lift = useViewer((s) => (isInside(s) ? 0 : k * s.explode));
  const simple = useViewer((s) => {            // the simple furniture stands in until the detailed floor is ready
    const ins = isInside(s), out = outdoors(s), indoors = ins && !out && (s.tour === null || !(SHOTS[s.tour] as any).all); if (k === s.floor && s.loaded >= 0 && spaceOf(k)) return false;
    if (k === 0 && s.floor !== 0 && !s.explode && !s.cut) return false;        // cars under the ground cannot be seen
    return (!indoors || k === s.floor) && !(ins && s.floor === 1 && !indoors && k > 3);
  });
  return <primitive object={g} visible={visible} position-y={lift}><primitive object={furniture} visible={simple} /></primitive>;
}
function Interior() {                          // the detailed version of the open floor
  const floor = useViewer((s) => s.floor), loaded = useViewer((s) => s.loaded), lifting = useViewer((s) => !!s.lifting), space = spaceOf(floor); useEffect(() => { if (floor !== null && !lifting) loadFloor(floor); }, [floor, lifting]);
  useLayoutEffect(() => { live.shadows(); touch(); }, [space, loaded]); return space && floor !== null ? <primitive key={SPACE[floor]} object={space.root} position-y={data.levels[floor]} visible /> : null;
}
function Lights() {
  const sun = useRef<THREE.DirectionalLight>(null!), hemi = useRef<THREE.HemisphereLight>(null!), bulbs = useRef<(THREE.PointLight | null)[]>([]);
  useLayoutEffect(() => { Object.assign(lights, { sun: sun.current, hemi: hemi.current, bulbs: bulbs.current as THREE.PointLight[] }); sun.current.target.position.set(10, 10, -11); sun.current.target.updateMatrixWorld(); touch(); }, []);
  return <>
    <hemisphereLight ref={hemi} args={['#ffffff', '#d8c8ac', 1.1]} />
    <directionalLight ref={sun} args={['#fff3df', 2.6]} position={[38, 52, 34]} castShadow shadow-mapSize={phone ? [2048, 2048] : [4096, 4096]} shadow-bias={-0.0004} shadow-normalBias={0.04} />
    {Array.from({ length: 6 }, (_, i) => <pointLight key={i} ref={(l) => { bulbs.current[i] = l; }} args={['#ffb765', 0, 11, 1.7]} />)}
  </>;
}
export function Scene() {
  const scene = useThree((s) => s.scene), state = useViewer(), ins = isInside(state), only = state.floor !== null && !ins, ex = ins ? 0 : state.explode;
  useEffect(loadEntrances, []);
  useLayoutEffect(() => {
    labels.forEach((g, k) => { g.visible = only && k === state.floor && !state.quad && !state.lifting; if (g.visible) g.children.forEach((l) => { l.visible = !roomsOn(k).some((r) => r.name === l.userData.name); }); }); spots.visible = state.view === 'area' && !ins && !state.quad;
    whole.use(state.floor === null && !state.explode && !ins && !state.quad && !state.lifting); around.userData.tall.visible = !state.quad && !state.cut; around.userData.next.forEach((t: THREE.Object3D) => { t.visible = ins || !FLAT.has(state.view); }); document.body.classList.toggle('evening', state.evening); live.shadows(); touch();
  }, [state, ins, only, scene]);
  return <>
    <Lights /><primitive object={around} /><primitive object={model.site} /><primitive object={whole.group} />
    <primitive object={model.cover} visible={!only || state.floor! > 0 || !!state.lifting?.cover} position-y={ex} />
    <group>{data.floors.map((_, k) => <FloorLevel key={k} k={k} />)}<primitive object={model.roof} visible={!only || !!state.lifting?.roof} position-y={10 * ex} /></group><Interior />
  </>;
}
