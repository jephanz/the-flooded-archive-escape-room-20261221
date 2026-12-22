// render.js — paints each room as a dense, readable SVG scene: shelves of
// books, rain windows, locks, keypads, dials, clues in plain sight, and the
// flood water that climbs one step higher in every room Sinta escapes.

import { ROOMS } from './rooms.js';
import { state } from './inventory.js';

const BOOK_COLORS = ['#7a3b2e', '#2e5a6b', '#6b5a2e', '#3d6b4f', '#5a2e4f', '#8a6a3b', '#33475e', '#7a2e3b'];

function seeded(seed) { // tiny deterministic rng so scenes are stable
  let s = seed * 7919 + 13;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

function bookRow(x, y, w, h, seed) {
  const rnd = seeded(seed);
  let out = '', cx = x;
  while (cx < x + w - 12) {
    const bw = 11 + rnd() * 13, bh = h * (0.78 + rnd() * 0.22);
    const c = BOOK_COLORS[Math.floor(rnd() * BOOK_COLORS.length)];
    const lean = rnd() > 0.88 ? ` transform="rotate(-7 ${cx} ${y + h})"` : '';
    out += `<g${lean}><rect x="${cx}" y="${y + h - bh}" width="${bw}" height="${bh}" rx="2" fill="${c}" stroke="#10181c" stroke-width="1"/>` +
      `<rect x="${cx + 2}" y="${y + h - bh + 6}" width="${bw - 4}" height="3" fill="#d9c98a" opacity=".8"/>` +
      `<rect x="${cx + 2}" y="${y + h - 12}" width="${bw - 4}" height="3" fill="#d9c98a" opacity=".6"/></g>`;
    cx += bw + 2;
  }
  return out + `<rect x="${x - 6}" y="${y + h}" width="${w + 12}" height="9" fill="#4a3421" stroke="#241708"/>`;
}

function shelfUnit(x, y, w, rows, seed) {
  let out = `<rect x="${x - 10}" y="${y - 12}" width="${w + 20}" height="${rows * 92 + 26}" fill="#2b1d12" stroke="#170e05" stroke-width="3"/>`;
  for (let i = 0; i < rows; i++) out += bookRow(x, y + i * 92, w, 78, seed + i * 31);
  return out;
}

function rainWindow(x, y, w, h, seed) {
  const rnd = seeded(seed);
  let rain = '';
  for (let i = 0; i < 26; i++) {
    const rx = x + 8 + rnd() * (w - 16), ry = y + rnd() * h;
    rain += `<line class="rainLine" x1="${rx}" y1="${ry}" x2="${rx - 5}" y2="${ry + 17}" style="animation-delay:${(rnd() * 0.5).toFixed(2)}s"/>`;
  }
  return `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="46" fill="#12242e" stroke="#4a3421" stroke-width="7"/>` +
    `<circle cx="${x + w * 0.72}" cy="${y + h * 0.24}" r="17" fill="#e8e0c0" opacity=".85"/>` +
    `<path d="M${x} ${y + h * 0.78} Q ${x + w * 0.3} ${y + h * 0.62} ${x + w * 0.55} ${y + h * 0.8} T ${x + w} ${y + h * 0.72} V${y + h} H${x} Z" fill="#1d6f7a" opacity=".8"/>` +
    rain +
    `<line x1="${x + w / 2}" y1="${y}" x2="${x + w / 2}" y2="${y + h}" stroke="#4a3421" stroke-width="6"/>` +
    `<line x1="${x}" y1="${y + h / 2}" x2="${x + w}" y2="${y + h / 2}" stroke="#4a3421" stroke-width="6"/></g>`;
}

function door(x, y, label, accent, open) {
  const swing = open ? ` transform="translate(-26 0) skewY(-4)" opacity=".55"` : '';
  return `<g${swing}><rect x="${x - 58}" y="${y - 150}" width="116" height="300" rx="52" fill="#3d2a16" stroke="#170e05" stroke-width="5"/>` +
    `<rect x="${x - 44}" y="${y - 134}" width="88" height="268" rx="42" fill="#54391d" stroke="#2b1d12" stroke-width="3"/>` +
    [0, 1, 2].map(i => `<rect x="${x - 44}" y="${y - 80 + i * 88}" width="88" height="10" fill="#2b1d12"/>`).join('') +
    `<circle cx="${x}" cy="${y - 96}" r="19" fill="#12242e" stroke="${accent}" stroke-width="4"/>` +
    `<path d="M${x - 13} ${y - 96} Q ${x} ${y - 108} ${x + 13} ${y - 96} Q ${x} ${y - 86} ${x - 13} ${y - 96}" fill="#7fd4e3" opacity=".8"/>` +
    `<circle cx="${x - 30}" cy="${y + 6}" r="13" fill="none" stroke="${accent}" stroke-width="5"/>` +
    `<rect x="${x + 14}" y="${y - 22}" width="30" height="42" rx="6" fill="#8a6a1f" stroke="#3a2c18" stroke-width="3"/>` +
    `<circle cx="${x + 29}" cy="${y - 6}" r="6" fill="#170e05"/><rect x="${x + 26.5}" y="${y - 6}" width="5" height="13" fill="#170e05"/>` +
    `<text x="${x}" y="${y + 172}" text-anchor="middle" font-size="15" font-weight="bold" fill="#f2c96b" letter-spacing="2">${label}</text></g>`;
}

function keypadProp(x, y, accent) {
  let keys = '';
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++)
    keys += `<rect x="${x - 27 + c * 19}" y="${y - 8 + r * 19}" width="15" height="15" rx="3" fill="#26525e" stroke="${accent}"/>`;
  return `<g><rect x="${x - 36}" y="${y - 40}" width="72" height="112" rx="9" fill="#10262b" stroke="${accent}" stroke-width="3"/>` +
    `<rect x="${x - 27}" y="${y - 32}" width="54" height="17" rx="3" fill="#06141a"/><text x="${x}" y="${y - 19}" text-anchor="middle" font-size="13" fill="#8fe3c0" font-family="monospace">• • •</text>${keys}</g>`;
}

