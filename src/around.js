// Looking all around from one spot: six square pictures with the same exposure, so their edges meet. Used by tools/rooms.mjs, not by the viewer.
// Smoothing and exposure work on the raw light values, before they become a picture, so dark corners stay clean with few samples.
import * as THREE from 'three';
import { M } from './materials.js';
import { surfaceGuide } from './clean.js';
import { adapter, breath, SMALL, stage, tracer } from './photo.js';

export const SIDES = [['front', 0, 0], ['left', 90, 0], ['back', 180, 0], ['right', 270, 0], ['up', 0, 90], ['down', 0, -90]];

const smooth = (hdr, n, guide) => new Promise((ok, no) => { const w = new Worker(new URL('./smooth.worker.js', import.meta.url), { type: 'module' }); w.onmessage = (e) => { ok(e.data); w.terminate(); }; w.onerror = (e) => { no(new Error(e.message)); w.terminate(); }; w.postMessage({ hdr, n, guide }, [hdr.buffer, guide.alb.buffer, guide.nd.buffer, guide.fine.buffer]); });
const shrink = (big, n) => { const o = new Float32Array(n * n * 3), w = n * 3; for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const i = (Math.floor(y / 3) * n + Math.floor(x / 3)) * 3, j = (y * w + x) * 4; for (let k = 0; k < 3; k++) o[i + k] += big[j + k] / 9; } return o; };   // surface colours with soft edges, so outlines are not jagged
const fit = (v) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081), sRGB = (v) => (v <= 0 ? 0 : v >= 1 ? 255 : 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055));
function tone(p, i, e, out, o) {                // the same film curve as the live view
  const k = e / 0.6, r = p[i] * k, g = p[i + 1] * k, b = p[i + 2] * k, x = fit(0.59719 * r + 0.35458 * g + 0.04823 * b), y = fit(0.076 * r + 0.90834 * g + 0.01566 * b), z = fit(0.0284 * r + 0.13383 * g + 0.83777 * b);
  out[o] = sRGB(1.60475 * x - 0.53108 * y - 0.07367 * z); out[o + 1] = sRGB(-0.10208 * x + 1.10813 * y - 0.00605 * z); out[o + 2] = sRGB(-0.00327 * x - 0.07276 * y + 1.07602 * z);
}
function expose(walls, refs, n, e) {            // how bright these pictures must be to match the live view
  const [w, h] = SMALL, lin = (v) => (v / 255) ** 2.2, c = [0, 0, 0];
  for (let round = 0; round < 12; round++) { let a = 0, b = 0; walls.forEach((p, f) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = 0; for (let s = 0; s < 9; s++) { tone(p, (Math.floor(((y + (Math.floor(s / 3) + 0.5) / 3) / h) * n) * n + Math.floor(((x + ((s % 3) + 0.5) / 3) / w) * n)) * 3, e, c, 0); v += (c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1) / 9; } const q = (y * w + x) * 4, r = lin(refs[f][q] * 0.3 + refs[f][q + 1] * 0.6 + refs[f][q + 2] * 0.1); v = lin(v); if (v > 0.75 || r > 0.75) continue; a += v; b += r;
  } }); if (!(a > 0 && b > 0)) break; e *= Math.min(2, Math.max(0.5, b / a)); } return e;
}
export async function takeAround({ renderer, scene, at, yaw, size, sun, evening, lamps, windows, exposure, live, samples, log = () => {} }) {
  const pad = Math.round(size * 0.02), full = size + 2 * pad, gpu = await adapter(), canvas = document.createElement('canvas'), rad = THREE.MathUtils.degToRad;
  const cams = SIDES.map(([, a, b]) => { const c = new THREE.PerspectiveCamera(2 * THREE.MathUtils.radToDeg(Math.atan(full / size)), 1, 0.05, 2200); c.position.copy(at); c.rotation.set(rad(b), yaw + rad(a), 0, 'YXZ'); c.updateProjectionMatrix(); c.updateMatrixWorld(true); return c; });
  const skip = new Set([M.glass, M.sheer]), guides = cams.map((c) => { const g = surfaceGuide(renderer, scene, c, full, full, skip); g.fine = shrink(surfaceGuide(renderer, scene, c, full * 3, full * 3, skip).alb, full); return g; }), refs = live ? cams.slice(0, 4).map(live) : null, { s, drop } = stage({ scene, camera: cams[0], sun, evening, lamps, windows }), { r, pt } = await tracer(gpu, canvas, full, full, exposure, samples);
  const t = new THREE.RenderTarget(full, full, { type: THREE.FloatType, depthBuffer: false }); pt.targetFrameTime = 400; pt.renderToCanvas = false; pt.dynamicLowRes = false; await pt.setScene(s, cams[0]); log('built');
  const work = []; for (let i = 0; i < 6; i++) { if (i) pt.setCamera(cams[i]); while (!pt.complete) { pt.renderSample(); await breath(r); } pt.renderTo(t, { output: 'accumulated' }); work.push(smooth(await r.readRenderTargetPixelsAsync(t, 0, 0, full, full), full, guides[i])); log(SIDES[i][0]); }
  t.dispose(); pt.dispose?.(); r.dispose(); drop(); const p = await Promise.all(work), e = refs ? 1.12 * Math.sqrt(expose(p.slice(0, 4), refs, full, exposure) * expose(p.slice(0, 1), refs.slice(0, 1), full, exposure)) : exposure; log('smooth');
  const blobs = await Promise.all(p.map((v) => { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), im = g.createImageData(full, full); for (let i = 0; i < full * full; i++) { tone(v, i * 3, e, im.data, i * 4); im.data[i * 4 + 3] = 255; } g.putImageData(im, -pad, -pad); return new Promise((ok) => c.toBlob(ok, 'image/webp', 0.88)); }));
  return { blobs, exposure: e };
}
