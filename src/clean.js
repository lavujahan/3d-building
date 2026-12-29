// Removes grain from a finished photo. Smooths only across pixels that lie on the same surface.
import * as THREE from 'three';

export function surfaceGuide(renderer, scene, camera, w, h, skip) {        // colour and shape of what each pixel shows
  const cam = camera.clone(); cam.clearViewOffset(); cam.aspect = w / h; cam.updateProjectionMatrix(); const swap = [], colour = new Map();
  const shape = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying vec3 n; varying float d; void main(){ n=normalMatrix*normal; vec4 p=modelViewMatrix*vec4(position,1.0); d=-p.z-' + (camera.userData.back ?? 0).toFixed(2) + '; gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec3 n; varying float d; void main(){ vec3 k=normalize(n)*(gl_FrontFacing?1.0:-1.0); gl_FragColor=vec4(k,d); }' });
  scene.traverseVisible((o) => { if (o.isMesh) swap.push([o, o.material, o.visible]); });
  const shot = (pick) => {
    const t = new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), out = new Float32Array(w * h * 4), bg = scene.background, fog = scene.fog, sh = renderer.shadowMap.needsUpdate; scene.background = null; scene.fog = null; renderer.shadowMap.needsUpdate = false;
    for (const [o, m] of swap) { if (skip.has(m)) o.visible = false; else o.material = pick(m); }
    renderer.setRenderTarget(t); renderer.setClearColor(0xffffff, 1); renderer.clear(); renderer.render(scene, cam); renderer.readRenderTargetPixels(t, 0, 0, w, h, out); renderer.setRenderTarget(null); renderer.setClearColor(0x000000, 1); t.dispose();
    for (const [o, m, v] of swap) { o.material = m; o.visible = v; } scene.background = bg; scene.fog = fog; renderer.shadowMap.needsUpdate = sh; return out;
  };
  const alb = shot((m) => { if (!colour.has(m)) colour.set(m, new THREE.MeshBasicMaterial({ color: m.color, map: m.map, vertexColors: m.vertexColors, side: THREE.DoubleSide, alphaTest: m.alphaTest, toneMapped: false, transparent: m.metalness > 0.85 && !m.metalnessMap, blending: THREE.NoBlending, opacity: m.metalness > 0.85 && !m.metalnessMap ? 0.5 : 1 })); return colour.get(m); }), nd = shot(() => shape);
  colour.forEach((m) => m.dispose()); shape.dispose(); return { alb, nd };
}
const toLin = Float32Array.from({ length: 256 }, (_, i) => (i <= 10 ? i / 3294.6 : ((i / 255 + 0.055) / 1.055) ** 2.4)), toS = (v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
export async function removeGrain(image, w, h, { alb, nd }, alive) {
  const px = image.data, N = w * h; let a = new Float32Array(N * 3), b = new Float32Array(N * 3); const A = new Float32Array(N * 3), G = new Float32Array(N * 4), metal = new Uint8Array(N);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, g = (h - 1 - y) * w + x; for (let k = 0; k < 3; k++) { A[i * 3 + k] = Math.max(alb[g * 4 + k], 0) + 0.03; a[i * 3 + k] = toLin[px[i * 4 + k]] / A[i * 3 + k]; } for (let k = 0; k < 4; k++) G[i * 4 + k] = nd[g * 4 + k]; metal[i] = alb[g * 4 + 3] < 0.75 ? 1 : 0; }
  // Stray pixels: twice, pull any pixel that is outside the middle of its same-surface neighbours back into that range.
  const near = new Float32Array(25), idx = new Int32Array(25);
  for (let round = 0; round < 2; round++) {
    await new Promise((r) => setTimeout(r)); if (!alive()) return false;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, i3 = i * 3, i4 = i * 4, d = G[i4 + 3]; let n = 0;
      for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const X = x + u, Y = y + v; if ((!u && !v) || X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = Y * w + X, j4 = j * 4; if (metal[j] !== metal[i] || Math.abs(G[j4 + 3] - d) > 0.03 * d || G[i4] * G[j4] + G[i4 + 1] * G[j4 + 1] + G[i4 + 2] * G[j4 + 2] < 0.8) continue;
        const l = a[j * 3] + a[j * 3 + 1] + a[j * 3 + 2]; let q = n++; while (q > 0 && near[q - 1] > l) { near[q] = near[q - 1]; idx[q] = idx[q - 1]; q--; } near[q] = l; idx[q] = j; }
      let from = i; if (n >= 8) { const l = a[i3] + a[i3 + 1] + a[i3 + 2], cut = metal[i] ? 1 : Math.floor(n * 0.3), lo = cut, hi = n - 1 - cut; if (l < near[lo]) from = idx[lo]; else if (l > near[hi]) from = idx[hi]; }
      for (let k = 0; k < 3; k++) b[i3 + k] = a[from * 3 + k];
    }
    [a, b] = [b, a];
  }
  const K = [0.0625, 0.25, 0.375, 0.25, 0.0625];
  for (let pass = 0; pass < 5; pass++) {
    const st = 1 << pass, sig = 1.6 / (1 + pass * 1.2);
    for (let y = 0; y < h; y++) {
      if (y % 100 === 0) { await new Promise((r) => setTimeout(r)); if (!alive()) return false; }
      for (let x = 0; x < w; x++) {
        const i = y * w + x, i3 = i * 3, i4 = i * 4; if (metal[i] && pass > 0) { b[i3] = a[i3]; b[i3 + 1] = a[i3 + 1]; b[i3 + 2] = a[i3 + 2]; continue; }
        const d = G[i4 + 3], l = a[i3] + a[i3 + 1] + a[i3 + 2]; let s0 = 0, s1 = 0, s2 = 0, W = 0;
        for (let v = -2; v <= 2; v++) { const Y = y + v * st; if (Y < 0 || Y >= h) continue; for (let u = -2; u <= 2; u++) { const X = x + u * st; if (X < 0 || X >= w) continue; const j = Y * w + X, j3 = j * 3, j4 = j * 4; if (metal[j] !== metal[i]) continue;
          const nn = G[i4] * G[j4] + G[i4 + 1] * G[j4 + 1] + G[i4 + 2] * G[j4 + 2]; if (nn < 0.75) continue; const dz = Math.abs(G[j4 + 3] - d) / (0.012 * d * st + 0.004), dl = Math.abs(a[j3] + a[j3 + 1] + a[j3 + 2] - l) / (sig * (0.15 + l)), da = (Math.abs(A[j3] - A[i3]) + Math.abs(A[j3 + 1] - A[i3 + 1]) + Math.abs(A[j3 + 2] - A[i3 + 2])) * 5;
          const n4 = nn * nn * nn * nn, wt = (K[u + 2] * K[v + 2] * n4 * n4) / ((1 + dz * dz) * (1 + dl * dl * dl * dl) * (1 + da * da)); s0 += a[j3] * wt; s1 += a[j3 + 1] * wt; s2 += a[j3 + 2] * wt; W += wt; } }
        if (W > 0) { b[i3] = s0 / W; b[i3 + 1] = s1 / W; b[i3 + 2] = s2 / W; } else { b[i3] = a[i3]; b[i3 + 1] = a[i3 + 1]; b[i3 + 2] = a[i3 + 2]; }
      }
    }
    [a, b] = [b, a];
  }
  for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) px[i * 4 + k] = toS(Math.min(1, a[i * 3 + k] * A[i * 3 + k])); return true;
}