function dialProp(x, y, r, label, needleDeg) {
  let ticks = '';
  for (let i = 0; i < 12; i++) {
    const a = (i * 30 - 90) * Math.PI / 180;
    ticks += `<line x1="${x + Math.cos(a) * (r - 9)}" y1="${y + Math.sin(a) * (r - 9)}" x2="${x + Math.cos(a) * (r - 3)}" y2="${y + Math.sin(a) * (r - 3)}" stroke="#26343a" stroke-width="2.5"/>`;
  }
  const na = (needleDeg - 90) * Math.PI / 180;
  return `<g><circle cx="${x}" cy="${y}" r="${r}" fill="#f4ecd4" stroke="#8a6a1f" stroke-width="6"/>${ticks}` +
    `<line x1="${x}" y1="${y}" x2="${x + Math.cos(na) * (r - 14)}" y2="${y + Math.sin(na) * (r - 14)}" stroke="#b03a2e" stroke-width="4.5" stroke-linecap="round"/>` +
    `<circle cx="${x}" cy="${y}" r="6" fill="#26343a"/>` +
    `<text x="${x}" y="${y + r + 20}" text-anchor="middle" font-size="13.5" font-weight="bold" fill="#f2c96b" letter-spacing="1.5">${label}</text></g>`;
}

function lampGlow(x, y, r, color) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" fill-opacity=".13"/>` +
    `<circle cx="${x}" cy="${y}" r="${r * 0.45}" fill="${color}" fill-opacity=".16"/>`;
}

function desk(x, y, w) {
  return `<g><rect x="${x}" y="${y}" width="${w}" height="16" rx="4" fill="#4a3421" stroke="#241708" stroke-width="2"/>` +
    `<rect x="${x + 12}" y="${y + 16}" width="14" height="86" fill="#3a2817"/><rect x="${x + w - 26}" y="${y + 16}" width="14" height="86" fill="#3a2817"/>` +
    `<rect x="${x + w * 0.32}" y="${y - 12}" width="${w * 0.34}" height="13" rx="2" fill="#e8e0c0" transform="rotate(-3 ${x + w / 2} ${y})"/>` +
    `<rect x="${x + 18}" y="${y - 26}" width="44" height="27" rx="3" fill="#7a3b2e"/><rect x="${x + 24}" y="${y - 47}" width="36" height="22" rx="3" fill="#2e5a6b"/></g>`;
}

function waterBand(roomIndex) {
  const depth = 26 + roomIndex * 30; // the tide climbs every room
  const y = 576 - depth;
  let foam = '';
  for (let x = 0; x < 1024; x += 64)
    foam += `<path d="M${x} ${y + 6} q 16 -9 32 0 t 32 0" fill="none" stroke="#bfe3ea" stroke-width="2.6" opacity=".65"/>`;
  const rnd = seeded(99 + roomIndex);
  let debris = '';
  for (let i = 0; i < 7; i++) {
    const dx = 40 + rnd() * 940, dy = y + 14 + rnd() * Math.max(8, depth - 26);
    debris += `<g class="bob" style="animation-delay:${(rnd() * 2).toFixed(1)}s"><rect x="${dx}" y="${dy}" width="34" height="9" rx="3" fill="${BOOK_COLORS[i % 8]}" opacity=".85" transform="rotate(${-8 + rnd() * 16} ${dx} ${dy})"/></g>`;
  }
  return `<g class="waterLayer"><rect x="0" y="${y}" width="1024" height="${depth}" fill="#155e6b" opacity=".82"/>` +
    `<rect x="0" y="${y}" width="1024" height="5" fill="#7fd4e3" opacity=".8"/>${foam}${debris}</g>`;
}

function hotspotRing(h, done) {
  return `<g class="hotspot ${done ? 'done' : ''}" data-hotspot="${h.id}" role="button" aria-label="${h.label}">` +
    `<circle class="ring" cx="${h.x}" cy="${h.y}" r="${h.r}"/>` +
    `<circle class="dot" cx="${h.x}" cy="${h.y - h.r}" r="5.5"/>` +
    `<text x="${h.x}" y="${h.y + h.r + 19}" text-anchor="middle">${h.label}</text></g>`;
}

