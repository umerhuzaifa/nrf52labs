/* The nRF52 DK page: Nordic's PCA10040 board with the nRF52832, drawn as a wiring map.
   Sources: nRF52 DK hardware guide (Nordic), nRF52832 product specification, and the header tables
   in Zephyr's nrf52dk board page. */
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], main = $('#main');
const GUIDE = 'https://docs.nordicsemi.com/r/bundle/ug_nrf52832_dk/page/ug/dk/', SPEC = 'https://docs.nordicsemi.com/r/bundle/ps_nrf52832/page/';
const ALL = [...Array(32).keys()].map(n => 'P0.' + String(n).padStart(2, '0')), num = p => +p.slice(3);
const slug = p => 'dk-' + p.toLowerCase().replace('.', '-');

/* Headers as [printed label, chip pin], in the order you see with the USB socket on the left. */
const TOP = [
  [['SCL', 'P0.27'], ['SDA', 'P0.26'], ['AREF', 'P0.02'], ['GND'], ['D13', 'P0.25'], ['D12', 'P0.24'], ['D11', 'P0.23'], ['D10', 'P0.22'], ['D9', 'P0.20'], ['D8', 'P0.19']],
  [['D7', 'P0.18'], ['D6', 'P0.17'], ['D5', 'P0.16'], ['D4', 'P0.15'], ['D3', 'P0.14'], ['D2', 'P0.13'], ['D1', 'P0.12'], ['D0', 'P0.11']]
];
const BOTTOM = [
  [['VDD'], ['VDD'], ['RESET'], ['VDD'], ['5V'], ['GND'], ['GND'], ['VIN']],
  [['A0', 'P0.03'], ['A1', 'P0.04'], ['A2', 'P0.28'], ['A3', 'P0.29'], ['A4', 'P0.30'], ['A5', 'P0.31']]
];
const AUX = ['P0.00', 'P0.01', 'P0.21', 'P0.05', 'P0.06', 'P0.07', 'P0.08', 'P0.09', 'P0.10'];
const LABEL = Object.fromEntries([...TOP, ...BOTTOM].flat().filter(h => h[1]).map(([l, p]) => [p, l]));

/* pin: [what it does on the board, what to know before you use it] */
const WIRED = {
  'P0.00': ['32.768 kHz crystal', 'Not on the header until you cut SB1 and SB2 and solder SB3 and SB4.'],
  'P0.01': ['32.768 kHz crystal', 'Not on the header until you cut SB1 and SB2 and solder SB3 and SB4.'],
  'P0.05': ['Serial RTS', 'Free if you do not use hardware flow control. Setting SW7 to OFF disconnects it from the interface chip.'],
  'P0.06': ['Serial TX, to your computer', 'Cut SB23 to separate it from the interface chip.'],
  'P0.07': ['Serial CTS', 'Free if you do not use hardware flow control. Setting SW7 to OFF disconnects it from the interface chip.'],
  'P0.08': ['Serial RX, from your computer', 'Cut SB25 to separate it from the interface chip.'],
  'P0.09': ['NFC antenna socket', 'Needs a firmware setting and a resistor change before it works as GPIO on the header.'],
  'P0.10': ['NFC antenna socket', 'Needs a firmware setting and a resistor change before it works as GPIO on the header.'],
  'P0.21': ['Reset button', 'Works as reset only after firmware enables it in UICR. Without that it is an ordinary GPIO.']
};
for (let i = 0; i < 4; i++) {
  WIRED['P0.' + (13 + i)] = ['Button ' + (i + 1), 'Low when pressed. Switch on the internal pull-up, because the board has none.'];
  WIRED['P0.' + (17 + i)] = ['LED' + (i + 1), `A low output lights it. Cut SB${5 + i} to disconnect the LED.`];
}
const status = p => ['P0.05', 'P0.07', 'P0.21'].includes(p) ? 'care' : WIRED[p] ? 'taken' : 'free';
const STATUS = { free: 'Free to use', care: 'Free with a condition', taken: 'Used by the board' };

