// puzzles.js — every lock in the archive: keypads, dial safes, a clock,
// coloured valves, a sliding bookshelf, and the three-memory final gate.
// Rule of the house: every code is clued in its room and re-readable in
// Sinta's notebook. Nothing here is blind guessing.

import { state, hasItem, giveItem, findManuscript, log } from './inventory.js';
import { sfx } from './audio.js';

let api = { refresh() {}, advance() {}, finish() {} };
export function bindPuzzleApi(handlers) { api = handlers; }

function say(text, kind) { log(text, kind); }
function manuscript(id, title) {
  if (findManuscript(id, title)) {
    sfx.page();
    say(`📜 Lost manuscript found: “${title}” (${state.manuscripts.size}/9).`, 'clue');
  }
}
function pickup(id, text) {
  const item = giveItem(id);
  sfx.pickup();
  say(`${item.icon} Took the ${item.name}. ${text || item.blurb}`, 'good');
}
function needSelected(itemId, itemName, where) {
  if (state.selected === itemId) return true;
  if (hasItem(itemId)) say(`Select the ${itemName} in your inventory first, then click ${where}.`, 'sys');
  return false;
}

// ---------- lock consoles (right-hand panel) ----------
export function openKeypad(title, code, onSuccess) {
  state.console = { type: 'keypad', title, code, entry: '', onSuccess };
  sfx.click();
  api.refresh();
}
export function openDials(title, dials, target, onSuccess) {
  state.console = { type: 'dials', title, dials, target, onSuccess };
  sfx.click();
  api.refresh();
}
export function openValves() {
  state.console = { type: 'valves', title: '☸️ FOUR VALVES — sing the needle song', progress: [] };
  api.refresh();
}
export function openBooks() {
  if (!state.flags.bookOrder) state.flags.bookOrder = [1834, 1602, 1907, 1711];
  state.console = { type: 'books', title: '📚 SLIDING SHELF — oldest first', picked: null };
  api.refresh();
}
export function closeConsole() { state.console = null; api.refresh(); }

const VALVE_ORDER = ['blue', 'red', 'gold', 'green'];
const VALVE_STYLE = {
  blue: ['#2e7ab8', 'BLUE'], red: ['#c0392b', 'RED'],
  gold: ['#d9a441', 'GOLD'], green: ['#3d9a5f', 'GREEN'],
};

function fail(message) {
  state.wrong++;
  sfx.deny();
  say(message, 'bad');
  const box = document.getElementById('consoleBox');
  box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
  api.refresh();
}

export function pressConsoleKey(key) {
  const c = state.console;
  if (!c || c.type !== 'keypad') return false;
  if (/^[0-9]$/.test(key)) keypadDigit(key);
  else if (key === 'Enter') keypadEnter();
  else if (key === 'Backspace') { c.entry = c.entry.slice(0, -1); api.refresh(); }
  else return false;
  return true;
}
function keypadDigit(d) {
  const c = state.console;
  if (c.entry.length >= c.code.length) return;
  c.entry += d;
  sfx.beep(Number(d));
  api.refresh();
}
function keypadEnter() {
  const c = state.console;
  if (c.entry === c.code) {
    const done = c.onSuccess;
    state.console = null;
    sfx.unlock();
    done();
  } else {
    c.entry = '';
    fail('✖ The lock buzzes and resets. The clue is still in this room — check the notebook.');
  }
}