// ---- per-room set dressing (props sit under their hotspot rings) ----
function sceneCatalog(f) {
  let cards = '';
  const nums = ['4', '1', '7'];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const red = c === 1;
    cards += `<g transform="rotate(${-3 + c * 2} ${92 + c * 40} ${140 + r * 58})"><rect x="${74 + c * 40}" y="${118 + r * 58}" width="36" height="48" rx="3" fill="#e8e0c0" stroke="#8a7a4f"/>` +
      `<line x1="${80 + c * 40}" y1="${132 + r * 58}" x2="${104 + c * 40}" y2="${132 + r * 58}" stroke="#5a4a2a" stroke-width="2"/>` +
      `<line x1="${80 + c * 40}" y1="${142 + r * 58}" x2="${100 + c * 40}" y2="${142 + r * 58}" stroke="#8a7a4f" stroke-width="2"/>` +
      (red ? `<circle cx="${92 + c * 40}" cy="${156 + r * 58}" r="10" fill="none" stroke="#b03a2e" stroke-width="2.6"/><text x="${92 + c * 40}" y="${162 + r * 58}" text-anchor="middle" font-size="15" font-weight="bold" fill="#b03a2e">${nums[r]}</text>` : '') + `</g>`;
  }
  return shelfUnit(716, 96, 140, 3, 7) + rainWindow(596, 56, 104, 176, 3) +
    `<rect x="52" y="96" width="196" height="206" rx="8" fill="#3a2817" stroke="#170e05" stroke-width="4"/>${cards}` +
    desk(250, 452, 300) +
    `<g><rect x="262" y="338" width="136" height="104" rx="8" fill="#4a3421" stroke="#170e05" stroke-width="4"/>` +
    `<rect x="276" y="354" width="108" height="34" rx="5" fill="#5d422a" stroke="#241708"/><rect x="276" y="396" width="108" height="34" rx="5" fill="#5d422a" stroke="#241708"/>` +
    `<rect x="312" y="364" width="36" height="9" rx="4" fill="#d9a441"/><rect x="312" y="406" width="36" height="9" rx="4" fill="#d9a441"/>` +
    (f.drawerOpen ? `<rect x="276" y="354" width="108" height="34" rx="5" fill="#f2c96b" opacity=".35"/><text x="330" y="330" text-anchor="middle" font-size="17">🗝️</text>` : '') + `</g>` +
    keypadProp(432, 392, '#d9a441') +
    `<g><ellipse cx="520" cy="150" rx="52" ry="66" fill="#2e4a52" stroke="#d9a441" stroke-width="6"/>` +
    `<circle cx="520" cy="128" r="24" fill="#d9b48a"/><path d="M486 196 Q520 152 554 196 L554 214 L486 214 Z" fill="#5a2e4f"/>` +
    `<circle cx="511" cy="124" r="3.4" fill="#26343a"/><circle cx="529" cy="124" r="3.4" fill="#26343a"/>` +
    `<path d="M510 140 Q520 147 530 140" fill="none" stroke="#8a5a3b" stroke-width="3"/></g>` +
    lampGlow(655, 318, 120, '#f2c96b') +
    `<g><path d="M638 352 L648 306 L662 306 L672 352 Z" fill="#8a6a1f" stroke="#3a2c18" stroke-width="3"/>` +
    `<ellipse class="flicker" cx="655" cy="300" rx="9" ry="17" fill="#ffca6b"/><rect x="630" y="352" width="50" height="10" rx="4" fill="#3a2c18"/></g>` +
    door(925, 300, 'TO THE MAPS →', '#d9a441', f.door1Open);
}