/* key, name, text for a pin or '' when it does not apply */
const at = map => p => map[p] || '';
const CHIP_FN = [
  ['analog', 'Analog', at({ 'P0.02': 'AIN0', 'P0.03': 'AIN1', 'P0.04': 'AIN2', 'P0.05': 'AIN3', 'P0.28': 'AIN4', 'P0.29': 'AIN5', 'P0.30': 'AIN6', 'P0.31': 'AIN7' })],
  ['crystal', 'Crystal', at({ 'P0.00': 'XL1', 'P0.01': 'XL2' })],
  ['nfc', 'NFC', at({ 'P0.09': 'NFC1', 'P0.10': 'NFC2' })],
  ['reset', 'Reset', at({ 'P0.21': 'nRESET' })],
  ['trace', 'Trace', at({ 'P0.14': 'TRACEDATA[3]', 'P0.15': 'TRACEDATA[2]', 'P0.16': 'TRACEDATA[1]', 'P0.18': 'TRACEDATA[0], SWO', 'P0.20': 'TRACECLK' })],
  ['slow', 'Slow only', p => num(p) >= 22 ? 'Slow only' : '']
];
const BOARD_FN = [
  ['button', 'Buttons', p => /^Button/.test(WIRED[p]?.[0]) ? WIRED[p][0] : ''],
  ['led', 'LEDs', p => /^LED/.test(WIRED[p]?.[0]) ? WIRED[p][0] : ''],
  ['serial', 'USB serial', at({ 'P0.05': 'Serial RTS', 'P0.06': 'Serial TX', 'P0.07': 'Serial CTS', 'P0.08': 'Serial RX' })],
  ['spi', 'Shield SPI', at({ 'P0.22': 'SPI SS', 'P0.23': 'SPI MOSI', 'P0.24': 'SPI MISO', 'P0.25': 'SPI SCK' })],
  ['i2c', 'Shield I²C', at({ 'P0.26': 'I²C SDA', 'P0.27': 'I²C SCL' })],
  ['uart', 'Shield UART', at({ 'P0.11': 'Shield RX', 'P0.12': 'Shield TX' })],
  ['free', 'Free', p => status(p) === 'free' ? 'Free' : '']
];
const KINDS = [...CHIP_FN, ...BOARD_FN], jobs = p => [...BOARD_FN.slice(0, 6), ...CHIP_FN].map(f => f[2](p)).filter(Boolean);

