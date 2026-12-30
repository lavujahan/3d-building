// Realistic trees. Near the building: a trunk and a crown of cards carrying pictures of real-shaped leaves. Further away: one picture of the whole tree that turns to face the camera.
// The pictures are made from these same trees by  npm run trees  (tools/trees.mjs).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lit, scanned } from './materials.js';

const rnd = (i, j = 0) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
export const SHEET = { a: [0, 0.5, 0.5, 1], b: [0.5, 0.5, 1, 1], frond: [0, 0.25, 1, 0.5], bark: [0.02, 0.02, 0.98, 0.23] };   // where each picture lies on the leaf sheet
export const TURNS = 8, TILTS = [6, 30, 58, 88], WIDE = 16;       // views of each tree: directions, heights in degrees, pictures per row
// crown: [x, height, z, radius] of the leafy masses of a tree 1 high and 1 wide; tone: tint of the leaves
export const KINDS = [
  { crown: [[0, 0.76, 0, 0.23], [0.16, 0.66, 0.08, 0.19], [-0.15, 0.68, 0.1, 0.19], [-0.05, 0.62, -0.17, 0.2], [0.1, 0.56, -0.12, 0.17], [0.03, 0.53, 0.16, 0.17]], leaf: 'a', tone: [1, 1, 1], fork: 0.34 },
  { crown: [[0.03, 0.84, 0, 0.15], [-0.07, 0.72, 0.06, 0.18], [0.1, 0.68, -0.05, 0.18], [-0.02, 0.56, -0.1, 0.2], [0.06, 0.5, 0.12, 0.18], [-0.13, 0.47, -0.02, 0.17]], leaf: 'a', tone: [0.8, 0.9, 0.86], fork: 0.3 },
  { crown: [[0, 0.8, 0.03, 0.18], [0.2, 0.74, 0, 0.16], [-0.2, 0.75, 0.05, 0.16], [0.03, 0.72, 0.2, 0.16], [-0.04, 0.73, -0.2, 0.17], [0.15, 0.66, -0.16, 0.14], [-0.15, 0.65, -0.13, 0.14]], leaf: 'b', tone: [1.12, 1.06, 0.82], fork: 0.44 },
  { crown: [[-0.04, 0.8, 0, 0.17], [0.11, 0.7, 0.1, 0.17], [-0.16, 0.62, 0.05, 0.17], [0.08, 0.6, -0.14, 0.19], [-0.05, 0.5, 0.15, 0.16], [0.17, 0.5, 0, 0.14]], leaf: 'b', tone: [0.94, 0.98, 0.9], fork: 0.28 },
  { crown: [[0.05, 0.78, 0.05, 0.2], [-0.12, 0.74, -0.06, 0.18], [0.15, 0.6, -0.1, 0.18], [-0.14, 0.54, 0.12, 0.19], [0.02, 0.5, -0.02, 0.2]], leaf: 'a', tone: [1.18, 1.12, 0.9], fork: 0.26 },
  { palm: 18, lean: 0.07, tone: [1, 1, 1] }, { palm: 20, lean: -0.05, tone: [1.12, 1.05, 0.84] }, { palm: 15, lean: 0.13, tone: [0.9, 0.96, 0.92] },
];