function sceneMap(f) {
  let grid = '';
  for (let i = 1; i < 6; i++) grid += `<line x1="${120 + i * 62}" y1="96" x2="${120 + i * 62}" y2="306" stroke="#8a7a4f" stroke-width="1.4" opacity=".7"/>`;
  for (let i = 1; i < 4; i++) grid += `<line x1="120" y1="${96 + i * 52}" x2="492" y2="${96 + i * 52}" stroke="#8a7a4f" stroke-width="1.4" opacity=".7"/>`;
  return `<g><rect x="104" y="80" width="404" height="242" rx="8" fill="#e0d3a8" stroke="#8a6a1f" stroke-width="6"/>${grid}` +
    `<path d="M120 260 Q210 190 280 224 T492 150 L492 322 L120 322 Z" fill="#7fb3c8" opacity=".85"/>` +
    `<path d="M120 96 Q240 150 330 128 T492 170 L492 96 Z" fill="#b8c48a" opacity=".9"/>` +
    `<circle cx="352" cy="222" r="30" fill="none" stroke="#b03a2e" stroke-width="3.4"/><circle cx="352" cy="222" r="21" fill="none" stroke="#b03a2e" stroke-width="2.4"/><circle cx="352" cy="222" r="12" fill="none" stroke="#b03a2e" stroke-width="2"/>` +
    `<text x="352" y="228" text-anchor="middle" font-size="19">⚓</text>` +
    `<text x="140" y="122" font-size="17" font-weight="bold" fill="#4a3a1a">07° N — 19° E</text>` +
    `<text x="330" y="292" font-size="16" font-weight="bold" fill="#274a63">sounding: 42 fathoms</text>` +
    `<text x="140" y="306" font-size="14" font-style="italic" fill="#5a4a2a">the harbour that drowned twice</text></g>` +
    rainWindow(760, 56, 120, 180, 8) +
    `<g><circle cx="585" cy="300" r="54" fill="#f4ecd4" stroke="#8a6a1f" stroke-width="6"/>` +
    [0, 45, 90, 135, 180, 225, 270, 315].map(a => {
      const r = a * Math.PI / 180, long = a % 90 === 0;
      return `<path d="M585 300 L${585 + Math.cos(r) * (long ? 48 : 32)} ${300 + Math.sin(r) * (long ? 48 : 32)} L${585 + Math.cos(r + 0.32) * 13} ${300 + Math.sin(r + 0.32) * 13} Z" fill="${long ? '#b03a2e' : '#8a6a1f'}"/>`;
    }).join('') +
    `<text x="585" y="238" text-anchor="middle" font-size="18" font-weight="bold" fill="#b03a2e">N</text><circle cx="585" cy="300" r="7" fill="#26343a"/></g>` +
    `<g><circle cx="725" cy="205" r="50" fill="#7fb3c8" stroke="#8a6a1f" stroke-width="5"/>` +
    `<path d="M690 178 Q720 160 748 182 Q730 206 700 200 Q684 192 690 178Z" fill="#7a9a5a"/><path d="M706 232 Q736 220 752 240 Q726 258 708 248Z" fill="#7a9a5a"/>` +
    `<ellipse cx="725" cy="205" rx="50" ry="16" fill="none" stroke="#5a7a8a" stroke-width="2"/><path d="M700 262 L750 262 L738 288 L712 288 Z" fill="#4a3421"/></g>` +
    `<g><rect x="396" y="376" width="148" height="128" rx="12" fill="#26343a" stroke="#d9a441" stroke-width="5"/>` +
    `<circle cx="470" cy="430" r="36" fill="#f4ecd4" stroke="#8a6a1f" stroke-width="6"/>` +
    [0, 60, 120, 180, 240, 300].map(a => { const r = a * Math.PI / 180; return `<circle cx="${470 + Math.cos(r) * 27}" cy="${430 + Math.sin(r) * 27}" r="3.4" fill="#26343a"/>`; }).join('') +
    `<line x1="470" y1="430" x2="492" y2="406" stroke="#b03a2e" stroke-width="5" stroke-linecap="round"/>` +
    `<rect x="420" y="486" width="100" height="12" rx="6" fill="#d9a441"/>` +
    (f.safeOpen ? `<text x="470" y="366" text-anchor="middle" font-size="20">🔴 🔑</text>` : '') + `</g>` +
    `<g transform="rotate(-24 845 330)"><rect x="788" y="316" width="116" height="27" rx="13" fill="#8a6a1f" stroke="#3a2c18" stroke-width="3"/>` +
    `<rect x="880" y="310" width="30" height="39" rx="8" fill="#d9a441" stroke="#3a2c18" stroke-width="3"/></g>` +
    `<path d="M845 348 L812 440 M845 348 L880 440 M845 348 L845 442" stroke="#4a3421" stroke-width="8" stroke-linecap="round"/>` +
    shelfUnit(96, 372, 170, 2, 21) +
    door(945, 300, 'TO THE DARK →', '#d9a441', f.door2Open);
}

