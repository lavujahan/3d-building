// Photo: renders the current view by following real light paths. Slow, so it runs only when asked for.
import * as THREE from 'three';
import { WebGPURenderer } from 'three/webgpu';
import { WebGPUPathTracer } from 'three-gpu-pathtracer/webgpu';
import { M } from './materials.js';
import { surfaceGuide, removeGrain } from './clean.js';

const LIGHT = { day: { sky: [0.62, 0.76, 0.95], ground: [0.44, 0.42, 0.35], lamp: 0.22 }, eve: { sky: [0.035, 0.04, 0.075], ground: [0.012, 0.012, 0.012], lamp: 1 } };
let job = 0;
export const SMALL = [64, 40], toLin = (v) => (v / 255) ** 2.2;
export function thumb(from) { const c = document.createElement('canvas'); [c.width, c.height] = SMALL; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(from, 0, 0, ...SMALL); return g.getImageData(0, 0, ...SMALL).data; }
function brightness(now, ref) {       // how much brighter the live view is, ignoring lamps and sky
  let a = 0, b = 0; for (let i = 0; i < ref.length; i += 4) { const p = toLin(now[i] * 0.3 + now[i + 1] * 0.6 + now[i + 2] * 0.1), q = toLin(ref[i] * 0.3 + ref[i + 1] * 0.6 + ref[i + 2] * 0.1); if (p > 0.75 || q > 0.75) continue; a += p; b += q; }
  return a > 0 && b > 0 ? b / a : 1;
}
export const adapter = async () => { const gpu = await navigator.gpu?.requestAdapter(); if (!gpu) throw new Error('This browser has no WebGPU, which Photo needs. Try the latest Chrome or Edge.'); return gpu; };
export function stage({ scene, camera, sun, evening, lamps, windows }) {       // a copy of what is in view, with lights the photo can follow
  const L = LIGHT[evening ? 'eve' : 'day'], s = new THREE.Scene(), W = 64, H = 32, px = new Float32Array(W * H * 4), copies = new Map();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const up = y >= H / 2, t = Math.abs(y - H / 2 + 0.5) / (H / 2), c = up ? L.sky.map((v, i) => v * (1.25 - 0.4 * t) * (i === 0 ? 1.1 - 0.2 * t : 1)) : L.ground; px.set([...c, 1], (y * W + x) * 4); }
  const env = new THREE.DataTexture(px, W, H, THREE.RGBAFormat, THREE.FloatType); env.mapping = THREE.EquirectangularReflectionMapping; env.minFilter = env.magFilter = THREE.LinearFilter; env.wrapS = THREE.RepeatWrapping; env.needsUpdate = true; s.background = env; if (!windows.length) s.environment = env;
  scene.updateMatrixWorld(true);
  scene.traverseVisible((o) => {
    if (!o.isMesh || !o.layers.isEnabled(0) || o.material === M.glass || (windows.length && o.material === M.sheer)) return;       // panes would only add noise
    if (!copies.has(o.material)) copies.set(o.material, o.material.clone());
    const at = new THREE.Matrix4();
    for (let i = 0; i < (o.isInstancedMesh ? o.count : 1); i++) { if (o.isInstancedMesh) { o.getMatrixAt(i, at); at.premultiply(o.matrixWorld); } else at.copy(o.matrixWorld); if (windows.length && Math.hypot(at.elements[12] - camera.position.x, at.elements[14] - camera.position.z) > 14 && o.isInstancedMesh && !o.userData.trees) continue; if (o.userData.trees && Math.hypot(at.elements[12] - 10, at.elements[14] + 10) > 450) continue; const m = new THREE.Mesh(o.geometry, copies.get(o.material)); at.decompose(m.position, m.quaternion, m.scale); s.add(m); }
  });
  if (!evening) { const d = new THREE.DirectionalLight(sun.color.clone(), 3.3); d.position.copy(sun.position); d.target.position.copy(sun.target.position); s.add(d, d.target); }
  for (const [x, y, z, i] of lamps) { const p = new THREE.PointLight(new THREE.Color(1, 0.62, 0.3), i * L.lamp, 0, 2); p.position.set(x, y, z); s.add(p); }
  // Indoors the sky is a soft light the size of each window, which settles far faster than waiting for paths to find the opening.
  const c = L.sky.map((v, i) => v * 0.62 + L.ground[i] * 0.38);
  for (const w of windows) { const r = new THREE.RectAreaLight(new THREE.Color(...c), 1, w.width, w.height); r.position.set(...w.at); r.lookAt(...w.to); s.add(r); }
  s.updateMatrixWorld(true); return { s, drop() { copies.forEach((m) => m.dispose()); env.dispose(); } };
}
export async function tracer(gpu, canvas, width, height, exposure, samples) {
  const r = new WebGPURenderer({ canvas, antialias: false, requiredLimits: { maxStorageBufferBindingSize: gpu.limits.maxStorageBufferBindingSize, maxBufferSize: gpu.limits.maxBufferSize } }); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = exposure; r.setPixelRatio(1); r.setSize(width, height, false); await r.init();
  const pt = new WebGPUPathTracer(r); pt.maxBounces = 6; pt.maxTransparentBounces = 6; pt.maxSamples = samples; pt.clampIndirect = 4; pt.filterGlossyFactor = 0.6; pt.targetFrameTime = 60; pt.fadeDuration = 0; return { r, pt };
}
export const breath = async (r) => { await r.backend.device.queue.onSubmittedWorkDone(); await new Promise((ok) => { const ch = new MessageChannel(); ch.port1.onmessage = ok; ch.port2.postMessage(0); }); };   // not tied to the screen, so it carries on in a covered window
export async function takePhoto({ renderer, scene, camera, canvas, width, height, sun, evening, lamps, windows, exposure, look, samples, onProgress }) {
  const gpu = await adapter(), mine = ++job, guide = surfaceGuide(renderer, scene, camera, width, height, new Set([M.glass, M.sheer])), { s, drop } = stage({ scene, camera, sun, evening, lamps, windows });
  const cam = camera.clone(); cam.clearViewOffset(); cam.aspect = width / height; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  let seen = 0; const { r, pt } = await tracer(gpu, canvas, width, height, exposure, samples);
  const stop = () => { if (mine === job) job++; if (!final) { pt.dispose?.(); r.dispose(); } drop(); };
  pt.addEventListener('progress', (e) => { if (e.stage === 'rendering') seen = (e.progress ?? 0) * samples; if (mine === job) onProgress(e.stage, e.progress, e.samples); });
  let final = null; const grab = () => { pt.renderSample(); const c = document.createElement('canvas'); c.width = width; c.height = height; c.getContext('2d').drawImage(canvas, 0, 0, width, height); return c; };
  await pt.setScene(s, cam); if (mine !== job) { stop(); return { stop() {} }; }
  const meter = () => { for (let i = 0; i < 4; i++) r.toneMappingExposure = Math.min(exposure * 5, Math.max(exposure / 3, r.toneMappingExposure * brightness(thumb(grab()), look))); };
  let next = 6; (async () => { while (mine === job && !pt.complete) { pt.renderSample(); if (look && seen >= next) { next *= 4; meter(); } await breath(r); } if (mine !== job) return; onProgress('smoothing'); if (look) meter(); const c2 = grab(), g = c2.getContext('2d'), im = g.getImageData(0, 0, width, height); if (!(await removeGrain(im, width, height, guide, () => mine === job))) return; g.putImageData(im, 0, 0); final = c2; canvas.after(c2); canvas.hidden = true; pt.dispose?.(); r.dispose(); onProgress('done', 1); })();
  return { stop, pt, save: () => new Promise((ok) => (final ?? grab()).toBlob(ok, 'image/png')) };
}
