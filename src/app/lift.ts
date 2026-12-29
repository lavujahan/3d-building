// Opening a floor: the floors above rise and fade away; closing it brings them back down.
import * as THREE from 'three';
import { lit, M } from '../materials.js';
import { warm } from './draw';
import { calm, live, model, touch } from './rig';
import { isInside, S, set } from './store';

const SECS = 1.25, fade = { value: 1 }, ghosts = new Map<THREE.Material, THREE.Material>(), patched = new Set<unknown>(Object.values(M));
let run: { t: number; dir: 1 | -1; base: number; groups: [THREE.Object3D, number][]; meshes: [THREE.Mesh, THREE.Material, boolean][] } | null = null;
function ghost(m: THREE.Material) {            // the same material, able to dissolve
  let g = ghosts.get(m); if (!g) {
    g = m.clone(); if (patched.has(m) && !m.transparent) lit(g); const first = g.onBeforeCompile;
    if (!m.transparent) g.onBeforeCompile = (s, r) => { first.call(g, s, r); s.uniforms.ghostFade = fade; s.fragmentShader = 'uniform float ghostFade;\n' + s.fragmentShader.replace('void main() {', 'void main() {\nif(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))))>=ghostFade) discard;'); };
    ghosts.set(m, g);
  }
  const a = m as THREE.MeshStandardMaterial, b = g as THREE.MeshStandardMaterial; b.opacity = a.opacity; if (a.emissive) b.emissiveIntensity = a.emissiveIntensity; return g;
}
const place = () => { if (!run) return; const t = run.dir > 0 ? run.t : 1 - run.t, e = t * t * (3 - 2 * t); fade.value = 1 - THREE.MathUtils.smoothstep(t, 0.3, 1); for (const [g, n] of run.groups) g.position.y = e * (4 + n * 2.4); for (const [, m] of run.meshes) if (m.transparent) ghost(m).opacity = m.opacity * fade.value; };
export function finishLift() { if (!run) return; for (const [o, m, c] of run.meshes) { o.material = m; o.castShadow = c; } for (const [g] of run.groups) g.position.y = 0; run = null; set({ lifting: null }); live.shadows(); touch(); }
export function changeFloor(to: number | null) {   // call before the floor changes
  finishLift(); const s = S(), from = s.floor; if (from === to || calm() || isInside(s) || s.quad || s.explode || s.cut) return;
  const a = from ?? 10, b = to ?? 10, low = Math.min(a, b), high = Math.max(a, b), floors = Array.from({ length: Math.min(high, 9) - low }, (_, i) => low + 1 + i), roof = high === 10;
  const groups: [THREE.Object3D, number][] = floors.map((k, i) => [model.floors[k], i]); if (roof) groups.push([model.roof, floors.length]); if (low === 0) groups.push([model.cover, 0]);
  const meshes: [THREE.Mesh, THREE.Material, boolean][] = []; for (const [g] of groups) g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !Array.isArray(m.material)) { meshes.push([m, m.material, m.castShadow]); m.material = ghost(m.material); m.castShadow = false; } });
  run = { t: 0, dir: b < a ? 1 : -1, base: low, groups, meshes }; set({ lifting: { floors, roof, cover: low === 0 } }); place(); live.shadows(); touch();
}
export function stepLift(raw: number) { if (!run) return; run.t = Math.min(1, run.t + Math.min(raw, 0.1) / SECS); if (run.t === 1) finishLift(); else { place(); touch(); } }
export function warmLift() {                   // compile the dissolving materials ahead of the first use
  const seen = new Set<THREE.Material>(), g = new THREE.Group(); [...model.floors, model.roof].forEach((f) => f.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || Array.isArray(m.material) || (m as any).isInstancedMesh || seen.has(m.material)) return; seen.add(m.material); g.add(new THREE.Mesh(m.geometry, ghost(m.material))); })); return warm(g);
}