function scenePhoto(f) {
  const reveal = f.negativeSeen;
  let prints = '';
  for (let i = 0; i < 4; i++)
    prints += `<g transform="rotate(${-5 + i * 3} ${66 + i * 44} 420)"><rect x="${44 + i * 44}" y="388" width="42" height="56" fill="#e8e0c0" stroke="#8a7a4f"/><rect x="${50 + i * 44}" y="394" width="30" height="34" fill="#5a4a52"/><circle cx="${65 + i * 44}" cy="406" r="7" fill="#c8b8a8"/></g>`;
  return lampGlow(512, 120, 300, '#e0654f') +
    `<line x1="90" y1="108" x2="470" y2="92" stroke="#8a7a4f" stroke-width="3"/>` +
    [0, 1, 2].map(i => `<g><rect x="${130 + i * 118}" y="${104 - i * 4}" width="88" height="118" fill="#1c1216" stroke="#e0654f" stroke-width="2.6"/>` +
    `<rect x="${140 + i * 118}" y="${114 - i * 4}" width="68" height="78" fill="#3a2430"/>` +
    `<circle cx="${174 + i * 118}" cy="${142 - i * 4}" r="15" fill="#c8a8b0" opacity=".8"/><path d="M${146 + i * 118} ${192 - i * 4} Q${174 + i * 118} ${158 - i * 4} ${202 + i * 118} ${192 - i * 4} Z" fill="#8a6a72" opacity=".85"/>` +
    (i === 1 && reveal ? `<text x="${174 + i * 118}" y="${216 - i * 4}" text-anchor="middle" font-size="24" font-weight="bold" fill="#ffd9a8">2 · 8 · 5</text>`
      : `<text x="${174 + i * 118}" y="${216 - i * 4}" text-anchor="middle" font-size="14" fill="#e0654f">▓▓▓▓▓</text>`) + `</g>`).join('') +
    desk(330, 452, 280) +
    `<g><rect x="384" y="386" width="142" height="42" rx="8" fill="#26343a" stroke="#e0654f" stroke-width="3"/>` +
    `<ellipse cx="455" cy="398" rx="58" ry="11" fill="#7a2e3b"/><rect x="414" y="372" width="82" height="26" fill="#e8e0c0" transform="rotate(-4 455 385)"/>` +
    `<circle cx="455" cy="383" r="9" fill="#8a6a72"/></g>` +
    `<g><rect x="566" y="196" width="148" height="216" rx="9" fill="#3a2c33" stroke="#170e14" stroke-width="4"/>` +
    [0, 1, 2, 3].map(i => `<rect x="582" y="${214 + i * 48}" width="116" height="38" rx="5" fill="#4d3944" stroke="#241820"/><rect x="618" y="${228 + i * 48}" width="44" height="9" rx="4" fill="#d9a441"/>`).join('') +
    (f.cabinetOpen ? `<text x="640" y="186" text-anchor="middle" font-size="20">⚙️ 🗝️</text>` : '') + `</g>` +
    keypadProp(742, 330, '#e0654f') +
    `<g><rect x="756" y="300" width="70" height="14" fill="#26343a"/><rect x="782" y="150" width="17" height="154" fill="#26343a"/>` +
    `<path d="M748 196 L834 196 L814 148 L768 148 Z" fill="#3a2c33" stroke="#e0654f" stroke-width="3"/>` +
    `<circle class="flicker" cx="791" cy="206" r="13" fill="#ffd9a8"/><path d="M778 214 L748 300 L834 300 L804 214Z" fill="#ffd9a8" opacity=".16"/></g>` +
    prints +
    door(940, 300, 'TO THE TOWER →', '#e0654f', f.door3Open);
}

function sceneClock(f) {
  const hourA = ((11 + 47 / 60) / 12) * 360 - 90, minA = (47 / 60) * 360 - 90;
  const hx = 330 + Math.cos(hourA * Math.PI / 180) * 52, hy = 200 + Math.sin(hourA * Math.PI / 180) * 52;
  const mx = 330 + Math.cos(minA * Math.PI / 180) * 78, my = 200 + Math.sin(minA * Math.PI / 180) * 78;
  let numerals = '';
  ['XII', 'III', 'VI', 'IX'].forEach((n, i) => {
    const a = i * 90 * Math.PI / 180;
    numerals += `<text x="${330 + Math.sin(a) * 88}" y="${206 - Math.cos(a) * 88}" text-anchor="middle" font-size="19" font-weight="bold" fill="#26343a">${n}</text>`;
  });
  const gear = (x, y, r, color) => `<g>${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<rect x="${x - 7}" y="${y - r - 9}" width="14" height="18" rx="3" fill="${color}" transform="rotate(${a} ${x} ${y})"/>`).join('')}` +
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="#3a2c18" stroke-width="3"/><circle cx="${x}" cy="${y}" r="${r * 0.42}" fill="#241c33"/><circle cx="${x}" cy="${y}" r="7" fill="#d9a441"/></g>`;
  return rainWindow(96, 64, 128, 196, 12) +
    `<g><circle cx="330" cy="200" r="112" fill="#f4ecd4" stroke="#8a6a1f" stroke-width="10"/>` +
    `<circle cx="330" cy="200" r="96" fill="none" stroke="#cbbd93" stroke-width="3"/>${numerals}` +
    `<line x1="330" y1="200" x2="${hx}" y2="${hy}" stroke="#26343a" stroke-width="9" stroke-linecap="round"/>` +
    `<line x1="330" y1="200" x2="${mx}" y2="${my}" stroke="#26343a" stroke-width="6" stroke-linecap="round"/>` +
    `<circle cx="330" cy="200" r="10" fill="#b03a2e"/>` +
    `<text x="330" y="262" text-anchor="middle" font-size="15" font-style="italic" fill="#5a4a2a">stopped at the turning tide</text></g>` +
    `<line x1="330" y1="312" x2="330" y2="428" stroke="#8a6a1f" stroke-width="6"/>` +
    `<circle cx="330" cy="452" r="30" fill="#d9a441" stroke="#8a6a1f" stroke-width="5"/>` +
    `<g><rect x="486" y="292" width="148" height="138" rx="12" fill="#241c33" stroke="#d9a441" stroke-width="4"/>` +
    gear(532, 352, 30, '#8a6a1f') + gear(592, 392, 22, '#6b5a8a') +
    (f.gearIn ? gear(588, 330, 24, '#d9a441') : `<circle cx="588" cy="330" r="24" fill="none" stroke="#e0654f" stroke-width="3.4" stroke-dasharray="6 5"/><text x="588" y="336" text-anchor="middle" font-size="19" fill="#e0654f">?</text>`) + `</g>` +
    `<g><path d="M700 96 Q730 66 760 96 L772 168 Q730 186 688 168 Z" fill="#c9973f" stroke="#8a6a1f" stroke-width="4"/>` +
    `<rect x="688" y="164" width="84" height="14" rx="6" fill="#8a6a1f"/><circle cx="730" cy="196" r="13" fill="#6b4f14"/>` +
    `<rect x="676" y="52" width="108" height="16" rx="6" fill="#4a3421"/></g>` +
    desk(736, 452, 176) +
    `<g transform="rotate(-4 820 424)"><rect x="768" y="392" width="104" height="66" rx="5" fill="#e8e0c0" stroke="#8a7a4f"/>` +
    `<text x="820" y="416" text-anchor="middle" font-size="14.5" font-weight="bold" fill="#4a3a1a">ring at 11:47</text>` +
    `<text x="820" y="438" text-anchor="middle" font-size="12.5" font-style="italic" fill="#5a4a2a">— the keeper</text></g>` +
    dialProp(140, 420, 44, 'SET THE HANDS', 345) +
    door(945, 300, 'TO THE BOILER →', '#d9a441', f.door4Open);
}