function finish(pos, uv, nor, col) { const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', pos, 3], ['uv', uv, 2], ['normal', nor, 3], ['color', col, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); return g; }
function limb(a, b, ra, rb, n = 5) {               // a branch or a piece of trunk
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(rb, ra, d.length(), n, 1, true).toNonIndexed(), p = g.attributes.uv, [u0, v0, u1, v1] = SHEET.bark, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) p.setXY(i, u0 + (u1 - u0) * p.getX(i) * 0.4, v0 + (v1 - v0) * p.getY(i)); c.fill(0.85); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
}
// One tree, 1 high and 1 wide. fine: more cards, for making the pictures
export function tree(kind, fine = false) {
  const k = KINDS[kind], pos = [], uv = [], nor = [], col = [], wood = [], V = (...a) => new THREE.Vector3(...a);
  if (k.palm) {
    const X = (t) => k.lean * t * t, N = fine ? 7 : 4, S = fine ? 8 : 4, F = fine ? k.palm + 10 : k.palm; for (let i = 0; i < N; i++) wood.push(limb([X(i / N), (i / N) * 0.86, 0], [X((i + 1) / N), ((i + 1) / N) * 0.86, 0], 0.017 - 0.006 * (i / N), 0.017 - 0.006 * ((i + 1) / N)));
    const [u0, v0, u1, v1] = SHEET.frond; for (let j = 0; j < F; j++) {
      const a = j * 2.39996 + kind, up = 1 - j / F, L = 0.33 + 0.05 * rnd(j, kind), rise = -0.35 + 1.5 * up, c = Math.cos(a), s = Math.sin(a), P = (t) => V(X(1) + c * L * t * (1 - 0.18 * up), 0.86 + L * (rise * t * 0.55 - (0.62 + 0.3 * (1 - up)) * t * t * 0.95), s * L * t * (1 - 0.18 * up)), side = V(-s, 0, c), w = 0.078, q = (0.55 + 0.45 * up) * (0.9 + 0.2 * rnd(j, 5));
      for (let i = 0; i < S; i++) for (const e of [-1, 1]) { const t0 = i / S, t1 = (i + 1) / S, A = P(t0), B = P(t1), droop = 0.45, o0 = side.clone().multiplyScalar(e * w), out = [A, B, B.clone().add(o0).add(V(0, -w * droop, 0)), A.clone().add(o0).add(V(0, -w * droop, 0))], T = [[u0 + (u1 - u0) * t0, (v0 + v1) / 2], [u0 + (u1 - u0) * t1, (v0 + v1) / 2], [u0 + (u1 - u0) * t1, e > 0 ? v1 : v0], [u0 + (u1 - u0) * t0, e > 0 ? v1 : v0]], n = V(c * 0.45, 1, s * 0.45).addScaledVector(side, e * 0.35).normalize();
        for (const m of [0, 1, 2, 0, 2, 3]) { pos.push(...out[m]); uv.push(...T[m]); nor.push(...n); const b = q * (0.7 + 0.3 * (m === 1 || m === 2 ? t1 : t0)); col.push(b * k.tone[0], b * k.tone[1], b * k.tone[2]); } }
    }
  } else {
    const [u0, v0, u1, v1] = SHEET[k.leaf]; wood.push(limb([0, 0, 0], [0.01, k.fork, 0.01], 0.034, 0.024, 6)); k.crown.slice(0, fine ? 9 : 4).forEach(([x, y, z]) => wood.push(limb([0.01, k.fork - 0.02, 0.01], [x * 0.9, y, z * 0.9], 0.017, 0.006, 4)));
    k.crown.forEach(([x, y, z, r], b) => { const n = fine ? 34 : 9; for (let i = 0; i < n; i++) {
      const h = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996 + b * 1.7 + kind, q = Math.sqrt(1 - h * h), d = V(q * Math.cos(a), h, q * Math.sin(a)), deep = fine && i % 4 === 0 ? 0.45 : 0.78, at = V(x, y, z).addScaledVector(d, r * deep), face = d.clone().add(V(rnd(i, b) - 0.5, rnd(i, b + 9) * 0.7, rnd(i, b + 5) - 0.5)).normalize(), s = r * (fine ? 0.62 : 0.88) * (0.85 + 0.3 * rnd(i, b + 3));
      const e1 = V(0, 1, 0).cross(face).normalize().applyAxisAngle(face, rnd(i, b + 7) * 6.28), e2 = face.clone().cross(e1), out = at.clone().sub(V(0, 0.6, 0)).normalize(), nn = out.lerp(d, 0.55).add(V(0, 0.25, 0)).normalize(), sh = (0.5 + 0.35 * (h * 0.5 + 0.5) + 0.3 * (y - 0.45)) * (0.9 + 0.2 * rnd(i, b + 11));
      const Q = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (const m of [0, 1, 2, 0, 2, 3]) { pos.push(...at.clone().addScaledVector(e1, Q[m][0] * s).addScaledVector(e2, Q[m][1] * s)); uv.push(u0 + ((u1 - u0) * (Q[m][0] + 1)) / 2, v0 + ((v1 - v0) * (Q[m][1] + 1)) / 2); nor.push(...nn); col.push(sh * k.tone[0], sh * k.tone[1], sh * k.tone[2]); }
    } });
  }
  return mergeGeometries([finish(pos, uv, nor, col), ...wood]);
}

