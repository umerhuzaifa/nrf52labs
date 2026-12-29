/* The pinout page: a labelled micro:bit V2, a pin picker, a function map and the pins to be careful with. */
{
const { MB_PINS, MB_ROWS, MB_COLS, MB_EDGE, GPIO_FN, GOTCHAS, PACKAGES, LESSONS } = window;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], main = $('#main');
const ALL = [...Array(42).keys()].map(n => `P${n >> 5}.${String(n & 31).padStart(2, '0')}`);
const slug = p => p.toLowerCase().replace('.', '-'), CHIP = PACKAGES.aqfn; // the micro:bit carries the aQFN73
const COLS = MB_COLS, ROWS = MB_ROWS;

/* Pins that each lesson program in firmware/src/ uses. */
const LED = ['P0.15', 'P0.31'];
const USED = { 1: LED, 2: ['P0.22', 'P1.05'], 3: ['P0.14', ...LED], 4: LED, 5: ['P0.14', ...LED], 6: [...ROWS, ...COLS], 7: ['P0.00'], 8: ['P0.20', 'P0.05', 'P0.15', ...COLS],
  9: ['P0.06', 'P1.08', ...LED], 10: ['P0.08', 'P0.16', 'P0.15', ...COLS], 11: LED, 12: LED, 13: ['P0.14', ...LED] };
const lessonsFor = p => Object.keys(USED).filter(n => USED[n].includes(p)).map(Number);

const edge = p => MB_EDGE.find(e => e[1] === p);
const status = p => { const e = edge(p); return e ? e[2] : MB_PINS[p] ? 'taken' : 'none'; };
const STATUS = { free: 'Free to use', care: 'Free with a condition', taken: 'Used by the board', none: 'Not connected on the micro:bit' };
const fn = (p, kind) => (GPIO_FN[p] || []).find(f => f[0] === kind)?.[1] || '';
const traps = p => GOTCHAS.filter(g => g.kind === 'pin' && !['low-frequency', 'fast-spi'].includes(g.id) && g.pins.includes(p));

/* key, name, text for a pin or '' when it does not apply */
const CHIP_FN = [
  ['analog', 'Analog', p => fn(p, 'analog')],
  ['crystal', 'Crystal', p => fn(p, 'clock').split(',')[0]],
  ['nfc', 'NFC', p => fn(p, 'nfc').split(',')[0]],
  ['reset', 'Reset', p => fn(p, 'reset') && 'nRESET'],
  ['trace', 'Trace', p => fn(p, 'debug')],
  ['sck', '8 Mbps SCK', p => CHIP.sck.includes(p) ? 'Fast SCK' : ''],
  ['slow', 'Slow only', p => CHIP.lf.includes(p) ? 'Slow only' : ''],
];
const BOARD_FN = [
  ['led', 'LED matrix', p => ROWS.includes(p) ? 'LED row ' + (ROWS.indexOf(p) + 1) : COLS.includes(p) ? 'LED column ' + (COLS.indexOf(p) + 1) : ''],
  ['touch', 'Buttons and touch', p => ({ 'P0.14': 'Button A', 'P0.23': 'Button B', 'P1.04': 'Touch logo', 'P0.02': 'Touch ring 0', 'P0.03': 'Touch ring 1', 'P0.04': 'Touch ring 2' })[p] || ''],
  ['sound', 'Sound', p => ({ 'P0.00': 'Speaker', 'P0.05': 'Microphone', 'P0.20': 'Mic power' })[p] || ''],
  ['i2c', 'I²C', p => ({ 'P0.08': 'Sensor SCL', 'P0.16': 'Sensor SDA', 'P0.25': 'Sensor INT', 'P0.26': 'Edge SCL', 'P1.00': 'Edge SDA' })[p] || ''],
  ['spi', 'SPI', p => ({ 'P0.17': 'SPI SCK', 'P0.01': 'SPI MISO', 'P0.13': 'SPI MOSI' })[p] || ''],
  ['uart', 'USB serial', p => ({ 'P0.06': 'Serial TX', 'P1.08': 'Serial RX' })[p] || ''],
  ['free', 'Free on the edge', p => status(p) === 'free' ? 'Free' : ''],
];
const KINDS = [...CHIP_FN, ...BOARD_FN];

