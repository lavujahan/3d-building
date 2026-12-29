// The opening: down through the clouds to the building at sunset.
import * as THREE from 'three';
import { entrancesReady, prepareAll } from './interiors';
import { warmLift } from './lift';
import { calm, hero, live, persp, target, touch } from './rig';
import { S, set } from './store';

const SECS = 8.5, HOLD = 7, clouds = new THREE.Scene(), puffs: THREE.Sprite[] = [];
export const intro = { t: 0, wait: 0 };        // t: seconds since the camera set off
const ease = (u: number) => 1 - (1 - u) ** 2.6;
function path(u: number, out: THREE.Vector3) {
  const end = hero(), e = ease(u), sph = new THREE.Spherical().setFromVector3(end.pos.clone().sub(end.c)); sph.radius += (1 - e) * 230; sph.phi *= 0.34 + 0.66 * e; sph.theta -= (1 - e) * 1.5; return out.setFromSpherical(sph).add(end.c);
}
function build() {
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), looks = [0, 1, 2].map(() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!;
    for (let i = 0; i < 46; i++) { const a = rnd() * 6.283, d = rnd() ** 0.7 * 78, x = 128 + Math.cos(a) * d, y = 134 + Math.sin(a) * d * 0.55, r = 18 + rnd() * 34, w = g.createRadialGradient(x, y - r * 0.2, 0, x, y, r), k = y < 128 ? '255,236,214' : '232,176,150'; w.addColorStop(0, `rgba(${k},.34)`); w.addColorStop(1, `rgba(${k},0)`); g.fillStyle = w; g.fillRect(0, 0, 256, 256); }
    const im = g.getImageData(0, 0, 256, 256), d = im.data; for (let i = 0; i < d.length; i += 4) d[i + 3] = Math.max(0, d[i + 3] + (rnd() - 0.5) * 7 * Math.min(1, d[i + 3] / 20)); g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  });
  const p = new THREE.Vector3(), q = new THREE.Vector3(); for (let i = 0; i < 20; i++) {
    const u = 0.04 + (i / 20) * 0.3; path(u, p); path(u + 0.05, q); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: looks[i % 3], transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false, rotation: rnd() * 6.28 })), size = 60 + rnd() * 60;
    s.position.copy(p).lerp(target(), 0.12).add(new THREE.Vector3((rnd() - 0.5) * 70, (rnd() - 0.5) * 22, (rnd() - 0.5) * 70)); s.scale.set(size, size * 0.72, 1); clouds.add(s); puffs.push(s);
  }
}
export function playIntro() { if (!live.controls) return; if (calm()) { set({ intro: null, evening: true }); return; } live.fly = null; if (!puffs.length) build(); intro.t = 0; intro.wait = 0; set({ intro: 'wait', evening: true, floor: null, explode: 0, cut: null, quad: false, view: 'aerial' }); touch(); }
export function endIntro() { if (!S().intro) return; const { pos, c } = hero(); persp.position.copy(pos); target().copy(c); live.controls!.update(); set({ intro: null }); touch(); setTimeout(() => warmLift().catch(console.warn).then(prepareAll), 400); }
export function stepIntro(raw: number) {
  const s = S(); if (!s.intro) return; const dt = Math.min(raw, 0.1); touch();
  if (s.intro === 'wait') { intro.wait += dt; if ((entrancesReady() && intro.wait > 0.5) || intro.wait > HOLD) set({ intro: 'play' }); } else intro.t += dt;
  const u = intro.t / SECS; if (u >= 1) return endIntro(); path(u, persp.position); target().copy(hero().c); persp.lookAt(target());
}
export function drawClouds(gl: THREE.WebGLRenderer) {
  if (!S().intro) return; let any = false; for (const p of puffs) { const o = THREE.MathUtils.smoothstep(p.position.distanceTo(persp.position), 6, 34); p.material.opacity = o; p.visible = o > 0.01; any ||= p.visible; } if (!any) return; gl.autoClear = false; gl.render(clouds, persp); gl.autoClear = true;
}