function sceneBoiler(f) {
  const valveColors = ['#2e7ab8', '#c0392b', '#d9a441', '#3d9a5f'];
  const valveNames = ['BLUE', 'RED', 'GOLD', 'GREEN'];
  let pipes = '';
  for (let i = 0; i < 4; i++)
    pipes += `<path d="M${560 + i * 42} 120 V300" stroke="#6b4a2a" stroke-width="15" fill="none"/><path d="M${560 + i * 42} 120 V300" stroke="#8a6a3b" stroke-width="6" fill="none"/>`;
  return lampGlow(270, 280, 240, '#e08a3c') +
    `<g><rect x="150" y="168" width="240" height="268" rx="90" fill="#5a3a24" stroke="#2b1a0c" stroke-width="6"/>` +
    [0, 1, 2].map(i => `<rect x="150" y="${232 + i * 66}" width="240" height="12" fill="#2b1a0c" opacity=".65"/>`).join('') +
    `<circle cx="270" cy="352" r="52" fill="#241408" stroke="#8a6a1f" stroke-width="7"/>` +
    `<path class="flicker" d="M232 384 Q252 318 270 356 Q288 306 308 384 Q270 402 232 384Z" fill="#e08a3c"/>` +
    `<path class="flicker" d="M250 384 Q264 340 274 364 Q286 338 294 384Z" fill="#ffca6b"/>` +
    `<rect x="238" y="96" width="64" height="84" fill="#4a2f1a" stroke="#2b1a0c" stroke-width="4"/></g>` +
    dialProp(270, 218, 40, 'PRESSURE', f.valvesDone ? 300 : 130) +
    `<g><rect x="452" y="96" width="148" height="156" rx="8" fill="#e8e0c0" stroke="#8a6a1f" stroke-width="5"/>` +
    `<text x="526" y="122" text-anchor="middle" font-size="14.5" font-weight="bold" fill="#4a3a1a">NEEDLE SONG</text>` +
    valveColors.map((c, i) => `<circle cx="${482 + i * 30}" cy="152" r="12" fill="${c}" stroke="#26343a" stroke-width="2.4"/><text x="${482 + i * 30}" y="186" text-anchor="middle" font-size="12" font-weight="bold" fill="#4a3a1a">${i + 1}</text>`).join('') +
    `<path d="M470 214 L500 196 L532 206 L566 188" fill="none" stroke="#b03a2e" stroke-width="3.4"/>` +
    `<text x="526" y="240" text-anchor="middle" font-size="12.5" font-style="italic" fill="#5a4a2a">sing it in order</text></g>` +
    pipes +
    `<g><rect x="500" y="318" width="244" height="104" rx="14" fill="#3a2817" stroke="#170e05" stroke-width="4"/>` +
    valveColors.map((c, i) => {
      const x = 548 + i * 52;
      return `<g><circle cx="${x}" cy="362" r="25" fill="none" stroke="${c}" stroke-width="8"/>` +
        [0, 60, 120].map(a => `<line x1="${x - 21}" y1="362" x2="${x + 21}" y2="362" stroke="${c}" stroke-width="6" transform="rotate(${a} ${x} 362)"/>`).join('') +
        `<circle cx="${x}" cy="362" r="7" fill="#26343a"/><text x="${x}" y="408" text-anchor="middle" font-size="11.5" font-weight="bold" fill="${c}">${valveNames[i]}</text></g>`;
    }).join('') +
    (f.wheelIn ? '' : `<circle cx="622" cy="362" r="40" fill="none" stroke="#e0654f" stroke-width="3" stroke-dasharray="6 6"/>`) + `</g>` +
    `<g>${[0, 1, 2, 3, 4, 5].map(i => `<circle cx="${88 + (i % 3) * 42}" cy="${486 - Math.floor(i / 3) * 30}" r="24" fill="#1c1c22" stroke="#3a3a44" stroke-width="3"/>`).join('')}</g>` +
    `<path d="M760 130 q26 -34 52 0 q-10 22 -26 22 q-16 0 -26 -22" fill="#cfd8da" opacity=".5" class="bob"/>` +
    `<path d="M820 200 q22 -28 44 0 q-8 18 -22 18 q-14 0 -22 -18" fill="#cfd8da" opacity=".4" class="bob"/>` +
    door(940, 300, 'TO THE VAULT →', '#e08a3c', f.door5Open);
}

