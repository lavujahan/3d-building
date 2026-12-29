// Room names and place names, drawn on top of the scene.
import * as THREE from 'three';
interface Text { name: string; sub?: string; x: number; y: number }
function label({ name, sub, x, y }: Text, z: number) {
  const c = document.createElement('canvas'), g = c.getContext('2d')!, f = (s: number, w: number) => `${w} ${s}px "Segoe UI",system-ui,sans-serif`;
  g.font = f(44, 650); let w = g.measureText(name).width; g.font = f(32, 400); w = Math.ceil(Math.max(w, sub ? g.measureText(sub).width : 0)) + 44; c.width = w; c.height = sub ? 116 : 72;
  g.fillStyle = 'rgba(26,21,17,.84)'; g.beginPath(); g.roundRect(0, 0, w, c.height, 14); g.fill(); g.textAlign = 'center'; g.fillStyle = '#f6efe4'; g.font = f(44, 650); g.fillText(name, w / 2, 51); if (sub) { g.fillStyle = '#c9bba7'; g.font = f(32, 400); g.fillText(sub, w / 2, 95); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, depthWrite: false, sizeAttenuation: false, toneMapped: false, fog: false }));
  s.userData.name = name; s.userData.px = [w * 0.31, c.height * 0.31]; s.position.set(x, z, -y); s.renderOrder = 9; return s;
}
export function makeLabels(data: { floors: any[] }, places: Text[]) {
  const overlay = new THREE.Scene(), spots = new THREE.Group();
  const labels = data.floors.map((f, k) => { const g = new THREE.Group(); f.labels.forEach((l: Text) => g.add(label(l, f.level + (k === 4 && l.x > 14.2 ? 2 : 1.3)))); g.visible = false; overlay.add(g); return g; });
  places.filter((p, i) => places.findIndex((q) => Math.hypot(q.x - p.x, q.y - p.y) < 12) === i && Math.hypot(p.x - 10, p.y - 10) < 260).forEach((p) => spots.add(label(p, 16)));
  spots.add(label({ name: 'Your building', x: 10, y: 10 }, 40), label({ name: 'NH66', sub: 'Kannur–Calicut bypass', x: 62, y: -19 }, 3)); spots.visible = false; overlay.add(spots); return { overlay, labels, spots };
}
