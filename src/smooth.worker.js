// Removes grain from raw light values, smoothing only along one surface. Runs beside the page, one per picture.
const K = [0.0625, 0.25, 0.375, 0.25, 0.0625];
function smooth(hdr, n, { alb, nd, fine }) {
  const N = n * n, A = new Float32Array(N * 3), G = new Float32Array(N * 4), metal = new Uint8Array(N), P = new Float32Array(N); let a = new Float32Array(N * 3), b = new Float32Array(N * 3);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, g = (n - 1 - y) * n + x; for (let k = 0; k < 3; k++) { A[i * 3 + k] = Math.max(fine[g * 3 + k], 0) + 0.03; a[i * 3 + k] = Math.max(0, hdr[i * 4 + k]) / A[i * 3 + k]; } for (let k = 0; k < 4; k++) G[i * 4 + k] = nd[g * 4 + k]; metal[i] = alb[g * 4 + 3] < 0.75 ? 1 : 0; }
  const same = (i, j, r) => { if (metal[i] !== metal[j]) return 0; const p = i * 4, q = j * 4, nn = G[p] * G[q] + G[p + 1] * G[q + 1] + G[p + 2] * G[q + 2]; if (nn < 0.8) return 0; const dz = (G[q + 3] - G[p + 3]) / (0.012 * G[p + 3] * r + 0.004); return (nn * nn * nn * nn) / (1 + dz * dz); }, lum = (i) => a[i * 3] + a[i * 3 + 1] + a[i * 3 + 2];
  const L = Float32Array.from({ length: N }, (_, i) => lum(i));
  for (let y = 0; y < n; y++) { for (let x = 0; x < n; x++) {      // typical light around each pixel on its own surface; single bright sparks are pulled down to it
    const i = y * n + x; let s = 0, w = 0, top = 0; for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) { const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= n || Y >= n || (!u && !v)) continue; const j = Y * n + X, k = same(i, j, 3); if (!k) continue; s += L[j] * k; w += k; if (L[j] * k > top) top = L[j] * k; }
    const m = w > 1.5 ? (s - top) / Math.max(w - 1, 0.5) : L[i]; P[i] = w > 1.5 ? (m * w + Math.min(L[i], 3 * m)) / (w + 1) : L[i]; if (w > 6 && !metal[i] && L[i] > 3 * m + 1e-6) { const f = (3 * m) / L[i]; a[i * 3] *= f; a[i * 3 + 1] *= f; a[i * 3 + 2] *= f; }
  } }
  for (let pass = 0; pass < 5; pass++) { const st = 1 << pass; for (let y = 0; y < n; y++) { for (let x = 0; x < n; x++) {
    const i = y * n + x, i3 = i * 3; if (metal[i] && pass > 0) { b[i3] = a[i3]; b[i3 + 1] = a[i3 + 1]; b[i3 + 2] = a[i3 + 2]; continue; } let s0 = 0, s1 = 0, s2 = 0, W = 0;
    for (let v = -2; v <= 2; v++) { const Y = y + v * st; if (Y < 0 || Y >= n) continue; for (let u = -2; u <= 2; u++) { const X = x + u * st; if (X < 0 || X >= n) continue; const j = Y * n + X, j3 = j * 3, g = same(i, j, st); if (!g) continue; const dl = (P[j] - P[i]) / (0.3 * (P[i] + 0.0005)), da = (Math.abs(A[j3] - A[i3]) + Math.abs(A[j3 + 1] - A[i3 + 1]) + Math.abs(A[j3 + 2] - A[i3 + 2])) * 2, wt = (K[u + 2] * K[v + 2] * g) / ((1 + dl * dl) * (1 + da * da)); s0 += a[j3] * wt; s1 += a[j3 + 1] * wt; s2 += a[j3 + 2] * wt; W += wt; } }
    if (W > 0) { b[i3] = s0 / W; b[i3 + 1] = s1 / W; b[i3 + 2] = s2 / W; } else { b[i3] = a[i3]; b[i3 + 1] = a[i3 + 1]; b[i3 + 2] = a[i3 + 2]; }
  } } [a, b] = [b, a]; }
  for (let i = 0; i < N * 3; i++) a[i] *= A[i]; return a;
}
self.onmessage = ({ data: { hdr, n, guide } }) => { const out = smooth(hdr, n, guide); self.postMessage(out, [out.buffer]); };