function sceneManuscript(f) {
  const years = f.bookOrder || [1834, 1602, 1907, 1711];
  const spineColors = { 1602: '#7a3b2e', 1711: '#2e5a6b', 1834: '#3d6b4f', 1907: '#5a2e4f' };
  return shelfUnit(70, 300, 150, 2, 41) + shelfUnit(760, 96, 120, 2, 43) +
    `<g><rect x="88" y="66" width="150" height="112" rx="8" fill="#12303a" stroke="#d9a441" stroke-width="5"/>` +
    `<path d="M96 150 Q130 116 164 140 T232 128 V170 H96 Z" fill="#1d6f7a"/>` +
    `<circle cx="196" cy="96" r="14" fill="#e8e0c0"/><path d="M110 170 L126 118 L142 170Z" fill="#2b1d12"/>` +
    `<text x="163" y="196" text-anchor="middle" font-size="13" font-style="italic" fill="#f2c96b">the tide, painted 1602</text></g>` +
    `<g><rect x="196" y="120" width="224" height="288" rx="10" fill="#2b1d12" stroke="#170e05" stroke-width="5"/>` +
    bookRow(212, 138, 192, 70, 51) + bookRow(212, 318, 192, 70, 53) +
    years.map((yr, i) => {
      const x = 216 + i * 50;
      return `<g><rect x="${x}" y="232" width="44" height="76" rx="4" fill="${spineColors[yr]}" stroke="#f2c96b" stroke-width="${f.pickedBook === i ? 4.5 : 2}"/>` +
        `<text x="${x + 22}" y="276" text-anchor="middle" font-size="16" font-weight="bold" fill="#fff6dd" transform="rotate(-90 ${x + 22} 270)">${yr}</text></g>`;
    }).join('') +
    (f.shelfOpen ? `<rect x="196" y="120" width="224" height="288" fill="#7fd4e3" opacity=".14"/><text x="308" y="112" text-anchor="middle" font-size="18">🌊 🔑</text>` : '') + `</g>` +
    `<g><path d="M492 452 L545 356 L598 452Z" fill="#4a3421" stroke="#241708" stroke-width="3"/>` +
    `<g transform="rotate(-3 545 352)"><rect x="492" y="318" width="106" height="70" rx="5" fill="#e8e0c0" stroke="#8a7a4f"/>` +
    `<line x1="545" y1="318" x2="545" y2="388" stroke="#8a7a4f" stroke-width="2.4"/>` +
    `<text x="518" y="344" text-anchor="middle" font-size="12.5" fill="#4a3a1a">1602 · 1711</text>` +
    `<text x="572" y="344" text-anchor="middle" font-size="12.5" fill="#4a3a1a">1834 · 1907</text>` +
    `<text x="545" y="372" text-anchor="middle" font-size="11.5" font-style="italic" fill="#5a4a2a">oldest first, always</text></g></g>` +
    `<g><circle cx="700" cy="210" r="50" fill="none" stroke="#d9a441" stroke-width="4"/>` +
    `<ellipse cx="700" cy="210" rx="50" ry="19" fill="none" stroke="#d9a441" stroke-width="3"/>` +
    `<ellipse cx="700" cy="210" rx="19" ry="50" fill="none" stroke="#d9a441" stroke-width="3"/>` +
    `<circle cx="700" cy="210" r="11" fill="#7fb3c8"/><path d="M700 260 V300 M664 300 H736" stroke="#4a3421" stroke-width="7"/></g>` +
    lampGlow(825, 352, 110, '#ffca6b') +
    `<g>${[0, 1, 2].map(i => `<rect x="${796 + i * 26}" y="${368 - i * 14}" width="13" height="${52 + i * 14}" rx="4" fill="#e8e0c0"/><ellipse class="flicker" cx="${802 + i * 26}" cy="${358 - i * 14}" rx="6" ry="11" fill="#ffca6b"/>`).join('')}` +
    `<rect x="786" y="420" width="84" height="11" rx="5" fill="#8a6a1f"/></g>` +
    door(940, 300, 'TO THE SLUICE →', '#d9a441', f.door6Open);
}