const AT_RESET = [
  ['P0.09 and P0.10', ['P0.09', 'P0.10'], 'NFC antenna pins until UICR.NFCPINS says otherwise. GPIO writes do nothing before that.'],
  ['P0.18', ['P0.18'], 'Becomes the reset pin if both UICR.PSELRESET registers name it. The micro:bit leaves it unconnected.'],
  ['P0.00 and P0.01', ['P0.00', 'P0.01'], 'Ordinary GPIO after reset. They become crystal pins only when firmware starts a 32.768 kHz crystal, which the micro:bit does not have.'],
  ['SWDIO and SWDCLK', [], 'The debug interface has its own two pins. They are not GPIO, so your program cannot take them by accident.'],
];
const BOARD_TRAPS = [
  ['The display reaches the edge connector', COLS, 'All five LED columns also go to edge pins P3, P4, P6, P7 and P10. If you use one of these pins, turn the display off first.', 'gpio'],
  ['Buttons share edge P5 and P11', ['P0.14', 'P0.23'], 'Each has a 10 kΩ pull-up and a button that shorts it to ground. Do not drive either pin high, because a press would short the output.', 'gpio'],
  ['P19 and P20 are meant for I²C', ['P0.26', 'P1.00'], 'Both have 4.7 kΩ pull-ups on the board, so they never float and make poor analog or touch pins.', 'twim'],
  ['The sensor interrupt needs a pull-up', ['P0.25'], 'The sensors pull this pin low, and the board has no resistor on it. Switch on the internal pull-up.', 'gpio'],
];

let sel = 'P0.02', kind = 'all', table = false;
const tri = '<i class="po-tri" aria-hidden="true"></i>';
const pinBtn = (p, text = p) => `<button type="button" class="po-link" data-po="${p}">${text}</button>`;

