// main.js — boots The Flooded Archive straight into Room 1 (no menu),
// wires HUD, hints, keyboard, the rising tide, endings and screenshot states.

import { ROOMS, WATER_LEVELS } from './rooms.js';
import {
  state, resetState, giveItem, renderInventory, log,
  computeScore, elapsedSeconds, formatTime, endingFor,
  manuscriptLine, roomProgressDots,
} from './inventory.js';
import { renderScene } from './render.js';
import {
  bindPuzzleApi, handleHotspot, renderConsole, pressConsoleKey,
  openKeypad, openValves, closeConsole,
} from './puzzles.js';
import { sfx, toggleMute, isMuted } from './audio.js';

function refresh() {
  const room = ROOMS[state.room];
  document.getElementById('roomName').textContent = room.name;
  document.getElementById('roomDots').textContent = roomProgressDots();
  document.getElementById('objectiveText').textContent = room.objective;
  document.getElementById('waterVal').textContent = WATER_LEVELS[state.room];
  document.getElementById('msVal').textContent = manuscriptLine();
  document.getElementById('scoreVal').textContent = computeScore();
  renderScene(handleHotspot);
  renderInventory(id => { state.selected = id; sfx.click(); refresh(); });
  renderConsole();
}

function advanceRoom() {
  if (state.room >= ROOMS.length - 1) return;
  state.room++;
  state.console = null;
  state.selected = null;
  sfx.splash();
  log(`🌊 The tide follows you in — water at your ${WATER_LEVELS[state.room]}. ${ROOMS[state.room].name}.`, 'sys');
  refresh();
}

function finishEscape() {
  state.finished = true;
  sfx.splash();
  sfx.fanfare();
  const ending = endingFor(state.manuscripts.size);
  const hints = state.hintsUsed.reduce((a, b) => a + b, 0);
  const card = document.getElementById('ending');
  card.innerHTML = `<div class="endingCard"><h1>${ending.title}</h1>` +
    `<p>${ending.text}</p>` +
    `<p class="scoreLine">⭐ Score ${computeScore()} · ⏱ ${formatTime(elapsedSeconds())} · ` +
    `📜 Manuscripts ${manuscriptLine()} · 💡 Hints ${hints}</p>` +
    `<p>7 rooms · 42 locks · 1 rising tide — and Sinta beat it.</p>` +
    `<button class="bigBtn" id="againBtn">↻ Escape again</button></div>`;
  card.hidden = false;
  document.getElementById('againBtn').addEventListener('click', () => location.reload());
  refresh();
}

function useHint() {
  if (state.finished) return;
  const room = ROOMS[state.room];
  const tier = Math.min(2, state.hintsUsed[state.room]);
  state.hintsUsed[state.room] = Math.min(3, state.hintsUsed[state.room] + 1);
  sfx.page();
  log(`💡 Hint ${tier + 1}/3 (−35): ${room.hints[tier]}`, 'clue');
  document.getElementById('clueStrip').textContent = `💡 ${room.hints[tier]}`;
  refresh();
}

function restart() {
  resetState();
  document.getElementById('ending').hidden = true;
  document.getElementById('log').innerHTML = '';
  document.getElementById('clueStrip').textContent = '';
  intro();
  refresh();
}

function intro() {
  log('🌧️ Storm tide, 11:12 pm. The archive door slammed and locked behind Sinta, the night archivist.', 'sys');
  log('Seven rooms, forty-two locks, one rising tide. Every code is clued in its room — click the brass rings.', 'clue');
}

// Deterministic states for the maker's screenshots (?shot=1..4): the real
// game, posed mid-escape so each frame shows locks, clues and inventory.
function applyShotPreset(n) {
  const f = state.flags;
  if (n === 1) {
    f.cardsSeen = true;
    giveItem('oilCan');
    log('🗂️ Three catalog cards are stamped in red: 4 · 1 · 7.', 'clue');
    refresh();
    openKeypad('🗄️ CATALOG DRAWER — 3-digit keypad', '417', () => {});
    state.console.entry = '41';
  } else if (n === 2) {
    state.room = 2;
    f.cardsSeen = f.mapSeen = f.negativeSeen = true;
    ['brassKey', 'chartKey', 'redLens', 'candle'].forEach(giveItem);
    state.manuscripts = new Set(['portrait', 'shelf', 'compass']);
    log('🔴 Through the Red Lens the negative reads 2 · 8 · 5.', 'clue');
    refresh();
    openKeypad('🎞️ FILM CABINET — 3-digit keypad', '285', () => {});
    state.console.entry = '28';
  } else if (n === 3) {
    state.room = 4;
    f.cardsSeen = f.mapSeen = f.negativeSeen = f.logSeen = f.chartSeen = true;
    f.wheelIn = true;
    ['brassKey', 'redLens', 'gear', 'valveWheel', 'candle'].forEach(giveItem);
    state.manuscripts = new Set(['portrait', 'shelf', 'compass', 'tray', 'logbook']);
    log('📈 The pressure chart sings: blue · red · gold · green.', 'clue');
    refresh();
    openValves();
    state.console.progress = ['blue', 'red'];
  } else if (n === 4) {
    state.room = 6;
    Object.assign(f, { cardsSeen: true, negativeSeen: true, logSeen: true, lockA: true, lockB: true, keyIn: true });
    ['brassKey', 'redLens', 'gear', 'sluiceKey', 'tideKey'].forEach(giveItem);
    state.manuscripts = new Set(['portrait', 'shelf', 'compass', 'tray', 'logbook', 'coal', 'mural']);
    log('🔓 Two of three memories agree. The bell remembers 11:47.', 'clue');
    refresh();
    openKeypad('🔔 LOCK III — the bell remembers', '1147', () => {});
    state.console.entry = '114';
  }
  refresh();
}

function bindControls() {
  document.getElementById('hintBtn').addEventListener('click', useHint);
  document.getElementById('restartBtn').addEventListener('click', restart);
  document.getElementById('muteBtn').addEventListener('click', e => {
    e.currentTarget.textContent = toggleMute() ? '🔇' : '🔊';
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeConsole(); return; }
    if (pressConsoleKey(e.key)) { e.preventDefault(); return; }
    const k = e.key.toLowerCase();
    if (k === 'h') useHint();
    else if (k === 'm') document.getElementById('muteBtn').click();
    else if (/^[1-9]$/.test(k)) {
      const id = state.inventory[Number(k) - 1];
      if (id) { state.selected = state.selected === id ? null : id; sfx.click(); refresh(); }
    }
  });
  setInterval(() => {
    document.getElementById('timeVal').textContent = formatTime(elapsedSeconds());
    if (!state.finished) document.getElementById('scoreVal').textContent = computeScore();
  }, 500);
}

bindPuzzleApi({ refresh, advance: advanceRoom, finish: finishEscape });
bindControls();
intro();
refresh();
const shot = new URLSearchParams(location.search).get('shot');
if (shot) applyShotPreset(Number(shot));
// Exposed for the maker's automated playthrough checks.
window.__floodedArchive = { state, handleHotspot, refresh, isMuted };
