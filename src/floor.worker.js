// Makes a floor's furniture shapes beside the page, which would otherwise stand still for a second or two.
const any = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : any), set: () => true, apply: () => any });
globalThis.document ??= { createElement: () => ({ getContext: () => any, width: 1, height: 1 }), createElementNS: () => ({ addEventListener() {}, removeEventListener() {} }) };   // materials are only names here; the page has the real ones
self.onmessage = async ({ data: { name, floor, detail } }) => {
  if (detail) { const { roomFacts } = await import('./rooms.js'); return self.postMessage(roomFacts()); }
  const [{ SPACES }, { flatten }, { M }] = await Promise.all([import('./spaces.js'), import('./rooms.js'), import('./materials.js')]), names = new Map(Object.entries(M).map(([k, m]) => [m, k])), move = new Set();
  const s = SPACES[name][1](floor), pack = (bin) => bin.group('').children.map(({ geometry: g, material: m }) => {
    if (!names.has(m)) throw new Error('A piece uses a material outside the shared list.'); if (g.index) move.add(g.index.array.buffer);
    return { m: names.get(m), index: g.index?.array ?? null, attrs: Object.entries(g.attributes).map(([n, a]) => { move.add(a.array.buffer); return [n, a.itemSize, a.array]; }) };
  });
  const sets = flatten(s).map(([kit, mats]) => ({ b: pack(kit.b), fine: pack(kit.fine), top: pack(kit.top), models: kit.models, mats: mats.map((w) => w.elements) }));
  self.postMessage({ sets, box: s.box, lamps: s.lamps, zones: s.zones }, [...move]);
};