/* Links between the boards that have a pinout. */
const boards = here => `<div class="row" role="navigation" aria-label="Board">${[['mb', 'pinout', 'micro:bit V2'], ['dk', 'pinout-dk', 'nRF52 DK'], ['dk840', 'pinout-dk840', 'nRF52840 DK']].map(([k, h, t]) => `<a class="pill" href="#${h}"${k === here ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</div>`;

/* ---------- board drawing ---------- */
function board() {
  const tag = (p, x, y, w = 58) => `<g class="po-tag ${status(p)}" data-po="${p}" tabindex="0" role="button" aria-label="${p}, ${MB_PINS[p]}"><rect x="${x - w / 2}" y="${y - 13}" width="${w}" height="26" rx="4"/><text x="${x}" y="${y + 5}">${p}</text></g>`;
  const say = (x, y, t, a = 'middle') => `<text class="po-say" x="${x}" y="${y}" text-anchor="${a}">${t}</text>`;
  let s = `<rect x="140" y="16" width="960" height="414" rx="30" class="po-board"/><rect x="140" y="370" width="960" height="60" rx="5" class="po-board"/>`;
  /* LED matrix */
  COLS.forEach((p, j) => { const x = 500 + j * 62; s += `<path d="M${x} 157V346" class="po-wire"/>${tag(p, x, 143)}`; });
  ROWS.forEach((p, i) => { const y = 184 + i * 38; s += `<path d="M447 ${y}H768" class="po-wire"/>${tag(p, 418, y)}`; for (let j = 0; j < 5; j++) s += `<rect x="${492 + j * 62}" y="${y - 12}" width="16" height="24" rx="3" class="po-led"/>`; });
  s += say(624, 121, 'LED columns 1 to 5') + `<text class="po-say" text-anchor="middle" transform="translate(376 260) rotate(-90)">LED rows 1 to 5</text>`;
  /* parts on the front */
  s += `<rect x="572" y="32" width="104" height="52" rx="26" class="po-logo"/><circle cx="604" cy="58" r="7" class="po-dot"/><circle cx="644" cy="58" r="7" class="po-dot"/>${say(690, 48, 'Touch logo', 'start')}${tag('P1.04', 719, 68)}`;
  for (const [x, t, p] of [[270, 'Button A', 'P0.14'], [970, 'Button B', 'P0.23']]) s += `<rect x="${x - 34}" y="146" width="68" height="68" rx="7" class="po-key"/><circle cx="${x}" cy="180" r="21" class="po-cap"/>${say(x, 236, t)}${tag(p, x, 259)}`;
  s += `<circle cx="862" cy="62" r="8" class="po-mic"/>${say(880, 51, 'Microphone', 'start')}${tag('P0.05', 909, 73)}${tag('P0.20', 975, 73)}`;
  /* parts on the back */
  const back = (x, w, y, t, l) => `<rect x="${x}" y="${y}" width="${w}" height="72" rx="8" class="po-back"/>${say(x + w / 2, y + 24, t)}${l.map((p, i) => tag(p, x + w / 2 + (i - (l.length - 1) / 2) * 68, y + 50)).join('')}`;
  s += back(178, 200, 42, 'USB serial, TX and RX', ['P0.06', 'P1.08']) + back(178, 184, 300, 'Speaker', ['P0.00']) + back(846, 232, 300, 'Motion sensor SCL, SDA, INT', ['P0.08', 'P0.16', 'P0.25']);
  /* edge connector */
  let x = 150;
  for (const [n, p] of MB_EDGE) {
    const big = /^(P[012]|3V|GND)$/.test(n), w = big ? 62 : 33.5, c = x + w / 2, k = p ? status(p) : 'supply';
    s += `<rect x="${x}" y="368" width="${w}" height="62" class="po-pad"/>`.replace('368', big ? 380 : 408).replace('height="62"', `height="${big ? 50 : 22}"`);
    if (big) s += `<circle cx="${c}" cy="394" r="15" class="po-ring"/>`;
    s += `<path d="M${c} 430V446" class="po-lead"/><text class="po-edge" x="${c}" y="463">${n}</text>`;
    if (p) {
      const job = [...BOARD_FN.slice(0, 6), CHIP_FN[2]].map(f => f[2](p)).filter(Boolean)[0], a = fn(p, 'analog');
      const text = [job && job.replace(/^Touch ring.*/, 'Touch ring'), a].filter(Boolean).join(', ') || (n === 'P12' ? 'Reserved' : 'General use');
      s += `<g class="po-tag ${k}" data-po="${p}" tabindex="0" role="button" aria-label="Edge ${n}, ${p}, ${text}"><rect x="${c - 15}" y="474" width="30" height="196" rx="4"/><path d="M${c - 15} 536H${c + 15}" class="po-cut"/><text transform="translate(${c + 5} 505) rotate(-90)">${p}</text><text transform="translate(${c + 5} 544) rotate(-90)" class="po-job">${text}</text></g>`;
    }
    x += w + 5;
  }
  return `<svg viewBox="130 6 980 676" role="group" aria-label="micro:bit V2 pinout, seen from the front">${s}</svg>`;
}

/* ---------- selected pin ---------- */
function panel() {
  const p = sel, e = edge(p), t = traps(p), l = lessonsFor(p), f = CHIP_FN.map(k => k[2](p)).filter(x => x && x !== 'Slow only');
  $('#po-box').innerHTML = `<h2>${p}</h2><p><b class="po-st ${status(p)}">${STATUS[status(p)]}</b></p>
    <dl class="po-dl"><dt>On the micro:bit</dt><dd>${MB_PINS[p] || 'Goes nowhere'}${e ? `. ${e[3]}` : ''}</dd>
    <dt>Special functions</dt><dd>${f.length ? f.join(', ') : 'None'}</dd>
    <dt>Can also be</dt><dd>GPIO, UART, SPI, I²C or PWM. The chip can connect these to any pin.</dd>
    <dt>Lessons that use it</dt><dd>${l.length ? l.map(n => `<a href="#lesson-${n}">${n}. ${LESSONS[n - 1].t}</a>`).join('<br>') : 'None'}</dd></dl>
    ${CHIP.lf.includes(p) ? '<p class="warn"><b>Slow signals only.</b> Nordic recommends signals up to about 10 kHz here, because the pin is near the radio.</p>' : ''}
    ${t.map(g => `<p class="warn"><b>Watch out.</b> <a href="#gotcha-${g.id}">${g.t}</a></p>`).join('')}
    <p><a href="#pin-${slug(p)}">Set up ${p} in code</a></p>`;
}

function functions() {
  const k = KINDS.find(x => x[0] === kind), hits = ALL.filter(p => !k || k[2](p));
  $$('[data-kind]').forEach(b => b.setAttribute('aria-pressed', b.dataset.kind === kind));
  $('#po-count').textContent = k ? `${hits.length} ${hits.length === 1 ? 'pin' : 'pins'} highlighted.` : 'All 42 pins.';
  $('#po-sw').setAttribute('aria-pressed', table);
  $('#po-map').innerHTML = table
    ? `<div class="scroll" tabindex="0" role="group" aria-label="Pin table, scrolls sideways"><table class="po-table"><thead><tr><th>Pin</th><th>Edge</th><th>On the micro:bit</th>${CHIP_FN.map(c => `<th>${c[1]}</th>`).join('')}<th>Watch out</th><th>Lessons</th></tr></thead><tbody>${hits.map(p => `<tr><td>${pinBtn(p)}</td><td>${edge(p)?.[0] || ''}</td><td>${MB_PINS[p] || ''}</td>${CHIP_FN.map(c => `<td>${c[2](p)}</td>`).join('')}<td>${traps(p).map(g => `<a href="#gotcha-${g.id}">${g.t}</a>`).join('<br>')}</td><td>${lessonsFor(p).map(n => `<a href="#lesson-${n}">${n}</a>`).join(', ')}</td></tr>`).join('')}</tbody></table></div>`
    : `<div class="po-tiles">${ALL.map(p => { const on = k && k[2](p), l = [...BOARD_FN.slice(0, 6), ...CHIP_FN].map(c => c[2](p)).filter(Boolean); return `<button type="button" data-po="${p}" class="${k ? (on ? 'on' : 'off') : ''}"><b>${p}${traps(p).length ? tri : ''}</b><span>${on || l.slice(0, 2).join(', ') || 'GPIO'}</span></button>`; }).join('')}</div>`;
}

const mark = () => { $$('[data-po]', main).forEach(e => { const on = e.dataset.po === sel; e.classList.toggle('sel', on); if (e.closest('#po-grid,svg')) e.setAttribute('aria-pressed', on); }); };

function route(h) {
  const m = h.match(/^pinout-p(\d)-(\d\d)$/), p = m && `P${m[1]}.${m[2]}`; if (ALL.includes(p)) sel = p;
  const wired = ALL.filter(x => MB_PINS[x]).length, used = ALL.filter(x => lessonsFor(x).length).length, pin = GOTCHAS.filter(g => g.kind === 'pin'), chip = GOTCHAS.filter(g => ['not-5v', 'regout0', 'shared-id', 'sleep-leaks'].includes(g.id));
  const card = (t, b, pins, id, more) => `<li><h3>${t}</h3><p>${b}</p><p>${pins.map(x => pinBtn(x)).join(' ')}</p><p>${more || ''}<a href="#block-${id}">${window.BLOCKS.find(x => x.id === id).name}</a></p></li>`;
  main.innerHTML = `<section class="band board po-top">${boards('mb')}<h1>nRF52833 pinout on the micro:bit V2</h1><p>The chip has 42 GPIO pins. The board uses or brings out ${wired} of them, and the lessons use ${used}. Select a pin to see what it does.</p>
    <div class="po-draw" id="po-draw" tabindex="0" role="group" aria-label="Pinout diagram, scrolls sideways on small screens">${board()}</div>
    <ul class="po-key-list">${['free', 'care', 'taken'].map(k => `<li><i class="${k}"></i>${STATUS[k]}</li>`).join('')}<li><i class="dash"></i>Part on the back of the board</li></ul></section>
  <section class="band"><h2>Pick a pin</h2><ul class="po-key-list"><li><u>Underlined</u> The lessons use it</li><li>${tri} Has a trap</li><li><i class="gone"></i>Not connected on the micro:bit</li></ul>
    <div class="pinview"><div class="po-grid" id="po-grid">${ALL.map(x => `<button type="button" data-po="${x}" class="${MB_PINS[x] ? '' : 'no'}${lessonsFor(x).length ? ' used' : ''}" aria-label="${x}${traps(x).length ? ', has a trap' : ''}">${x}${traps(x).length ? tri : ''}</button>`).join('')}</div><div class="panel po-panel" id="po-box" aria-live="polite"></div></div></section>
  <section class="band soft"><h2>Pin functions</h2><p>UART, SPI, I²C and PWM are not in this list, because the chip can connect them to any pin. These functions are fixed to certain pins.</p>
    <div class="row" role="group" aria-label="Highlight a function"><button type="button" class="pill" data-kind="all">All</button>${CHIP_FN.map(k => `<button type="button" class="pill" data-kind="${k[0]}">${k[1]}</button>`).join('')}</div>
    <div class="row" role="group" aria-label="Highlight what the micro:bit does with a pin"><span class="po-lab">On the micro:bit:</span>${BOARD_FN.map(k => `<button type="button" class="pill" data-kind="${k[0]}">${k[1]}</button>`).join('')}</div>
    <div class="row po-bar"><span id="po-count" aria-live="polite"></span><button type="button" class="pill" id="po-sw">Show as table</button></div><div id="po-map"></div></section>
  <section class="band"><h2>Pins with a job at start-up</h2><p>Unlike an ESP32, this chip has no strapping pins. It never reads a GPIO to choose how to boot. Only these pins need a thought.</p>
    <dl class="po-reset">${AT_RESET.map(([t, l, b]) => `<div><dt>${l.length ? l.map(x => pinBtn(x)).join(' ') : t}</dt><dd>${b}</dd></div>`).join('')}</dl></section>
  <section class="band soft"><h2>Pins that bite</h2><div class="two po-cards"><div><h3 class="po-h">On the chip</h3><ul class="list">${pin.map(g => card(g.t, g.b.replace(' Use the “Slow only” filter on the pin map to see them.', ' Choose “Slow only” above to see them all.'), g.pins, g.block, `<a href="${g.url || window.PS + g.page}">Specification</a> · `)).join('')}</ul></div>
    <div><h3 class="po-h">On the micro:bit V2</h3><ul class="list">${BOARD_TRAPS.map(([t, l, b, id]) => card(t, b, l, id)).join('')}</ul><h3 class="po-h">On every pin</h3><ul class="list">${chip.map(g => `<li><h3>${g.t}</h3><p>${g.b}</p></li>`).join('')}</ul><p><a href="#gotchas">See all ${GOTCHAS.length} hardware gotchas</a></p></div></div></section>
  <section class="band"><h2>Working with the bare chip?</h2><p>The <a href="#pins">Pins page of the datasheet</a> shows every pad of the three chip packages. The <a href="#microbit">micro:bit V2 page</a> has starter code for each part of the board.</p></section>`;
  const pick = e => {
    const t = e.target.closest('[data-po],[data-kind],#po-sw'); if (!t) return;
    if (t.id === 'po-sw') { table = !table; functions(); mark(); return; }
    if (t.dataset.kind) { kind = t.dataset.kind; functions(); mark(); return; }
    e.preventDefault(); sel = t.dataset.po; history.replaceState(null, '', '#pinout-' + slug(sel)); panel(); mark();
    $('#po-box').scrollIntoView({ block: 'nearest' });
  };
  $$('section', main).forEach(s => s.addEventListener('click', pick));
  $('#po-draw').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('[data-po]')) pick(e); });
  panel(); functions(); mark(); scrollTo(0, 0);
  if (p) $('#po-box').scrollIntoView({ block: 'center' });
}
window.Pinout = { owns: h => h === 'pinout' || /^pinout-p\d-\d\d$/.test(h), route, used: USED, boards };
}
