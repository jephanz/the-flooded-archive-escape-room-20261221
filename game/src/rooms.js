// rooms.js — the seven drowned rooms of the tidal archive, their 42
// clickable locks and clues (6 per room), objectives and tiered hints.
// Sinta, the night archivist, is locked in as the storm tide rises.

export const ITEMS = {
  brassKey:   { icon: '🗝️', name: 'Brass Key',      blurb: 'Still warm from the catalog drawer.' },
  chartKey:   { icon: '🔑', name: 'Chart Key',      blurb: 'Teeth shaped like a coastline.' },
  redLens:    { icon: '🔴', name: 'Red Lens',       blurb: 'Darkroom glass. Hides red ink, reveals the rest.' },
  darkKey:    { icon: '🗝️', name: 'Darkroom Key',   blurb: 'Smells of fixer and rain.' },
  gear:       { icon: '⚙️', name: 'Clock Gear',     blurb: 'One tooth is painted gold.' },
  valveWheel: { icon: '☸️', name: 'Valve Wheel',    blurb: 'Heavy iron, painted harbour-blue.' },
  sluiceKey:  { icon: '🔑', name: 'Sluice Key',     blurb: 'Stamped: MANUSCRIPTS — DO NOT DROWN.' },
  tideKey:    { icon: '🌊', name: 'Tide Key',       blurb: 'The last key. It hums near water.' },
  oilCan:     { icon: '🛢️', name: 'Oil Can',       blurb: 'For anything that refuses to turn.' },
  candle:     { icon: '🕯️', name: 'Storm Candle',   blurb: 'Burns even in a draught.' },
};

export const WATER_LEVELS = ['ankles', 'shins', 'knees', 'thighs', 'waist', 'chest', 'chin', '—'];