const TRAPS = [
  ['The shield SPI and I²C pins are slow-only pins', ['P0.22', 'P0.23', 'P0.24', 'P0.25', 'P0.26', 'P0.27'], 'P0.22 to P0.31 sit next to the radio. Nordic recommends low drive and signals up to 10 kHz there. A fast SPI display on D10 to D13 can reduce radio range, so move the bus to other pins or turn the radio off while it runs.', SPEC + 'pin.html', 'Specification'],
  ['D2 to D9 are the buttons and LEDs', ['P0.13', 'P0.17'], 'A shield on these pins shares them with the board. The board has an I/O expander for this case. Connect SHIELD DETECT to ground and the expander takes over the buttons and LEDs, using P0.26, P0.27 and P0.17.', GUIDE + 'hw_io_expander_buttons_leds.html', 'Board guide'],
  ['The buttons have no pull-up', ['P0.13', 'P0.14', 'P0.15', 'P0.16'], 'Without the internal pull-up the pin floats when the button is up, and the reading is random.', GUIDE + 'hw_buttons_leds.html', 'Board guide'],
  ['NFC pins need two changes', ['P0.09', 'P0.10'], 'They are NFC pins from the factory. To use them as GPIO, turn NFC off in UICR.NFCPINS. To reach them on the header, also remove R25 and R26 and fit 0 Ω at R27 and R28.', GUIDE + 'hw_nfc_if.html', 'Board guide'],
  ['The RESET header pin is not P0.21', ['P0.21'], 'On boards from version 3.0.0 the RESET pin of the power header is not joined to P0.21. Solder SB43 if a shield must reset the chip.', GUIDE + 'solder_bridge.html', 'Board guide'],
  ['The serial port needs a terminal that sends DTR', ['P0.06', 'P0.08'], 'The interface chip leaves the serial lines unconnected until your terminal program sends DTR. If you see no text, check that setting first.', GUIDE + 'vir_com_port.html', 'Board guide']
];
const CODE = [
  ['led', 'Light LED1', 'The LED is on when the pin is low.', `NRF_P0->OUTSET = 1UL << 17;          // LED1 off, a low level lights it
NRF_P0->DIRSET = 1UL << 17;          // output
NRF_P0->OUTCLR = 1UL << 17;          // LED1 on`],
  ['btn', 'Read button 1', 'The internal pull-up holds the pin high until you press.', `NRF_P0->PIN_CNF[13] = 0x0000000C;    // input, buffer connected, pull-up
if (!(NRF_P0->IN & (1UL << 13))) {
    // button 1 is pressed
}`],
  ['uart', 'Send text to your computer', 'Open the board’s serial port at 115200 baud.', `static char msg[] = "hello\\r\\n";      // in RAM, not const
NRF_P0->OUTSET = 1UL << 6;           // idle level is high
NRF_P0->DIRSET = 1UL << 6;
NRF_UARTE0->PSEL.TXD = 6;            // P0.06
NRF_UARTE0->BAUDRATE = 0x01D60000;   // 115200
NRF_UARTE0->ENABLE = 8;
NRF_UARTE0->TXD.PTR = (uint32_t)msg;
NRF_UARTE0->TXD.MAXCNT = sizeof msg - 1;
NRF_UARTE0->EVENTS_ENDTX = 0;
NRF_UARTE0->TASKS_STARTTX = 1;
while (!NRF_UARTE0->EVENTS_ENDTX) {}`],
  ['adc', 'Measure a voltage on A0', 'Full scale is 3.6 V. Do not exceed VDD, which is 3.3 V from USB.', `static volatile int16_t sample;      // must be in RAM
NRF_SAADC->ENABLE = 1;
NRF_SAADC->RESOLUTION = 2;           // 12 bits
NRF_SAADC->CH[0].PSELP = 2;          // AIN1, which is P0.03
NRF_SAADC->CH[0].CONFIG = 0x00020000; // gain 1/6, 0.6 V reference, 10 us
NRF_SAADC->RESULT.PTR = (uint32_t)&sample;
NRF_SAADC->RESULT.MAXCNT = 1;
NRF_SAADC->EVENTS_STARTED = 0;
NRF_SAADC->EVENTS_END = 0;
NRF_SAADC->TASKS_START = 1;
while (!NRF_SAADC->EVENTS_STARTED) {}
NRF_SAADC->TASKS_SAMPLE = 1;
while (!NRF_SAADC->EVENTS_END) {}    // millivolts = sample * 3600 / 4096`],
  ['rst', 'Make the reset button work', 'This writes to flash once. The setting stays until you erase the chip.', `if (NRF_UICR->PSELRESET[0] != 21 || NRF_UICR->PSELRESET[1] != 21) {
    NRF_NVMC->CONFIG = 1;            // allow writing
    while (!NRF_NVMC->READY) {}
    NRF_UICR->PSELRESET[0] = 21;     // P0.21, both must match
    while (!NRF_NVMC->READY) {}
    NRF_UICR->PSELRESET[1] = 21;
    while (!NRF_NVMC->READY) {}
    NRF_NVMC->CONFIG = 0;
    NVIC_SystemReset();              // takes effect after a reset
}`]
];
const COMPARE = [
  ['Board', 'nRF52 DK', 'micro:bit V2'], ['Flash and RAM', '512 KB, 64 KB', '512 KB, 128 KB'], ['GPIO pins', '32, all on port 0', '42, on ports 0 and 1'],
  ['Supply', '1.7 to 3.6 V', '1.7 to 5.5 V'], ['Radio output', 'up to +4 dBm', 'up to +8 dBm'], ['UARTE, SPIM, PWM', '1, 3 and 3', '2, 4 and 4'],
  ['USB in the chip', 'No', 'Yes'], ['Reset pin', 'P0.21', 'P0.18']
];

let sel = 'P0.13', kind = 'all', table = false, code = 'led';
const pinBtn = p => `<button type="button" class="po-link" data-po="${p}">${p}</button>`;

