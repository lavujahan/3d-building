// Engineering details per floor, read from the architect's working drawings (sheets 1-9) and the project information report (sheet 10).
// Sizes are in metres as printed on the plans. A room is [name, length, width, notes, area]; area is given where the plan prints it, null where length x width would mislead.
export const LIFT = '2 passenger lifts, each 1.90 × 2.00 m, 0.83 m door opening, marked 10 persons';
const COLS = 'RCC, from 30 × 60 cm up to 40 × 90 cm on plan';
const MASONRY = 'Laterite masonry, 20 cm and 10 cm, plaster extra';
const WC = 'Toilet floor 5 cm lower (slab 30 cm lower)', SHADE = 'Flat sunshades, 60 cm deep, at beam bottom level', V1 = 'Toilet ventilator V1, 5.26 × 0.60 m';
const BATH = { a: '2.30 × 1.50', b: '2.40 × 1.62', c: '2.40 × 1.80', d: '1.95 × 2.00' };
const shop = (plan, third) => ({
  plan, carpet: '308.50 m² (3,319 sq ft), rentable',
  rooms: [['Showroom', 20.39, 15.2, 'Overall size; L-shaped around the stairs', 308.5], ['Toilet', 3.6, 3.1, 'Angled outer wall', null]],
  doors: ['D1, 1.50 × 2.40 m: 2, one to each stair', 'D2, 1.20 × 2.40 m: toilet'],
  windows: [`Road front: 4.73, 7.73 and ${third} m wide, full height`, 'Pool side: 4.00 and 6.50 m wide, full height', 'Ramp-side stair: 5.70 m wide, full height', V1],
  features: [WC, SHADE], structure: [['Columns', COLS], ['Walls', MASONRY]],
});
const hotel = (plan, five) => ({
  plan, carpet: '8 rooms, each with its own bathroom',
  rooms: [
    ['Room 1', 3.72, 3.56, `Bathroom ${BATH.a}`], ['Room 2', 3.72, 3.35, `Bathroom ${BATH.b}`], ['Room 3', 3.72, 3.35, `Bathroom ${BATH.b}`], ['Room 4', 4.48, 3.35, `Bathroom ${BATH.c}`],
    five ? ['Room 5', 3.3, 3.73, `Bathroom ${BATH.d}`] : ['Room 5 (family)', 3.3, 5.27, `Bathroom ${BATH.d}; sitting area`], ['Room 6', 3.3, 3.73, `Bathroom ${BATH.d}`], ['Room 7', 3.3, 3.73, `Bathroom ${BATH.d}`], ['Room 8', 3.3, 3.73, `Bathroom ${BATH.d}`],
    five ? ['Store room', 3.6, 3.1, 'Angled outer wall', null] : ['Store room', 3.7, 3.6, 'Angled outer wall', null], ['Passage', null, null, '1.83 m wide'],
  ],
  doors: ['D1, 1.80 × 2.40 m: front lift lobby', 'D3, 1.00 × 2.40 m: 8 room doors', 'D4, 0.90 × 2.40 m: 8 bathroom doors', five ? 'D2A, 1.00 × 2.40 m: store' : 'D2, 1.10 × 2.40 m: store', ...(five ? ['D2, 1.10 × 2.40 m: to the outside stair'] : [])],
  windows: ['W1, 3.00 m wide: rooms 2, 5, 6 and 8', 'W2, 2.43 m opening: room 3', 'W3, 1.80 m wide: room 7', `W4, 1.20 m wide: room 1${five ? '' : ' and the sitting area of room 5'}`, 'Room 4: 1.20 m wide; store: 1.80 m wide', 'Stair front 4.73 m and passage front 2.10 m wide, full height'],
  features: ['Service duct beside each pair of bathrooms', WC, SHADE, ...(five ? ['Outside stair down to the pool deck'] : [])], structure: [['Columns', COLS], ['Walls', MASONRY]],
  notes: ['Room numbers are added by this viewer; the plan only says “bed room”.', ...(five ? [] : ['Window W2 is labelled 3.00 m, but its opening is dimensioned 2.43 m.'])],
});