export function renderConsole() {
  const title = document.getElementById('consoleTitle');
  const body = document.getElementById('consoleBody');
  const c = state.console;
  body.innerHTML = '';
  if (!c) {
    title.textContent = '🔒 LOCK CONSOLE';
    const learned = [];
    if (state.flags.cardsSeen) learned.push('🗂️ Cards: <b>4 · 1 · 7</b>');
    if (state.flags.mapSeen) learned.push('🗺️ Harbour: <b>07 · 19 · 42</b>');
    if (state.flags.negativeSeen) learned.push('🎞️ Negative: <b>2 · 8 · 5</b>');
    if (state.flags.logSeen) learned.push('🔔 Bell: <b>11:47</b>');
    if (state.flags.chartSeen) learned.push('☸️ Valves: <b>blue red gold green</b>');
    if (state.flags.lecternSeen) learned.push('📚 Shelf: <b>1602 1711 1834 1907</b>');
    body.innerHTML = `<p class="consoleNote">Click a brass ring in the room. Locks open here — ` +
      `keypads, dials, valves and shelves all answer in this console.</p>` +
      (learned.length ? `<p class="consoleNote" style="margin-top:8px">Notebook clues:<br>${learned.join('<br>')}</p>` : '');
    return;
  }
  title.textContent = c.title;
  if (c.type === 'keypad') {
    const readout = document.createElement('div');
    readout.className = 'readout';
    readout.textContent = c.entry.padEnd(c.code.length, '•').split('').join(' ');
    body.appendChild(readout);
    const pad = document.createElement('div');
    pad.className = 'keypad';
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '⏎ OPEN'].forEach(label => {
      const b = document.createElement('button');
      b.textContent = label;
      b.addEventListener('click', () => {
        if (label === '⌫') { c.entry = c.entry.slice(0, -1); sfx.click(); api.refresh(); }
        else if (label.startsWith('⏎')) keypadEnter();
        else keypadDigit(label);
      });
      pad.appendChild(b);
    });
    body.appendChild(pad);
  } else if (c.type === 'dials') {
    const row = document.createElement('div');
    row.className = 'dialRow';
    c.dials.forEach((dial, i) => {
      const wrap = document.createElement('div');
      wrap.className = 'dial';
      wrap.innerHTML = `<div class="face">${String(dial.value).padStart(2, '0')}</div>`;
      const mk = (label, delta) => {
        const b = document.createElement('button');
        b.textContent = label;
        b.addEventListener('click', () => {
          const span = dial.max - dial.min + 1;
          dial.value = dial.min + ((dial.value - dial.min + delta) % span + span) % span;
          sfx.click();
          api.refresh();
        });
        return b;
      };
      wrap.append(mk('−10', -10), mk('−', -1), mk('+', 1), mk('+10', 10));
      const lab = document.createElement('label');
      lab.textContent = dial.label;
      wrap.appendChild(lab);
      row.appendChild(wrap);
      void i;
    });
    body.appendChild(row);
    const open = document.createElement('button');
    open.className = 'bigBtn';
    open.textContent = '🔓 TRY THE DIALS';
    open.addEventListener('click', () => {
      if (c.dials.every((d, i) => d.value === c.target[i])) {
        const done = c.onSuccess;
        state.console = null;
        sfx.unlock();
        done();
      } else fail('✖ The dials grind and refuse. Re-read the clue in this room.');
    });
    body.appendChild(open);
  } else if (c.type === 'valves') {
    const dots = document.createElement('div');
    dots.className = 'readout';
    dots.textContent = VALVE_ORDER.map((_, i) => (i < c.progress.length ? '●' : '○')).join(' ');
    body.appendChild(dots);
    const row = document.createElement('div');
    row.className = 'valveRow';
    Object.entries(VALVE_STYLE).forEach(([id, [color, name]]) => {
      const b = document.createElement('button');
      b.className = 'valve';
      b.style.background = color;
      b.textContent = '☸';
      b.title = `${name} valve`;
      b.addEventListener('click', () => turnValve(id));
      row.appendChild(b);
    });
    body.appendChild(row);
    const note = document.createElement('p');
    note.className = 'consoleNote';
    note.style.textAlign = 'center';
    note.textContent = 'Turn them in the order the needle sang.';
    body.appendChild(note);
  } else if (c.type === 'books') {
    const row = document.createElement('div');
    row.className = 'bookRow';
    const colors = { 1602: '#7a3b2e', 1711: '#2e5a6b', 1834: '#3d6b4f', 1907: '#5a2e4f' };
    state.flags.bookOrder.forEach((year, i) => {
      const b = document.createElement('button');
      b.className = 'bookBtn' + (c.picked === i ? ' picked' : '');
      b.style.background = colors[year];
      b.textContent = year;
      b.addEventListener('click', () => pickBook(i));
      row.appendChild(b);
    });
    body.appendChild(row);
    const note = document.createElement('p');
    note.className = 'consoleNote';
    note.style.marginTop = '8px';
    note.textContent = 'Click two spines to swap them. Oldest on the left, as the lectern says.';
    body.appendChild(note);
  }
  const close = document.createElement('button');
  close.className = 'bigBtn';
  close.textContent = '↩ Step back (Esc)';
  close.addEventListener('click', closeConsole);
  body.appendChild(close);
}