/* ---------- board drawing ---------- */
function board() {
  const what = p => WIRED[p]?.[0] || jobs(p)[0] || 'General use';
  const tag = (p, x, y) => `<g class="po-tag ${status(p)}" data-po="${p}" tabindex="0" role="button" aria-label="${p}, ${what(p)}"><rect x="${x - 29}" y="${y - 13}" width="58" height="26" rx="4"/><text x="${x}" y="${y + 5}">${p}</text></g>`;
  const say = (x, y, t) => `<text class="po-say" x="${x}" y="${y}">${t}</text>`;
  const part = (x, y, w, h, t) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" class="po-part"/>${say(x + w / 2, y + 22, t)}`;
  let s = '<rect x="40" y="214" width="1160" height="360" rx="14" class="po-board"/>';
  const header = (groups, up) => {
    let x = 330;
    for (const g of groups) {
      s += `<rect x="${x - 20}" y="${up ? 220 : 546}" width="${g.length * 42 - 2}" height="22" rx="3" class="po-strip"/>`;
      for (const [l, p] of g) {
        s += `<rect x="${x - 7}" y="${up ? 224 : 550}" width="14" height="14" class="po-pad"/><text class="po-edge${l.length > 4 ? ' po-long' : ''}" x="${x}" y="${up ? 259 : 539}">${l}</text>`;
        if (p) {
          const y = up ? 8 : 594, t = [jobs(p).filter(j => j !== 'Slow only')[0], CHIP_FN[0][2](p)].filter((j, i, a) => j && a.indexOf(j) === i).join(', ').replace(/TRACE.*/, 'Trace') || 'General use';
          s += `<path d="M${x} ${up ? '194V224' : '564V594'}" class="po-lead"/><g class="po-tag ${status(p)}" data-po="${p}" tabindex="0" role="button" aria-label="${l}, ${p}, ${t}"><rect x="${x - 16}" y="${y}" width="32" height="186" rx="4"/><path d="M${x - 16} ${y + 62}H${x + 16}" class="po-cut"/><text transform="translate(${x + 5} ${y + 31}) rotate(-90)">${p}</text><text transform="translate(${x + 5} ${y + 70}) rotate(-90)" class="po-job">${t}</text></g>`;
        }
        x += 42;
      }
      x += 26;
    }
  };
  header(TOP, true); header(BOTTOM, false);
  /* left: USB, interface chip, reset */
  s += `<rect x="28" y="300" width="58" height="60" rx="4" class="po-key"/>${say(116, 336, 'USB')}`;
  s += part(150, 276, 146, 134, 'Interface chip') + [['TX', 'P0.06'], ['RX', 'P0.08'], ['RTS', 'P0.05'], ['CTS', 'P0.07']].map(([t, p], i) => tag(p, 190 + (i % 2) * 66, 335 + (i >> 1) * 48) + `<text class="po-tiny" x="${190 + (i % 2) * 66}" y="${318 + (i >> 1) * 48}">${t}</text>`).join('');
  s += part(60, 430, 236, 84, 'Reset button') + '<circle cx="130" cy="486" r="13" class="po-cap2"/>' + tag('P0.21', 200, 486);
  /* centre: buttons, LEDs and the extra header */
  for (let i = 0; i < 4; i++) {
    const b = 350 + i * 76, l = 674 + i * 76;
    s += `<rect x="${b - 21}" y="300" width="42" height="42" rx="5" class="po-key"/><circle cx="${b}" cy="321" r="12" class="po-cap"/>${say(b, 291, 'Button ' + (i + 1))}${tag('P0.' + (13 + i), b, 364)}`;
    s += `<rect x="${l - 14}" y="311" width="28" height="18" rx="4" class="po-lit"/>${say(l, 291, 'LED' + (i + 1))}${tag('P0.' + (17 + i), l, 364)}`;
  }
  s += part(320, 400, 616, 114, 'Extra header P6. The first two and last two pins need soldering before they connect.');
  AUX.forEach((p, i) => { const x = 364 + i * 66; s += `<rect x="${x - 7}" y="488" width="14" height="14" class="po-pad"/>${tag(p, x, 456)}<path d="M${x} 469V488" class="po-lead"/>`; });
  /* right: chip, crystal, NFC, antenna */
  s += part(966, 270, 150, 70, 'Crystal') + tag('P0.00', 1007, 316) + tag('P0.01', 1075, 316) + part(966, 440, 150, 74, 'NFC antenna socket') + tag('P0.09', 1007, 489) + tag('P0.10', 1075, 489);
  s += `<rect x="1000" y="350" width="82" height="76" rx="5" class="po-chip"/><text x="1041" y="384">nRF</text><text x="1041" y="403">52832</text><path d="M1082 388H1140V300H1180V328H1140V356H1180V384H1158V420" class="po-ant"/>${say(1160, 444, 'Antenna')}`;
  return `<svg viewBox="24 0 1184 788" role="group" aria-label="nRF52 DK wiring map, with the USB socket on the left">${s}</svg>`;
}

