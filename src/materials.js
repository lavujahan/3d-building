// Materials. Every texture is drawn in code and mapped by world position, so nothing needs UVs or image files.
import * as THREE from 'three';
import { phone } from './device.js';

export const cutOn = { value: 0 };

function rng(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
function canvas(size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size, rng(size + 7));
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const speckle = (g, s, r, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '40,20,10'},${a * r()})`; g.fillRect(r() * s, r() * s, 1 + r() * 3, 1 + r() * 3); } };
const T = {
  teak: canvas(512, (g, s, r) => {                       // four planks, lengths staggered
    for (let p = 0; p < 4; p++) {
      const y = (p * s) / 4, l = 40 + r() * 8; g.fillStyle = `hsl(${27 + r() * 5},${34 + r() * 7}%,${l + 4}%)`; g.fillRect(0, y, s, s / 4);
      for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(60,28,8,${0.05 + r() * 0.13})`; g.lineWidth = 0.6 + r() * 1.6; const v = y + (r() * s) / 4, w = r() * 7; g.beginPath(); g.moveTo(0, v); g.bezierCurveTo(s * 0.3, v + w, s * 0.7, v - w, s, v); g.stroke(); }
      g.fillStyle = 'rgba(30,14,4,.55)'; g.fillRect(0, y, s, 2); g.fillRect((((p * 0.37) % 1) * s) | 0, y, 2, s / 4);
    }
  }),
  athangudi: canvas(512, (g, s) => {                     // hand-made cement tile, 2 x 2
    const h = s / 2;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      g.save(); g.translate(i * h + h / 2, j * h + h / 2); g.fillStyle = '#efe4c8'; g.fillRect(-h / 2, -h / 2, h, h);
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.fillStyle = '#a63d2b'; g.beginPath(); g.arc((a * h) / 2, (b * h) / 2, h * 0.3, 0, 7); g.fill(); g.fillStyle = '#e0a93c'; g.beginPath(); g.arc((a * h) / 2, (b * h) / 2, h * 0.2, 0, 7); g.fill(); g.fillStyle = '#2f5d4b'; g.beginPath(); g.arc((a * h) / 2, (b * h) / 2, h * 0.1, 0, 7); g.fill(); }
      for (let k = 0; k < 8; k++) { g.rotate(Math.PI / 4); g.fillStyle = k % 2 ? '#2f5d4b' : '#a63d2b'; g.beginPath(); g.ellipse(0, -h * 0.17, h * 0.055, h * 0.13, 0, 0, 7); g.fill(); }
      g.fillStyle = '#e0a93c'; g.beginPath(); g.arc(0, 0, h * 0.06, 0, 7); g.fill(); g.strokeStyle = 'rgba(70,50,30,.5)'; g.lineWidth = 2; g.strokeRect(-h / 2, -h / 2, h, h); g.restore();
    }
    speckle(g, s, rng(91), 5200, 0.2);
  }),
  laterite: canvas(512, (g, s, r) => {
    g.fillStyle = '#8f5a42'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < 4; y++) for (let x = -1; x < 2; x++) { g.fillStyle = `hsl(${14 + r() * 7},${29 + r() * 8}%,${42 + r() * 8}%)`; g.fillRect(x * 256 + (y % 2) * 128 + 3, y * 128 + 3, 250, 122); }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(50,20,10,${r() * 0.35})`; g.beginPath(); g.arc(r() * s, r() * s, 1 + r() * 3.4, 0, 7); g.fill(); }
  }),
  clay: canvas(256, (g, s, r) => {                       // Mangalore roof tiles
    for (let y = 0; y < 4; y++) for (let x = 0; x < 8; x++) { const gr = g.createLinearGradient(x * 32, 0, x * 32 + 32, 0), l = 40 + r() * 8; gr.addColorStop(0, `hsl(14,40%,${l - 13}%)`); gr.addColorStop(0.5, `hsl(16,42%,${l + 7}%)`); gr.addColorStop(1, `hsl(14,40%,${l - 13}%)`); g.fillStyle = gr; g.fillRect(x * 32, y * 64, 32, 64); g.fillStyle = 'rgba(40,12,4,.5)'; g.fillRect(x * 32, y * 64, 32, 4); }
  }),
  terracotta: canvas(256, (g, s, r) => { for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = `hsl(${15 + r() * 4},36%,${45 + r() * 7}%)`; g.fillRect(x * 128, y * 128, 128, 128); g.strokeStyle = '#c9ab90'; g.lineWidth = 3; g.strokeRect(x * 128, y * 128, 128, 128); } speckle(g, s, r, 500, 0.12); }),
  stone: canvas(256, (g, s, r) => { g.fillStyle = '#e9e2d3'; g.fillRect(0, 0, s, s); speckle(g, s, r, 1600, 0.13); g.strokeStyle = '#c9c0ae'; g.lineWidth = 2; g.strokeRect(0, 0, s, s); }),
  tiles: canvas(128, (g, s) => { g.fillStyle = '#eef0ea'; g.fillRect(0, 0, s, s); g.strokeStyle = '#b9c1bb'; g.lineWidth = 3; g.strokeRect(0, 0, s, s); }),
  plaster: canvas(256, (g, s, r) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, s, s); speckle(g, s, r, 1300, 0.045); }),
  land: canvas(512, (g, s, r) => {                       // grass, scrub and bare laterite soil seen from above
    g.fillStyle = '#7f9159'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 420; i++) { const x = r() * s, y = r() * s, q = 8 + r() * 46, c = r() > 0.8 ? '150,112,78' : r() > 0.5 ? '96,122,66' : '142,156,98'; for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { if (x + dx < -60 || x + dx > s + 60 || y + dy < -60 || y + dy > s + 60) continue; const l = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, q); l.addColorStop(0, `rgba(${c},.34)`); l.addColorStop(1, `rgba(${c},0)`); g.fillStyle = l; g.fillRect(x + dx - q, y + dy - q, q * 2, q * 2); } }
    speckle(g, s, r, 6000, 0.1);
  }),
  cane: canvas(64, (g, s) => { g.fillStyle = '#d3ab6c'; g.fillRect(0, 0, s, s); g.fillStyle = '#a97d42'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) g.fillRect(i * 16, j * 16, 14, 14); }),
};
// Kerala mural panel: a lotus on ochre red
const muralTex = canvas(512, (g, s) => {
  g.fillStyle = '#b5532a'; g.fillRect(0, 0, s, s); g.strokeStyle = '#e2ae45'; g.lineWidth = 16; g.strokeRect(22, 22, s - 44, s - 44); g.lineWidth = 4; g.strokeRect(44, 44, s - 88, s - 88);
  g.fillStyle = '#2f5d4b'; for (const x of [-150, -75, 0, 75, 150]) { g.beginPath(); g.ellipse(256 + x, 392, 62, 22, 0, 0, 7); g.fill(); }
  for (const [w, l, c] of [[1.15, 175, '#e8b04a'], [0.75, 190, '#d9694a'], [0.35, 200, '#f0cf8a']]) for (const d of [-1, 1]) { g.save(); g.translate(256, 380); g.rotate(d * w); g.fillStyle = c; g.strokeStyle = '#5a2314'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-58, -l * 0.6, 0, -l); g.quadraticCurveTo(58, -l * 0.6, 0, 0); g.fill(); g.stroke(); g.restore(); }
  g.fillStyle = '#f0d79c'; g.strokeStyle = '#5a2314'; g.lineWidth = 4; g.beginPath(); g.moveTo(256, 380); g.quadraticCurveTo(196, 262, 256, 172); g.quadraticCurveTo(316, 262, 256, 380); g.fill(); g.stroke();
});

// Light volumes: bounced light worked out in advance for a room (see tools/bake.mjs), looked up by position and direction.
export const volume = { volOn: { value: 0 }, volTex: { value: null }, volMin: { value: new THREE.Vector3() }, volSize: { value: new THREE.Vector3(1, 1, 1) }, volN: { value: new THREE.Vector3(1, 1, 1) }, volGain: { value: 1 }, volOff: { value: 0.13 } };
{ const t = new THREE.Data3DTexture(new Uint16Array(4 * 4), 1, 1, 4); t.type = THREE.HalfFloatType; t.needsUpdate = true; volume.volTex.value = t; }

export function lit(m) {                                // adds the light volume, and dark insides while a section is cut
  m.onBeforeCompile = (s) => {
    s.uniforms.cutOn = cutOn; Object.assign(s.uniforms, volume);
    s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n\n#ifdef USE_INSTANCING\nvW=(modelMatrix*instanceMatrix*vec4(transformed,1.0)).xyz;\n#else\nvW=(modelMatrix*vec4(transformed,1.0)).xyz;\n#endif');
    s.fragmentShader = 'uniform float cutOn, volOn, volGain, volOff; uniform highp sampler3D volTex; uniform vec3 volMin, volSize, volN; varying vec3 vW;\n' + s.fragmentShader
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
if(volOn>0.5){
  vec3 wN=inverseTransformDirection(geometryNormal,viewMatrix), q=(vW+wN*volOff-volMin)/volSize;
  vec3 rim=vec3(0.06,0.4,0.06)/volSize; if(all(greaterThan(q,-rim))&&all(lessThan(q,1.0+rim))){
    vec3 p=clamp(q*(volN-1.0)+0.5,vec3(0.5),volN-0.5); p.xy/=volN.xy; float d=volN.z*4.0;
    vec3 c0=texture(volTex,vec3(p.xy,p.z/d)).rgb, cx=texture(volTex,vec3(p.xy,(p.z+volN.z)/d)).rgb, cy=texture(volTex,vec3(p.xy,(p.z+volN.z*2.0)/d)).rgb, cz=texture(volTex,vec3(p.xy,(p.z+volN.z*3.0)/d)).rgb;
    irradiance=PI*volGain*max(c0+2.0*(cx*wN.x+cy*wN.y+cz*wN.z),c0*0.2);
    vec3 wR=inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix);
    radiance=mix(radiance,volGain*max(c0+2.0*(cx*wR.x+cy*wR.y+cz*wR.z),c0*0.2),smoothstep(0.25,0.75,material.roughness));
  }
}`)
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif(cutOn>0.5 && !gl_FrontFacing) gl_FragColor=vec4(0.03,0.045,0.05,1.0);');
  };
  return m;
}
// Photographed materials. The browser unpacks each picture beside the page, once, however many materials share it. Phones get the relief at half size, which their screens cannot show finer.
const photos = new Map(); export const allPhotos = () => [...photos.values()]; export const photosOf = (textures) => Promise.all([...photos.values()].filter((p) => textures.has(p.t)).map((p) => p.done));
const unpack = async (t, url, more) => {
  const o = { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none', resizeQuality: 'high', ...more };
  try { t.image = await createImageBitmap(await (await fetch(url)).blob(), o); t.flipY = false; } catch { t.image = await new THREE.ImageLoader().loadAsync(url); } t.needsUpdate = true;
};
function photo(name, map) {
  const url = `assets/textures/${name}/${map}.jpg`; if (photos.has(url)) return photos.get(url).t; const t = new THREE.Texture(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (map === 'color') t.colorSpace = THREE.SRGBColorSpace;
  photos.set(url, { t, done: typeof window === 'undefined' ? null : unpack(t, url, phone && map !== 'color' ? { resizeWidth: 512, resizeHeight: 512 } : {}).catch((e) => console.warn(e.message)) }); return t;      // the workers and the Node tools need no pictures
}
export function scanned(url, clear = false) {           // one picture used as it is. clear: it has see-through parts
  const t = new THREE.Texture(); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; photos.set(url, { t, done: typeof window === 'undefined' ? null : unpack(t, url, clear ? { premultiplyAlpha: 'premultiply' } : {}).catch((e) => console.warn(e.message)) }); return t;
}

// tex: drawn texture; scan: photographed material; relief: only its surface relief; size: metres per repeat; grain: 'u' | 'v'
function mat(color, o = {}) {
  const { tex, scan, relief, size = 1, grain, bump = 1, ...rest } = o, m = new THREE.MeshStandardMaterial({ color, roughness: 0.85, side: THREE.DoubleSide, ...rest });
  if (tex) m.map = tex; if (scan) m.map = photo(scan, 'color');
  if (scan || relief) { m.normalMap = photo(scan ?? relief, 'normal'); m.normalScale.set(bump, bump); }
  if (scan) m.roughnessMap = photo(scan, 'arm');
  if (tex || scan || relief) m.userData.uv = { size, grain };
  if (scan) m.userData.scan = scan;
  return o.transparent ? m : lit(m);
}

// Texture coordinates from position, with wood grain running along the longest side of each piece.
let piece = 0;
export function mapUV(g, m, dims) {
  const { size, grain } = m.userData.uv, p = g.attributes.position, uv = new Float32Array(p.count * 2), off = grain ? [(++piece * 0.377) % 1, (piece * 0.613) % 1] : [0, 0];
  const len = dims ?? (() => { g.computeBoundingBox(); return g.boundingBox.getSize(new THREE.Vector3()).toArray(); })();
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    A.fromBufferAttribute(p, i); B.fromBufferAttribute(p, i + 1).sub(A); C.fromBufferAttribute(p, i + 2).sub(A); B.cross(C);
    const n = [Math.abs(B.x), Math.abs(B.y), Math.abs(B.z)], k = n[1] >= n[0] && n[1] >= n[2] ? 1 : n[0] > n[2] ? 0 : 2;
    let [a, b] = k === 1 ? [0, 2] : k === 0 ? [2, 1] : [0, 1];
    if (grain) { if (len[b] > len[a]) [a, b] = [b, a]; if (grain === 'v') [a, b] = [b, a]; }
    for (let j = 0; j < 3; j++) { uv[(i + j) * 2] = p.array[(i + j) * 3 + a] / size + off[0]; uv[(i + j) * 2 + 1] = p.array[(i + j) * 3 + b] / size + off[1]; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
export const M = {
  // building
  wall: mat('#f3ede1', { relief: 'white_plaster_02', size: 1.8, bump: 0.45, roughness: 0.92 }), fin: mat('#ffffff', { tex: T.laterite, size: 1.2 }), col: mat('#d8cdb8'), slab: mat('#d9d2c4'),
  roofs: mat('#ffffff', { scan: 'clay_roof_tiles_02', size: 2.6, vertexColors: true }), shade: mat('#ffffff', { scan: 'clay_roof_tiles_02', size: 2.6 }), frame: mat('#4a2f1e', { roughness: 0.55 }), rail: mat('#33393b', { metalness: 0.5, roughness: 0.5 }), door: mat('#c08a60', { scan: 'teak_veneer', grain: 'u', size: 1.2, roughness: 0.75 }),
  lift: mat('#b9a06c', { metalness: 0.75, roughness: 0.32 }), stair: mat('#cfc7b8'), deck: mat('#d8b48e', { scan: 'teak_veneer', grain: 'u', size: 1.3 }), tile: mat('#e3f0f1'), earth: mat('#a5684c'), paving: mat('#cfc9bb', { tex: T.stone, size: 1.2 }), road: mat('#5d6266'),
  grass: mat('#8fa86c'), fence: mat('#ffffff', { tex: T.laterite, size: 1.2 }), green: mat('#4d7d3c'), leaf: mat('#3f7a35', { roughness: 0.6 }), trunk: mat('#8d7a62'),
  // floors
  fTeak: mat('#ecd3b8', { tex: T.teak, size: 1.2, roughness: 0.45 }), fAthan: mat('#ffffff', { tex: T.athangudi, size: 0.8, roughness: 0.4 }), fTerra: mat(new THREE.Color(1.75, 1.5, 1.4), { scan: 'terracotta_floor_tiles', size: 2.6, roughness: 0.8 }), fStone: mat(new THREE.Color(1.15, 1.2, 1.35), { scan: 'marble_01', size: 2.4, roughness: 0.6 }), fTile: mat('#ffffff', { tex: T.tiles, size: 0.3, roughness: 0.4 }),
  // furniture
  wood: mat(new THREE.Color(0.68, 0.36, 0.19), { scan: 'teak_veneer', grain: 'u', size: 1.1, roughness: 1.05 }), dark: mat(new THREE.Color(0.72, 0.55, 0.45), { scan: 'rosewood_veneer1', grain: 'v', size: 0.9, roughness: 1.1 }), cane: mat('#ffffff', { tex: T.cane, size: 0.055, roughness: 0.6 }), linen: mat('#f3ead6', { relief: 'rough_linen', size: 0.35, bump: 0.8, roughness: 0.95 }), gold: mat('#b98a34', { relief: 'crepe_satin', size: 0.2, roughness: 0.42, metalness: 0.55 }), red: mat('#7d1f1c', { relief: 'rough_linen', size: 0.3, roughness: 0.8 }),
  brass: mat('#b4843f', { metalness: 1, roughness: 0.22 }), granite: mat('#26282b', { roughness: 0.45, envMapIntensity: 0.35 }), steel: mat('#c4c9cb', { metalness: 0.8, roughness: 0.3 }), sanitary: mat('#ffffff', { roughness: 0.25 }), clayPot: mat('#a9573a'), flower: mat('#e8862e'), screen: mat('#15191b', { roughness: 0.2 }), mirror: mat('#cfdcdf', { metalness: 0.95, roughness: 0.08 }),
  mural: lit(new THREE.MeshStandardMaterial({ map: muralTex, roughness: 0.8, side: THREE.DoubleSide })),
  glow: mat('#ffe2ad', { emissive: '#ffb85c', emissiveIntensity: 0.5 }), flame: mat('#ffd27a', { emissive: '#ff9a2e', emissiveIntensity: 1.5 }),
  lampshade: mat('#f5e3c0', { emissive: '#ffb870', emissiveIntensity: 0.5, relief: 'rough_linen', size: 0.3 }), jaliGlow: mat('#ffd9a0', { emissive: '#ffa850', emissiveIntensity: 0.6 }), cover: mat('#7a201d', { relief: 'rough_linen', size: 0.3, bump: 1.2, roughness: 0.9 }), petalRed: mat('#a3261d'),
  still: mat('#3a3324', { transparent: true, opacity: 0.6, roughness: 0.04 }),
  sheer: mat('#fffaf0', { transparent: true, opacity: 0.42, depthWrite: false }), plank: mat(new THREE.Color(0.72, 0.42, 0.24), { scan: 'teak_veneer', size: 1.3, grain: 'u', roughness: 1.15, vertexColors: true }), oxide: mat(new THREE.Color(1.9, 1.45, 1.3), { scan: 'terracotta_floor_tiles', size: 2.8, roughness: 0.62 }),
  indigo: mat('#2c3a5c', { relief: 'rough_linen', size: 0.3, bump: 1.2, roughness: 0.9 }), forest: mat('#2f4a38', { relief: 'rough_linen', size: 0.3, bump: 1.2, roughness: 0.9 }), turmeric: mat('#c08a2c', { relief: 'rough_linen', size: 0.3, bump: 1.2, roughness: 0.9 }),
  slate: mat(new THREE.Color(1.5, 1.45, 1.4), { scan: 'granite_tile', size: 1.6, roughness: 0.75 }), check: mat(new THREE.Color(1.15, 1.05, 0.95), { scan: 'floor_tiles_06', size: 1.8, roughness: 0.6 }), wallTile: mat(new THREE.Color(1.25, 1.3, 1.42), { scan: 'marble_01', size: 1.5, roughness: 0.45 }), athan: mat('#e9e2d6', { tex: T.athangudi, relief: 'white_plaster_02', size: 0.8, bump: 0.35, roughness: 0.5 }), ceiling: mat('#efe8da', { relief: 'white_plaster_02', size: 1.8, bump: 0.3, roughness: 0.95 }),
  pot: mat('#a4583c', { relief: 'white_plaster_02', size: 0.5, bump: 0.8, roughness: 0.9 }), soil: mat('#2b1d14', { roughness: 1 }), rubber: mat('#1c1f21', { roughness: 0.75 }), banana: mat('#4c8a3a', { roughness: 0.5 }), rice: mat('#f4efe2', { roughness: 0.95 }), curry: mat('#b5651f', { roughness: 0.5 }), blade: mat('#7f9d4c', { roughness: 0.8 }), brush: mat('#8d9396', { metalness: 1, roughness: 0.36 }), chrome: mat('#d5dadc', { metalness: 1, roughness: 0.12 }), silver: mat('#cfd9dc', { metalness: 1, roughness: 0.05 }),
  sett: mat('#a79f92', { relief: 'granite_tile', size: 0.8, roughness: 0.9 }), settDark: mat('#7f7a73', { relief: 'granite_tile', size: 0.8, roughness: 0.9 }),
  tileRoof: mat('#a8552f', { relief: 'white_plaster_02', size: 0.6, bump: 0.9, vertexColors: true, roughness: 0.88 }),
  land: mat('#ffffff', { tex: T.land, size: 90, roughness: 1 }),
  // cars, glass, water
  carPaint: mat('#ffffff', { metalness: 0.25, roughness: 0.34, vertexColors: true }), tyre: mat('#24282a'),
  glass: mat('#9cc7cf', { transparent: true, opacity: 0.3, roughness: 0.06, metalness: 0.1, depthWrite: false, emissive: '#ffab4d', emissiveIntensity: 0 }),
  water: mat('#2fa3bd', { transparent: true, opacity: 0.82, roughness: 0.08, emissive: '#1d9fc0', emissiveIntensity: 0 }),
};
// Where two surfaces share a plane, the one further back in this list gives way, so they never flicker as the view moves.
const back = (n, ...list) => list.forEach((m) => { m.polygonOffset = true; m.polygonOffsetFactor = n; m.polygonOffsetUnits = n * 2; });
back(1, M.tile, M.slate, M.sett, M.fStone, M.stair); back(1.5, M.paving); back(2, M.wall); back(3, M.slab, M.col); back(4, M.earth);