export const DETAILS = [
  {
    plan: -4.65,
    rooms: [['Parking', null, null, '15 cars on the plan'], ['Electrical room', 3.6, 3.1, 'Angled outer wall', null], ['Pump room', null, null, 'Outside the ramp-side wall, with its own door']],
    doors: ['D1, 1.50 × 2.40 m: 3 (both stairs, electrical room)', '1.20 × 2.40 m: front stair to parking'],
    windows: ['Ventilator V1, 8.38 × 0.60 m, sill 3.35 m'],
    features: ['Fire tank under the floor, 19.81 × 5.16 m, 1.60 m deep, marked 1,52,010 litres', 'Rain water tank, 25,000 litres', 'Vehicle ramp, slopes marked 1:7 and 1:5', 'VDF (vacuum dewatered) concrete floor'],
    structure: [['Columns', '30 × 60, 30 × 70, 40 × 60 and 40 × 70 cm'], ['Outer walls', 'RCC retaining wall'], ['Foundation', 'Pile foundations, as shown in section AA']],
    notes: ['Parking: the plan shows 15 cars; the project report says 20.', 'Fire tank: the label says 117 m², but the dimensions on the plan give about 102 m².'],
  },
  {
    plan: 0, carpet: '277.31 m² (2,984 sq ft), rentable',
    rooms: [['Showroom', 20.39, 15.2, 'Overall size; includes the front stair and lift', 277.31], ['Reception', 6.84, 6.81, 'Hotel entrance, with its own lift and stair', null], ['Toilet', 3.6, 3.1, 'Angled outer wall', null]],
    doors: ['D1, 2.00 × 2.40 m: reception entrance', 'D2, 1.50 × 2.40 m: front stair', 'D3, 1.20 × 2.40 m: toilet', 'Glazed showroom entrance within the 5.40 m front opening'],
    windows: ['Road front: 4.73, 5.40 and 4.75 m wide, full height', 'Pool side: 4.00 and 6.50 m wide, sill 0.25 m', 'Reception: 1.20 × 1.60 m', 'Ramp-side stair: 5.70 m wide; rear stair: fixed glass'],
    notes: ['The tiled porches, wheelchair ramps, front wall, gates, planting and signs are a design proposal in this viewer. They are not in the drawings.'],
    features: ['Entrance steps at the road front', 'Slab-covered open area on two sides', WC, SHADE], structure: [['Columns', COLS], ['Walls', MASONRY]],
  },
  { ...shop(3.9, '5.81'), notes: ['Floor level: this plan says +3.90 m, but section AA and the floor heights give +4.20 m. Ask the architect which is right.'] },
  { ...shop(7.5, '6.06'), notes: ['Floor level: this plan says +7.50 m, but section AA and the floor heights give +7.65 m. Ask the architect which is right.'] },
  {
    plan: 11.1, carpet: '2,150 sq ft (about 199.7 m²)',
    rooms: [['Restaurant', 13.7, 8.88, 'As printed; the room is not a plain rectangle', null], ['Banquet area', 6, 6.1, ''], ['Kitchen', 4.48, 6.82, 'Angled rear corner', null], ['Toilet', 3.6, 3.1, 'Angled outer wall', null], ['Foyer', null, null, 'In front of the lift'], ['Swimming pool', 4.13, 8, 'Marked at +11.40 m'], ['Kids pool', 2.5, 2.5, ''], ['Ladies’ toilet, pool', 1.4, 1.75, 'With shower'], ['Gents’ toilet, pool', 1.4, 1.75, 'With shower'], ['Pool deck', null, null, 'Raised 1.50 m, marked at +12.45 m']],
    doors: ['D1a, 1.70 × 2.40 m: banquet', 'D2, 1.50 × 2.40 m: rear stair', 'D3, 1.20 × 2.40 m: 3 (foyer, kitchen, toilet)', 'DW, 2.30 × 2.40 m: to the pool deck'],
    windows: ['Restaurant, pool side: 5.43 × 1.45 and 6.00 × 1.45 m, sill 1.55 m', 'Banquet: 2 of 2.40 m, full height', 'Ramp-side stair: 5.70 m wide', V1],
    features: ['Steps from the restaurant up to the deck', 'Outside stair from the deck to the fourth floor', 'Two water spouts and a planter box by the pools', WC, SHADE], structure: [['Columns', COLS], ['Walls', MASONRY]],
  },
  hotel(14.7, true), hotel(17.85, false), hotel(21, false), hotel(24.15, false),
  {
    plan: 27.3,
    rooms: [['Covered breakfast terrace', 9.08, 10.52, ''], ['Open terrace', null, null, 'Planted garden'], ['Kitchen', 4.48, 6.99, 'Angled rear corner', null], ['Gym', 4.48, 7, ''], ['Toilet and wash', 3.72, 3, 'Angled outer wall', null]],
    doors: ['D1, 1.80 × 2.40 m: 2 (lift lobby, gym)', 'D2, 1.50 × 2.40 m: rear stair', 'D4, 1.20 × 2.40 m: 2 (kitchen, toilet)'],
    windows: ['Road front: 4.73, 2.10 and 2.40 m wide, full height', 'Glass partition between the gym and the garden', V1],
    features: ['Service ducts from the floors below rise through the terrace', 'Roof over the breakfast area marked “industrial work to be detailed”', SHADE], structure: [['Columns', COLS], ['Walls', MASONRY]],
    notes: ['The project report gives no area for the terrace. The area shown is that of the hotel floor below.'],
  },
];
export const PROJECT_NOTES = ['Lifts: the plans mark 10 persons; the project report says 8.', 'Stair width: the plans show 1.25 m; the project report says 1.20 m.'];