/* ---------- selected pin ---------- */
function use(p) {
  const n = num(p), a = CHIP_FN[0][2](p);
  if (/^Button/.test(WIRED[p]?.[0])) return `NRF_P0->PIN_CNF[${n}] = 0x0000000C;    // input with pull-up\nint down = !((NRF_P0->IN >> ${n}) & 1);`;
  if (/^LED/.test(WIRED[p]?.[0])) return `NRF_P0->DIRSET = 1UL << ${n};    // output\nNRF_P0->OUTCLR = 1UL << ${n};    // low, LED on\nNRF_P0->OUTSET = 1UL << ${n};    // high, LED off`;
  return `NRF_P0->DIRSET = 1UL << ${n};    // output\nNRF_P0->OUTSET = 1UL << ${n};    // high\nNRF_P0->OUTCLR = 1UL << ${n};    // low${a ? `\n// analog: NRF_SAADC->CH[0].PSELP = ${+a.slice(3) + 1};  (${a})` : ''}`;
}
function panel() {
  const p = sel, w = WIRED[p], f = CHIP_FN.map(k => k[2](p)).filter(x => x && x !== 'Slow only'), shield = BOARD_FN.slice(3, 6).map(k => k[2](p)).filter(Boolean)[0];
  const where = [LABEL[p] && `${LABEL[p]} on the shield headers`, AUX.includes(p) && 'Extra header P6'].filter(Boolean).join(', ');
  $('#dk-box').innerHTML = `<h2>${p}</h2><p><b class="po-st ${status(p)}">${STATUS[status(p)]}</b></p>
    <dl class="po-dl"><dt>On the board</dt><dd>${w ? `${w[0]}. ${w[1]}` : `Not wired to a part.${shield ? ` Shields expect ${shield} here.` : ''}`}</dd><dt>Where to reach it</dt><dd>${where}</dd>
    <dt>Special functions</dt><dd>${f.join(', ') || 'None'}</dd><dt>Can also be</dt><dd>GPIO, UART, SPI, I²C or PWM. The chip can connect these to any pin.</dd></dl>
    ${num(p) >= 22 ? '<p class="warn"><b>Slow signals only.</b> Nordic recommends signals up to 10 kHz and low drive here, because the pin is near the radio.</p>' : ''}
    <div class="code"><pre id="dk-use"></pre><button type="button" data-copy="dk-use">Copy</button></div>`;
  $('#dk-use').textContent = use(p);
}
function functions() {
  const k = KINDS.find(x => x[0] === kind), hits = ALL.filter(p => !k || k[2](p));
  $$('[data-kind]').forEach(b => b.setAttribute('aria-pressed', b.dataset.kind === kind));
  $('#dk-count').textContent = k ? `${hits.length} ${hits.length === 1 ? 'pin' : 'pins'} highlighted.` : 'All 32 pins.';
  $('#dk-sw').setAttribute('aria-pressed', table);
  $('#dk-map').innerHTML = table
    ? `<div class="scroll" tabindex="0" role="group" aria-label="Pin table, scrolls sideways"><table class="po-table"><thead><tr><th>Pin</th><th>Header</th><th>On the board</th>${CHIP_FN.map(c => `<th>${c[1]}</th>`).join('')}<th>Before you use it</th></tr></thead><tbody>${hits.map(p => `<tr><td>${pinBtn(p)}</td><td>${LABEL[p] || 'P6'}</td><td>${WIRED[p]?.[0] || ''}</td>${CHIP_FN.map(c => `<td>${c[2](p)}</td>`).join('')}<td>${WIRED[p]?.[1] || ''}</td></tr>`).join('')}</tbody></table></div>`
    : `<div class="po-tiles">${ALL.map(p => { const on = k && k[2](p); return `<button type="button" data-po="${p}" class="${k ? (on ? 'on' : 'off') : ''}"><b>${p}</b><span>${on || jobs(p).slice(0, 2).join(', ') || 'GPIO'}</span></button>`; }).join('')}</div>`;
}
function starter() {
  const c = CODE.find(x => x[0] === code);
  $$('[data-code]', main).forEach(b => b.setAttribute('aria-pressed', b.dataset.code === code));
  $('#dk-say').textContent = c[2]; $('#dk-code').textContent = c[3];
}
const mark = () => $$('[data-po]', main).forEach(e => { const on = e.dataset.po === sel; e.classList.toggle('sel', on); if (e.closest('#dk-grid,svg')) e.setAttribute('aria-pressed', on); });