function turnValve(id) {
  const c = state.console;
  sfx.valve();
  if (VALVE_ORDER[c.progress.length] === id) {
    c.progress.push(id);
    say(`☸️ The ${VALVE_STYLE[id][1].toLowerCase()} valve turns with a hiss. (${c.progress.length}/4)`, 'good');
    if (c.progress.length === 4) {
      state.console = null;
      state.flags.valvesDone = true;
      sfx.splash();
      say('💨 Pressure equalises! The sluice door sighs open and a key drops from the manifold.', 'good');
      pickup('sluiceKey');
    }
    api.refresh();
  } else {
    c.progress = [];
    fail('✖ Wrong valve — steam screams and the manifold resets. The chart remembers the order.');
  }
}

function pickBook(i) {
  const c = state.console;
  sfx.page();
  if (c.picked === null) { c.picked = i; api.refresh(); return; }
  const order = state.flags.bookOrder;
  [order[c.picked], order[i]] = [order[i], order[c.picked]];
  c.picked = null;
  if (order.join(',') === '1602,1711,1834,1907' && !state.flags.shelfOpen) {
    state.flags.shelfOpen = true;
    state.console = null;
    sfx.creak();
    say('📚 The shelf rumbles aside on brass rails. Behind it: a key that hums near water.', 'good');
    pickup('tideKey');
  } else {
    say(`📚 Spines now read ${order.join(' · ')}.`);
  }
  api.refresh();
}

// ---------- hotspot behaviour, room by room ----------
function doorWithKey(keyId, keyName, flag, nextText) {
  if (hasItem(keyId)) {
    state.flags[flag] = true;
    sfx.unlock();
    say(nextText, 'good');
    api.advance();
  } else {
    sfx.deny();
    say(`🔒 Locked. The ${keyName} would fit this door — it must be somewhere in this room.`, 'bad');
  }
}

