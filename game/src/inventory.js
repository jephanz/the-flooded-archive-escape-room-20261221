// inventory.js — game state, the always-visible inventory, score and log.

import { ITEMS, ROOMS, TOTAL_MANUSCRIPTS } from './rooms.js';

export const state = {
  room: 0,
  flags: {},            // puzzle progress, e.g. flags.drawerOpen
  inventory: [],        // item ids, in pickup order
  selected: null,       // selected item id or null
  manuscripts: new Set(),
  hintsUsed: [0, 0, 0, 0, 0, 0, 0], // tier reached per room
  wrong: 0,
  startedAt: Date.now(),
  finished: false,
  console: null,        // active lock console descriptor, see puzzles.js
};

export function resetState() {
  state.room = 0;
  state.flags = {};
  state.inventory = [];
  state.selected = null;
  state.manuscripts = new Set();
  state.hintsUsed = [0, 0, 0, 0, 0, 0, 0];
  state.wrong = 0;
  state.startedAt = Date.now();
  state.finished = false;
  state.console = null;
}

export function hasItem(id) { return state.inventory.includes(id); }

export function giveItem(id) {
  if (!hasItem(id)) state.inventory.push(id);
  return ITEMS[id];
}

export function findManuscript(id, title) {
  if (state.manuscripts.has(id)) return false;
  state.manuscripts.add(id);
  return title;
}

export function elapsedSeconds() {
  return Math.floor((Date.now() - state.startedAt) / 1000);
}

export function formatTime(totalSeconds) {
  const m = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const s = String(totalSeconds % 60).padStart(2, '0');
  return `${m}:${s}`;
}

// Score: 1000 base, manuscripts reward curiosity, hints and fumbling cost.
export function computeScore() {
  const hintCost = state.hintsUsed.reduce((sum, tier) => sum + tier * 35, 0);
  const timeCost = Math.min(200, Math.floor(elapsedSeconds() / 6));
  const raw = 1000 + state.manuscripts.size * 60 - hintCost - state.wrong * 15 - timeCost;
  return Math.max(50, raw);
}

export function endingFor(manuscriptCount) {
  if (manuscriptCount >= 8) return {
    title: '🏆 ENDING III — MASTER OF THE TIDE',
    text: 'Sinta steps into the dawn carrying nearly the whole lost collection, ' +
      'dry pages against her heart. The archive will rebuild around her — ' +
      'and the tide, for once, has to ask her permission.',
  };
  if (manuscriptCount >= 4) return {
    title: '📚 ENDING II — THE ARCHIVE ENDURES',
    text: 'The sluice groans open. Sinta wades out with the core of the collection ' +
      'saved above the waterline. What the tide took, memory will rewrite.',
  };
  return {
    title: '🌅 ENDING I — OUT BEFORE THE TIDE',
    text: 'The gate bursts open and Sinta spills into the flooded street, alive and ' +
      'breathing. Behind her, the archive keeps its secrets under the water… for now.',
  };
}

export function renderInventory(onSelect) {
  const box = document.getElementById('inventory');
  box.innerHTML = '';
  for (let i = 0; i < 10; i++) {
    const id = state.inventory[i];
    const slot = document.createElement('button');
    slot.className = 'slot' + (id ? ' filled' : '') + (id && id === state.selected ? ' selected' : '');
    if (id) {
      slot.innerHTML = `<span>${ITEMS[id].icon}</span><small>${ITEMS[id].name}</small>`;
      slot.title = `${ITEMS[id].name} — ${ITEMS[id].blurb} (key ${i + 1})`;
      slot.addEventListener('click', () => onSelect(id === state.selected ? null : id));
    } else {
      slot.innerHTML = '<span style="opacity:.25">·</span><small>empty</small>';
      slot.disabled = true;
    }
    box.appendChild(slot);
  }
  const line = document.getElementById('selectedLine');
  line.textContent = state.selected
    ? `Selected: ${ITEMS[state.selected].icon} ${ITEMS[state.selected].name} — now click where to use it.`
    : 'Nothing selected — click a glowing ring in the room.';
}

export function log(message, kind = '') {
  const box = document.getElementById('log');
  const p = document.createElement('p');
  if (kind) p.className = kind;
  p.textContent = message;
  box.prepend(p);
  while (box.children.length > 40) box.lastChild.remove();
}

export function manuscriptLine() {
  return `${state.manuscripts.size}/${TOTAL_MANUSCRIPTS}`;
}

export function roomProgressDots() {
  return ROOMS.map((_, i) => (i < state.room ? '●' : i === state.room ? '◉' : '○')).join(' ');
}