function route(h) {
  const p = ALL.find(x => slug(x) === h); if (p) sel = p;
  main.innerHTML = `<section class="band board po-top">${window.Pinout.boards('dk')}<h1>nRF52832 pinout on the nRF52 DK</h1><p>The nRF52 DK is Nordic’s development board for the nRF52832, also sold as PCA10040. The chip has 32 GPIO pins. ${ALL.filter(x => status(x) === 'free').length} of them are free. Select a pin to see what it does.</p>
    <div class="po-draw" id="dk-draw" tabindex="0" role="group" aria-label="Pinout diagram, scrolls sideways on small screens">${board()}</div>
    <ul class="po-key-list">${['free', 'care', 'taken'].map(k => `<li><i class="${k}"></i>${STATUS[k]}</li>`).join('')}</ul><p>This is a wiring map, not a scale drawing. The header pins are in their real order with the USB socket on the left. The parts between them are placed for reading.</p></section>
  <section class="band"><h2>Pick a pin</h2><div class="pinview"><div class="po-grid" id="dk-grid">${ALL.map(x => `<button type="button" data-po="${x}">${x}</button>`).join('')}</div><div class="panel po-panel" id="dk-box" aria-live="polite"></div></div></section>
  <section class="band soft"><h2>Pin functions</h2><p>UART, SPI, I²C and PWM can go to any pin. The shield buttons below show where Arduino-style shields expect them.</p>
    <div class="row" role="group" aria-label="Highlight a function"><button type="button" class="pill" data-kind="all">All</button>${CHIP_FN.map(k => `<button type="button" class="pill" data-kind="${k[0]}">${k[1]}</button>`).join('')}</div>
    <div class="row" role="group" aria-label="Highlight what the board does with a pin"><span class="po-lab">On the board:</span>${BOARD_FN.map(k => `<button type="button" class="pill" data-kind="${k[0]}">${k[1]}</button>`).join('')}</div>
    <div class="row po-bar"><span id="dk-count" aria-live="polite"></span><button type="button" class="pill" id="dk-sw">Show as table</button></div><div id="dk-map"></div></section>
  <section class="band"><h2>Starter code</h2><div class="row" role="group" aria-label="Choose an example">${CODE.map(c => `<button type="button" class="pill" data-code="${c[0]}">${c[1]}</button>`).join('')}</div><p id="dk-say"></p><div class="code"><pre id="dk-code"></pre><button type="button" data-copy="dk-code">Copy</button></div></section>
  <section class="band soft"><h2>Pins that bite</h2><ul class="list dk-traps">${TRAPS.map(([t, l, b, u, n]) => `<li><h3>${t}</h3><p>${b}</p><p>${l.map(pinBtn).join(' ')}</p><p><a href="${u}">${n}</a></p></li>`).join('')}</ul></section>
  <section class="band"><h2>How this chip differs from the nRF52833</h2><p>The rest of this site describes the nRF52833. Most blocks and registers work the same way on both chips, but check these points. The lesson programs are written for the micro:bit’s pins.</p>
    <div class="scroll" tabindex="0" role="group" aria-label="Chip comparison"><table class="dk-cmp"><thead><tr><th></th><th>nRF52832</th><th>nRF52833</th></tr></thead><tbody>${COMPARE.map(([a, b, c]) => `<tr><th scope="row">${a}</th><td>${b}</td><td>${c}</td></tr>`).join('')}</tbody></table></div>
    <p class="dim">The sizes are for the largest nRF52832, which the DK carries. Wiring comes from Nordic’s <a href="${GUIDE}connector_if.html">nRF52 DK guide</a> and <a href="https://docs.zephyrproject.org/latest/boards/nordic/nrf52dk/doc/index.html">Zephyr’s board page</a>. Solder bridge numbers are for board version 3.0.0 and later. Pin functions come from the <a href="${SPEC}pin.html">nRF52832 specification</a>.</p></section>`;
  const pick = e => {
    const t = e.target.closest('[data-po],[data-kind],[data-code],#dk-sw'); if (!t) return;
    if (t.id === 'dk-sw') { table = !table; functions(); mark(); return; }
    if (t.dataset.kind) { kind = t.dataset.kind; functions(); mark(); return; }
    if (t.dataset.code) { code = t.dataset.code; starter(); return; }
    e.preventDefault(); sel = t.dataset.po; history.replaceState(null, '', '#' + slug(sel)); panel(); mark();
    $('#dk-box').scrollIntoView({ block: 'nearest' });
  };
  $$('section', main).forEach(s => s.addEventListener('click', pick));
  $('#dk-draw').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('[data-po]')) pick(e); });
  panel(); functions(); starter(); mark(); scrollTo(0, 0);
  if (p) $('#dk-box').scrollIntoView({ block: 'center' });
}
window.DK = { owns: h => h === 'pinout-dk' || ALL.some(p => slug(p) === h), route, code: CODE, use, pins: ALL,
  search: [{ t: 'nRF52 DK', s: 'nRF52832 pinout, headers, buttons, LEDs, starter code', h: '#pinout-dk', w: 0 }] };
}