// The pictures hold leaves on nothing; their colour is stored multiplied by how solid each point is, so small sizes get no dark rims.
const CLEAR = 'float solid=diffuseColor.a; vec2 px=fwidth(vMapUv)*vec2(textureSize(map,0)); diffuseColor.rgb/=max(solid,0.02); diffuseColor.a=solid*(1.0+0.22*max(0.0,log2(max(px.x,px.y))));';
const ONE_SIDE = THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0');
function leafy(map, key, head = '', body = '', plain = '') {
  const o = { map, alphaTest: 0.42, side: THREE.DoubleSide }, m = lit(new THREE.MeshStandardMaterial({ ...o, roughness: 0.85, envMapIntensity: 0.8, vertexColors: true })), first = m.onBeforeCompile, depth = new THREE.MeshDepthMaterial({ ...o, depthPacking: THREE.RGBADepthPacking });
  const change = (s) => { s.vertexShader = head + s.vertexShader; if (body) s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n' + body); if (plain) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal=faceN;').replace('#include <begin_vertex>', 'vec3 transformed=place;'); s.fragmentShader = (plain ? 'varying vec2 vNext; varying float vMix; varying vec3 vTint;\n' : '') + s.fragmentShader.replace('#include <map_fragment>', plain ? 'diffuseColor*=mix(texture2D(map,vMapUv),texture2D(map,vNext),vMix); diffuseColor.rgb*=vTint;\n' + CLEAR : '#include <map_fragment>\n' + CLEAR).replace('#include <normal_fragment_begin>', ONE_SIDE); };
  m.onBeforeCompile = (s, r) => { first(s, r); change(s); }; m.customProgramCacheKey = () => key; depth.onBeforeCompile = change; depth.customProgramCacheKey = () => key + 'depth'; return { m, depth };
}
export const near = leafy(scanned('assets/trees/leaves.webp', true), 'near-trees');
// ---- a tree far away: one card; at = foot and turn, size = width, height, kind and shade
const HEAD = `attribute vec4 at, size; varying vec2 vNext; varying float vMix; varying vec3 vTint;\n`;
const BODY = `
vec3 mid=at.xyz+vec3(0.0,size.y*0.5,0.0), back=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);
if(projectionMatrix[2][3]!=0.0) back=normalize(-transpose(mat3(viewMatrix))*viewMatrix[3].xyz-mid);
float lift=asin(clamp(back.y,-1.0,1.0)), turn=atan(back.z,back.x)+at.w, deg=degrees(lift)+(fract(at.w*7.31)-0.5)*14.0;
float row=deg<18.0?0.0:deg<44.0?1.0:deg<73.0?2.0:3.0, slot=mod(turn/6.2831853*${TURNS}.0+${TURNS * 2}.0,${TURNS}.0), s0=floor(slot), s1=mod(s0+1.0,${TURNS}.0);
vMix=smoothstep(0.3,0.7,slot-s0); vTint=vec3(size.w*(0.95+0.1*fract(at.w*3.7)),size.w,size.w*(0.92+0.1*fract(at.w*5.1)));
vec2 cell=vec2(1.0/${WIDE}.0,1.0/${(KINDS.length * TURNS * TILTS.length) / WIDE}.0), in_=uv*0.985+0.0075; float n0=size.z*${TURNS * TILTS.length}.0+row*${TURNS}.0;
vMapUv=(vec2(mod(n0+s0,${WIDE}.0),floor((n0+s0)/${WIDE}.0))+in_)*cell; vNext=(vec2(mod(n0+s1,${WIDE}.0),floor((n0+s1)/${WIDE}.0))+in_)*cell;
vec3 right=normalize(vec3(back.z,0.0,-back.x)+vec3(1e-5,0.0,0.0)), up=cross(back,right); float half_=0.5*(size.y*cos(lift)+size.x*abs(sin(lift)));
vec3 place=mid+right*(uv.x-0.5)*size.x+up*(uv.y*2.0-1.0)*half_, faceN=normalize(right*(uv.x-0.5)*1.6+up*(uv.y-0.5)*1.4+back*0.55+vec3(0.0,0.45,0.0));
`;
const far = leafy(scanned('assets/trees/views.webp', true), 'far-trees', HEAD, BODY, true); far.m.vertexColors = false; far.depth.defines = {};
export const farMaterial = far.m;
export function farTrees(list, shadow) {          // list: [x, z, width, height, kind, turn, shade]
  const q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = q.index; for (const n of ['position', 'normal', 'uv']) g.setAttribute(n, q.attributes[n]); g.instanceCount = list.length;
  g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((t) => [t[0], -0.1, t[1], t[5]])), 4)); g.setAttribute('size', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((t) => [t[2], t[3], t[4], t[6]])), 4));
  const b = new THREE.Box3(); list.forEach((t) => { b.expandByPoint(new THREE.Vector3(t[0] - t[2], 0, t[1] - t[2])); b.expandByPoint(new THREE.Vector3(t[0] + t[2], t[3], t[1] + t[2])); }); g.boundingBox = b; g.boundingSphere = b.getBoundingSphere(new THREE.Sphere());
  const m = new THREE.Mesh(g, far.m); m.customDepthMaterial = far.depth; m.castShadow = shadow; m.receiveShadow = false; m.raycast = () => {}; return m;
}