// Each room: 6 hotspots. kind drives puzzles.js; label is painted in-scene.
export const ROOMS = [
  {
    id: 'catalog', name: 'Room 1 — Catalog Room', palette: ['#1d3a3a', '#2c524c', '#d9a441'],
    objective: 'The storm door slammed shut. Find a way out of the Catalog Room.',
    hotspots: [
      { id: 'cards',   label: 'CATALOG CARDS', x: 150, y: 205, r: 62 },
      { id: 'drawer',  label: 'LOCKED DRAWER', x: 330, y: 385, r: 58 },
      { id: 'portrait',label: 'PORTRAIT',      x: 520, y: 150, r: 52 },
      { id: 'lamp',    label: 'OIL LAMP',      x: 655, y: 330, r: 46 },
      { id: 'shelf',   label: 'FLOODED SHELF', x: 800, y: 230, r: 60 },
      { id: 'door',    label: 'BRASS DOOR 🔒', x: 925, y: 300, r: 64 },
    ],
    hints: [
      'The catalog cards are not in alphabetical order. Someone filed them by number.',
      'Three cards are stamped in red. Read their drawer numbers top to bottom.',
      'The red cards read 4 · 1 · 7. Type 417 on the drawer keypad, take the Brass Key, unlock the door.',
    ],
  },
  {
    id: 'map', name: 'Room 2 — Map Room', palette: ['#1a2f45', '#274a63', '#d9a441'],
    objective: 'Charts of every drowned street. The safe under the great map is humming.',
    hotspots: [
      { id: 'greatmap', label: 'GREAT MAP',    x: 300, y: 200, r: 78 },
      { id: 'compass',  label: 'COMPASS ROSE', x: 585, y: 300, r: 56 },
      { id: 'globe',    label: 'GLOBE',        x: 725, y: 215, r: 52 },
      { id: 'safe',     label: 'DIAL SAFE',    x: 470, y: 440, r: 58 },
      { id: 'telescope',label: 'TELESCOPE',    x: 845, y: 330, r: 48 },
      { id: 'door',     label: 'CHART DOOR 🔒',x: 945, y: 300, r: 60 },
    ],
    hints: [
      'The great map has one harbour circled three times. Its grid reference is written twice.',
      'Latitude first, then longitude, then the depth sounding beside the harbour.',
      'Set the safe dials to 07 · 19 · 42. Take the Red Lens and Chart Key, unlock the Chart Door.',
    ],
  },
  {
    id: 'photo', name: 'Room 3 — Darkroom', palette: ['#2b1420', '#471c2b', '#e0654f'],
    objective: 'Red dark. A negative hangs over the developing tray, hiding its numbers.',
    hotspots: [
      { id: 'negative', label: 'NEGATIVE',     x: 260, y: 190, r: 64 },
      { id: 'tray',     label: 'DEV TRAY',     x: 455, y: 400, r: 56 },
      { id: 'cabinet',  label: 'FILM CABINET', x: 640, y: 300, r: 60 },
      { id: 'enlarger', label: 'ENLARGER',     x: 790, y: 220, r: 52 },
      { id: 'prints',   label: 'WET PRINTS',   x: 120, y: 420, r: 50 },
      { id: 'door',     label: 'DARK DOOR 🔒', x: 940, y: 300, r: 60 },
    ],
    hints: [
      'Something in your pocket was made for exactly this red light.',
      'Select the Red Lens, then click the hanging negative.',
      'Through the lens the negative reads 2 · 8 · 5. Open the film cabinet, take the Gear and Darkroom Key.',
    ],
  },
  {
    id: 'clock', name: 'Room 4 — Clock Tower', palette: ['#26203a', '#3a3260', '#d9a441'],
    objective: 'The tower clock stopped at the moment the tide turned. Its gear is missing.',
    hotspots: [
      { id: 'clockface', label: 'CLOCK FACE',  x: 330, y: 200, r: 82 },
      { id: 'gearbox',   label: 'GEARBOX',     x: 560, y: 360, r: 58 },
      { id: 'pendulum',  label: 'PENDULUM',    x: 330, y: 440, r: 50 },
      { id: 'bell',      label: 'STORM BELL',  x: 730, y: 165, r: 52 },
      { id: 'logbook',   label: 'KEEPER’S LOG',x: 820, y: 400, r: 50 },
      { id: 'door',      label: 'TOWER DOOR 🔒',x: 945, y: 300, r: 58 },
    ],
    hints: [
      'The keeper’s log says when the bell must ring. The clock face is missing more than time.',
      'Fit the Clock Gear into the gearbox first, then set the hands.',
      'Gear in, then set the dials to 11 : 47. The bell will drop the Valve Wheel and open the door.',
    ],
  },
  {
    id: 'boiler', name: 'Room 5 — Boiler Room', palette: ['#33200f', '#54341a', '#e08a3c'],
    objective: 'Steam, pressure, and four painted valves. The sluice door is sealed by pressure.',
    hotspots: [
      { id: 'boiler',  label: 'BOILER',        x: 270, y: 280, r: 88 },
      { id: 'chart',   label: 'PRESSURE CHART',x: 520, y: 170, r: 56 },
      { id: 'valves',  label: 'FOUR VALVES',   x: 620, y: 380, r: 66 },
      { id: 'pipes',   label: 'PIPES',         x: 800, y: 200, r: 52 },
      { id: 'coal',    label: 'COAL PILE',     x: 130, y: 470, r: 48 },
      { id: 'door',    label: 'SLUICE DOOR 🔒',x: 940, y: 300, r: 58 },
    ],
    hints: [
      'The pressure chart is a song: four colours, in the order the needle climbed.',
      'Something is missing from the valve manifold — a wheel, perhaps. Check your pockets.',
      'Fit the Valve Wheel, then turn Blue → Red → Gold → Green. Take the Sluice Key.',
    ],
  },
  {
    id: 'manuscript', name: 'Room 6 — Manuscript Vault', palette: ['#17301f', '#245236', '#d9a441'],
    objective: 'The oldest books in the city. A sliding shelf hides the way onward.',
    hotspots: [
      { id: 'shelfA',  label: 'SLIDING SHELF', x: 300, y: 260, r: 80 },
      { id: 'lectern', label: 'LECTERN',       x: 545, y: 390, r: 54 },
      { id: 'globe2',  label: 'ARMILLARY',     x: 700, y: 210, r: 52 },
      { id: 'candles', label: 'CANDLES',       x: 825, y: 380, r: 46 },
      { id: 'mural',   label: 'TIDE MURAL',    x: 130, y: 150, r: 54 },
      { id: 'door',    label: 'VAULT DOOR 🔒', x: 940, y: 300, r: 58 },
    ],
    hints: [
      'The lectern book lists the shelf by year. The spines are out of order.',
      'Click two books on the sliding shelf to swap them. Oldest on the left.',
      'Order the spines 1602 · 1711 · 1834 · 1907, then unlock the Vault Door with the Sluice Key.',
    ],
  },
  {
    id: 'sluice', name: 'Room 7 — The Last Sluice', palette: ['#0f2b33', '#1d4a57', '#7fd4e3'],
    objective: 'One gate between Sinta and the street. Three locks remember the whole archive.',
    hotspots: [
      { id: 'gate',    label: 'SLUICE GATE',   x: 430, y: 270, r: 92 },
      { id: 'lockA',   label: 'LOCK I · CARDS',x: 150, y: 300, r: 56 },
      { id: 'lockB',   label: 'LOCK II · FILM',x: 700, y: 300, r: 56 },
      { id: 'lockC',   label: 'LOCK III · BELL',x: 845, y: 300, r: 56 },
      { id: 'wheel',   label: 'GREAT WHEEL',   x: 430, y: 490, r: 54 },
      { id: 'plaque',  label: 'BRASS PLAQUE',  x: 150, y: 130, r: 52 },
    ],
    hints: [
      'The plaque names the three memories: the cards, the film, the bell.',
      'Each lock wants the code its room taught you. Your notebook kept them all.',
      'Lock I: 417 · Lock II: 285 · Lock III: 1147. Then fit the Tide Key and turn the Great Wheel.',
    ],
  },
];

export const TOTAL_HOTSPOTS = ROOMS.reduce((n, r) => n + r.hotspots.length, 0); // 42
export const TOTAL_MANUSCRIPTS = 9;