const m = (v, d = 2) => v.toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d }), lv = (v) => `${v > 0 ? '+' : v < 0 ? '−' : '±'}${m(Math.abs(v))} m`;
const list = (title, a) => (a?.length ? `<h3>${title}</h3><ul>${a.map((t) => `<li>${t}</li>`).join('')}</ul>` : ''), rows = (a) => `<dl>${a.filter((r) => r && r[1]).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
export function detailsHTML(f, k) {
  const d = DETAILS[k], n = f.stairs?.[0]?.n;
  const room = ([name, a, b, note, area]) => { const A = area === undefined && a ? a * b : area; return `<tr><th scope="row">${name}${note ? `<small>${note}</small>` : ''}</th><td>${a ? `${m(a)} × ${m(b)}` : '–'}</td><td>${A ? `${m(A)}<small>${m(A * 10.7639, 0)} sq ft</small>` : '–'}</td></tr>`; };
  return `${rows([['Floor area', `${m(f.area)} m² (${m(f.sqft, 0)} sq ft)`], ['Carpet area', d.carpet], ['Floor to floor', `${m(f.height)} m`], ['Clear height below beams', `${m(f.clear)} m`], ['Finished level on plan', lv(d.plan)], ['Slab level on section AA', lv(f.level)]])}
  <h3>Rooms</h3><table><thead><tr><th scope="col">Room</th><th scope="col">Size (m)</th><th scope="col">Area (m²)</th></tr></thead><tbody>${d.rooms.map(room).join('')}</tbody></table>
  ${list('Doors', d.doors)}${list('Windows', d.windows)}
  <h3>Stairs and lifts</h3>${rows([['Stairs', '2, both marked as fire stairs in the report'], [k === 9 ? '' : 'Steps to next floor', n && `${n} risers of 15 cm, treads 30 cm`], ['Flight width', '1.25 m'], ['Lifts', LIFT]])}
  <h3>Structure</h3>${rows(d.structure)}${list('Features', d.features)}
  ${list('Check with the architect', [...(d.notes ?? []), ...PROJECT_NOTES])}
  <p>From the architect’s working drawings and project report. Room areas are length × width; “–” means the plan gives no size, or the shape is not a rectangle. Structural sizes must be taken from the structural drawings.</p>`;
}