const HANDLERS = [
  { // 1 Catalog
    cards() {
      state.flags.cardsSeen = true; sfx.page();
      say('🗂️ Three catalog cards are stamped in red, filed top to bottom: 4 · 1 · 7. A drawer code, surely.', 'clue');
    },
    drawer() {
      if (state.flags.drawerOpen) { say('The drawer is open and empty, smelling of cedar.'); return; }
      say('A cedar drawer with a three-digit keypad. The red-stamped cards must know.');
      openKeypad('🗄️ CATALOG DRAWER — 3-digit keypad', '417', () => {
        state.flags.drawerOpen = true;
        say('🗄️ Click. Inside, on green felt: a brass key.', 'good');
        pickup('brassKey');
        api.refresh();
      });
    },
    portrait() {
      say('The first archivist, painted in 1602. Her eyes follow the water, not you.');
      manuscript('portrait', 'Portrait of the First Archivist');
    },
    lamp() {
      if (!hasItem('oilCan')) pickup('oilCan', 'Half full. Something rusty will thank you.');
      else say('The lamp gutters, but holds. The storm is louder than the flame.');
    },
    shelf() {
      say('The lowest shelf is already underwater. One book floats free, dry inside its oilskin.');
      manuscript('shelf', 'Tide Tables of the Old Harbour');
    },
    door() { doorWithKey('brassKey', 'Brass Key', 'door1Open', '🗝️ The Brass Key turns. Water rushes in around your ankles as the Map Room opens.'); },
  },
  { // 2 Map
    greatmap() {
      state.flags.mapSeen = true; sfx.page();
      say('🗺️ One harbour is circled three times: 07° N — 19° E, sounding 42 fathoms. Three numbers, in that order.', 'clue');
    },
    compass() {
      say('The compass rose points north, then — impossibly — at the safe. A page is folded beneath it.');
      manuscript('compass', 'Bearings for a Drowned Street');
    },
    globe() {
      sfx.click();
      say('You spin the globe. Every coastline it shows has already changed tonight.');
    },
    safe() {
      if (state.flags.safeOpen) { say('The safe stands open: charts, a red lens’s empty case, dust.'); return; }
      say('A dial safe: latitude, longitude, depth — if the great map is to be believed.');
      openDials('🧭 DIAL SAFE — lat · long · depth',
        [{ label: 'LATITUDE', value: 0, min: 0, max: 99 },
         { label: 'LONGITUDE', value: 0, min: 0, max: 99 },
         { label: 'DEPTH', value: 0, min: 0, max: 99 }],
        [7, 19, 42],
        () => {
          state.flags.safeOpen = true;
          say('🧭 The safe sighs open on oiled hinges.', 'good');
          pickup('redLens');
          pickup('chartKey');
          api.refresh();
        });
    },
    telescope() {
      if (!hasItem('candle')) { say('Through the telescope: rooftops, a boat in a street — and a storm candle on the sill.'); pickup('candle'); }
      else say('The street outside has become a canal. A neighbour waves from a roof.');
    },
    door() { doorWithKey('chartKey', 'Chart Key', 'door2Open', '🔑 The Chart Key’s coastline teeth bite. Red light spills from the Darkroom.'); },
  },
  { // 3 Darkroom
    negative() {
      if (state.flags.negativeSeen) { say('Through the red lens it still reads 2 · 8 · 5, scratched by a careful hand.', 'clue'); return; }
      if (needSelected('redLens', 'Red Lens', 'the negative')) {
        state.flags.negativeSeen = true;
        state.selected = null;
        sfx.page();
        say('🔴 Through the Red Lens the red scratches vanish and black numbers stand out: 2 · 8 · 5.', 'clue');
      } else if (!hasItem('redLens')) {
        say('A hanging negative. Red scratches hide whatever is written on it — red glass would hide the red.');
      }
    },
    tray() {
      say('In the developing tray a photograph is surfacing: this archive, a hundred years ago, also flooded.');
      manuscript('tray', 'The Flood of 1907, in Silver');
    },
    cabinet() {
      if (state.flags.cabinetOpen) { say('Film cans, neatly labelled. The gear’s outline is still in the dust.'); return; }
      say('A film cabinet with a three-digit keypad, waiting for the negative’s numbers.');
      openKeypad('🎞️ FILM CABINET — 3-digit keypad', '285', () => {
        state.flags.cabinetOpen = true;
        say('🎞️ Inside: a clock gear with one gold tooth, and a key.', 'good');
        pickup('gear');
        pickup('darkKey');
        api.refresh();
      });
    },
    enlarger() {
      sfx.click();
      say('The enlarger projects a giant, blurry Sinta onto the wall. She looks determined.');
    },
    prints() {
      sfx.page();
      say('Wet prints of the harbour at every tide. Someone documented the water like a suspect.');
    },
    door() { doorWithKey('darkKey', 'Darkroom Key', 'door3Open', '🗝️ The Darkroom Key turns. Above you, a stopped clock begins to tick in your imagination.'); },
  },
  { // 4 Clock tower
    clockface() {
      if (state.flags.clockSet) { say('The clock reads 11:47 and the bell’s echo still lives in the beams.'); return; }
      if (!state.flags.gearIn) { say('The hands are stopped and one gear is missing from the train. Time needs its tooth back.'); return; }
      say('With the gear seated, the hands can be set. The keeper’s log knows the hour.');
      openDials('🕰️ TOWER CLOCK — set the hands',
        [{ label: 'HOUR', value: 3, min: 1, max: 12 },
         { label: 'MINUTE', value: 20, min: 0, max: 59 }],
        [11, 47],
        () => {
          state.flags.clockSet = true;
          state.flags.door4Open = true;
          sfx.bell();
          say('🔔 11:47. The storm bell rings itself, and something iron drops from the belfry.', 'good');
          pickup('valveWheel');
          api.refresh();
        });
    },
    gearbox() {
      if (state.flags.gearIn) { say('The gold-toothed gear meshes perfectly. The whole tower holds its breath.'); return; }
      if (needSelected('gear', 'Clock Gear', 'the gearbox')) {
        state.flags.gearIn = true;
        state.selected = null;
        sfx.unlock();
        say('⚙️ The Clock Gear seats with a deep, satisfied clunk. Now set the hands.', 'good');
      } else if (!hasItem('gear')) {
        say('An empty axle in the gearbox, gear-shaped. The darkroom hoards such things.');
      }
    },
    pendulum() {
      sfx.creak();
      say('You push the pendulum. It swings twice, thinks better of it, and stops. It wants the gear first.');
    },
    bell() {
      say('The storm bell, green with age. Its rope is cut — it rings only for the clock, at 11:47.');
      state.flags.logSeen = true;
    },
    logbook() {
      state.flags.logSeen = true; sfx.page();
      say('🖋 Keeper’s log, last line: “Ring at 11:47, when the tide turns. — the keeper.”', 'clue');
      manuscript('logbook', 'The Keeper’s Last Entry');
    },
    door() {
      if (state.flags.clockSet) { say('🔔 The bell’s tolling has unbarred the Tower Door.', 'good'); api.advance(); }
      else { sfx.deny(); say('🔒 Barred by the bell mechanism. Ring the bell — set the clock — and it will lift.', 'bad'); }
    },
  },
  { // 5 Boiler
    boiler() {
      say('The boiler mutters and ticks. Its pressure needle trembles near the red, waiting for the song.');
    },
    chart() {
      state.flags.chartSeen = true; sfx.page();
      say('📈 The pressure chart is a song of four colours, numbered: 1 blue · 2 red · 3 gold · 4 green.', 'clue');
    },
    valves() {
      if (state.flags.valvesDone) { say('The four valves rest, pressure equal. Steam curls like a cat.'); return; }
      if (!state.flags.wheelIn) {
        if (needSelected('valveWheel', 'Valve Wheel', 'the valve manifold')) {
          state.flags.wheelIn = true;
          state.selected = null;
          sfx.unlock();
          say('☸️ The Valve Wheel bolts onto the manifold. Now sing the needle song.', 'good');
          openValves();
        } else if (!hasItem('valveWheel')) {
          say('Four painted valves, but the manifold wheel is missing. Something iron fell in the tower…');
        }
        return;
      }
      openValves();
    },
    pipes() {
      sfx.valve();
      say('You tap the pipes. They answer in a hollow scale: do, re, mi — the building is an instrument.');
    },
    coal() {
      say('Under the coal, wrapped in sacking, a book the fire never got.');
      manuscript('coal', 'Songs the Stokers Sang');
    },
    door() {
      if (state.flags.valvesDone) { state.flags.door5Open = true; say('💨 The Sluice Door swings on equalised pressure, into green lamplight.', 'good'); api.advance(); }
      else { sfx.deny(); say('🔒 Sealed by pressure. Equalise the four valves and it will sigh open.', 'bad'); }
    },
  },
  { // 6 Manuscript vault
    shelfA() {
      if (state.flags.shelfOpen) { say('The shelf stands aside. The niche behind it smells of river mud and secrets.'); return; }
      say('Four great spines on a sliding shelf, out of order. The lectern knows the order.');
      openBooks();
    },
    lectern() {
      state.flags.lecternSeen = true; sfx.page();
      say('🖋 The lectern index lists the shelf: 1602 · 1711 · 1834 · 1907 — “oldest first, always.”', 'clue');
    },
    globe2() {
      sfx.click();
      say('An armillary sphere. You align it with tonight’s moon and feel briefly like a navigator.');
    },
    candles() {
      if (needSelected('candle', 'Storm Candle', 'the candle stand')) {
        state.selected = null;
        say('🕯️ Your candle joins the stand. In the doubled light, a page glows behind the wax.');
        manuscript('candles', 'Marginalia in a Steady Hand');
      } else if (!hasItem('candle')) {
        say('Three candles, unlit, and a shadow behind them that looks page-shaped. You need a flame of your own.');
      }
    },
    mural() {
      say('The tide mural: the archive as an island, the city as a sea. Painted in 1602, the shelf’s first year.');
      manuscript('mural', 'The Tide Mural, Described');
    },
    door() {
      if (!state.flags.shelfOpen) { sfx.deny(); say('🔒 The sliding shelf blocks the Vault Door. Order its spines and it will move.', 'bad'); return; }
      doorWithKey('sluiceKey', 'Sluice Key', 'door6Open', '🔑 The Sluice Key turns. Cold river air: the Last Sluice.');
    },
  },
  { // 7 Last sluice
    plaque() {
      sfx.page();
      say('🪧 “Three memories open me: the cards, the film, the bell. Then the tide key, then the wheel.”', 'clue');
      manuscript('plaque', 'The Plaque’s Rubbing');
    },
    lockA() { finalLock('lockA', '🗂️ LOCK I — the cards remember', '417', 'The catalog drawer’s code.'); },
    lockB() { finalLock('lockB', '🎞️ LOCK II — the film remembers', '285', 'The negative’s numbers.'); },
    lockC() { finalLock('lockC', '🔔 LOCK III — the bell remembers', '1147', 'The hour the bell rang.'); },
    gate() {
      if (tryEscape()) return;
      say('The sluice gate: three locks, one keyhole, and the whole river leaning on the other side.');
    },
    wheel() {
      if (!state.flags.keyIn) {
        if (needSelected('tideKey', 'Tide Key', 'the Great Wheel')) {
          state.flags.keyIn = true;
          state.selected = null;
          sfx.unlock();
          say('🌊 The Tide Key slides into the wheel’s hub and hums. The locks must agree before it turns.', 'good');
        } else if (!hasItem('tideKey')) {
          say('The Great Wheel has a keyhole in its hub, tide-shaped. The vault keeps that key.');
        }
        return;
      }
      if (!tryEscape()) say('The wheel strains but the three locks still hold the gate. Cards, film, bell.');
    },
  },
];

function finalLock(flag, title, code, hintText) {
  if (state.flags[flag]) { say('This lock stands open, remembering for you.'); return; }
  say(`${title.split('—')[1].trim()} — ${hintText}`);
  openKeypad(title, code, () => {
    state.flags[flag] = true;
    const open = ['lockA', 'lockB', 'lockC'].filter(k => state.flags[k]).length;
    say(`🔓 Lock open. ${open} of 3 memories agree.`, 'good');
    if (open === 3) say('All three locks open. Fit the Tide Key and turn the Great Wheel!', 'clue');
    api.refresh();
  });
}

function tryEscape() {
  const f = state.flags;
  if (f.lockA && f.lockB && f.lockC && f.keyIn) {
    f.gateOpen = true;
    api.finish();
    return true;
  }
  return false;
}

export function handleHotspot(id) {
  if (state.finished) return;
  sfx.click();
  const handler = HANDLERS[state.room][id];
  if (handler) handler();
  api.refresh();
}