function sceneSluice(f) {
  const lockBox = (x, title, done, icon) =>
    `<g><rect x="${x - 52}" y="238" width="104" height="128" rx="12" fill="#10262b" stroke="${done ? '#7fc97f' : '#d9a441'}" stroke-width="4.5"/>` +
    `<text x="${x}" y="272" text-anchor="middle" font-size="26">${icon}</text>` +
    `<rect x="${x - 34}" y="288" width="68" height="26" rx="5" fill="#06141a"/>` +
    `<text x="${x}" y="307" text-anchor="middle" font-size="16" fill="${done ? '#7fc97f' : '#8fe3c0'}" font-family="monospace">${done ? 'OPEN' : '• • •'}</text>` +
    [0, 1, 2].map(r => [0, 1, 2].map(c => `<rect x="${x - 30 + c * 22}" y="${322 + r * 15}" width="17" height="12" rx="3" fill="#26525e" stroke="#d9a441"/>`).join('')).join('') +
    `<text x="${x}" y="228" text-anchor="middle" font-size="14" font-weight="bold" fill="#f2c96b">${title}</text></g>`;
  return rainWindow(56, 56, 110, 160, 17) + rainWindow(858, 56, 110, 160, 19) +
    `<g><rect x="86" y="86" width="128" height="92" rx="9" fill="#8a6a1f" stroke="#3a2c18" stroke-width="4"/>` +
    `<text x="150" y="116" text-anchor="middle" font-size="14.5" font-weight="bold" fill="#241708">THREE MEMORIES</text>` +
    `<text x="150" y="140" text-anchor="middle" font-size="13.5" fill="#241708">cards · film · bell</text>` +
    `<text x="150" y="162" text-anchor="middle" font-size="13.5" fill="#241708">then the tide key</text></g>` +
    `<g><path d="M318 452 V196 Q430 108 542 196 V452Z" fill="#1d4a57" stroke="#7fd4e3" stroke-width="6"/>` +
    [0, 1, 2, 3].map(i => `<rect x="${348 + i * 46}" y="196" width="26" height="256" rx="10" fill="#2c6474" stroke="#0f2b33" stroke-width="3"/>`).join('') +
    `<rect x="318" y="300" width="224" height="20" fill="#0f2b33"/><rect x="318" y="392" width="224" height="20" fill="#0f2b33"/>` +
    `<circle cx="430" cy="252" r="34" fill="#0f2b33" stroke="#f2c96b" stroke-width="5"/>` +
    `<path d="M408 252 Q419 238 430 252 Q441 266 452 252" fill="none" stroke="#7fd4e3" stroke-width="5"/>` +
    `<text x="430" y="172" text-anchor="middle" font-size="19" font-weight="bold" letter-spacing="3" fill="#bfe3ea">THE LAST SLUICE</text>` +
    (f.gateOpen ? `<rect x="318" y="120" width="224" height="332" fill="#ffe9ad" opacity=".35"/>` : '') + `</g>` +
    lockBox(150, 'LOCK I', f.lockA, '🗂️') + lockBox(700, 'LOCK II', f.lockB, '🎞️') + lockBox(845, 'LOCK III', f.lockC, '🔔') +
    `<g><circle cx="430" cy="490" r="46" fill="none" stroke="#d9a441" stroke-width="10"/>` +
    [0, 45, 90, 135].map(a => `<line x1="388" y1="490" x2="472" y2="490" stroke="#d9a441" stroke-width="8" transform="rotate(${a} 430 490)"/>`).join('') +
    `<circle cx="430" cy="490" r="13" fill="#8a6a1f"/>` +
    (f.keyIn ? `<text x="430" y="432" text-anchor="middle" font-size="21">🌊🗝️</text>` : '') + `</g>`;
}

const SCENES = [sceneCatalog, sceneMap, scenePhoto, sceneClock, sceneBoiler, sceneManuscript, sceneSluice];
const DONE_FLAG = {
  drawer: 'drawerOpen', door: null, safe: 'safeOpen', cabinet: 'cabinetOpen',
  gearbox: 'gearIn', valves: 'valvesDone', shelfA: 'shelfOpen',
  lockA: 'lockA', lockB: 'lockB', lockC: 'lockC', gate: 'gateOpen',
};

export function renderScene(onHotspot) {
  const room = ROOMS[state.room];
  const [wall, wall2, accent] = room.palette;
  const f = state.flags;
  let floor = '';
  for (let i = 0; i < 9; i++) floor += `<line x1="${i * 128}" y1="470" x2="${i * 128 - 60}" y2="576" stroke="#000" stroke-width="2" opacity=".28"/>`;
  const svg =
    `<svg viewBox="0 0 1024 576" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${room.name}">` +
    `<defs><linearGradient id="wallG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${wall2}"/><stop offset="1" stop-color="${wall}"/></linearGradient></defs>` +
    `<rect width="1024" height="576" fill="url(#wallG)"/>` +
    `<rect y="470" width="1024" height="106" fill="#241708" opacity=".82"/>${floor}` +
    `<rect y="462" width="1024" height="10" fill="#170e05"/>` +
    [120, 380, 640, 900].map(x => `<rect x="${x}" y="0" width="16" height="470" fill="#000" opacity=".18"/>`).join('') +
    `<text x="512" y="42" text-anchor="middle" font-size="21" letter-spacing="4" font-weight="bold" fill="${accent}" opacity=".92">${room.name.toUpperCase()}</text>` +
    SCENES[state.room](f) +
    waterBand(state.room) +
    room.hotspots.map(h => {
      const flag = DONE_FLAG[h.id];
      const doorDone = h.id === 'door' && f[`door${state.room + 1}Open`];
      return hotspotRing(h, doorDone || (flag && f[flag]));
    }).join('') +
    `</svg>`;
  const host = document.getElementById('scene');
  host.innerHTML = svg;
  host.querySelectorAll('.hotspot').forEach(el => {
    el.addEventListener('click', () => onHotspot(el.dataset.hotspot));
  });
}
