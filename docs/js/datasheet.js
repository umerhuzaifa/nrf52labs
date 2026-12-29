/* The interactive datasheet. sheet(C) builds the pages of one chip from its entry in chips.js.
   The nRF52833 keeps plain page names such as #block-gpio. The others start with their number, as in #840-block-gpio. */
{
const { FAMILIES, CHIPS, MB_SRC, MB_PINS, MB_ROWS, MB_COLS, MB_EDGE, MB_PARTS, MB_BLOCKS, MB_NOTES, MB_CURRENTS } = window;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const hex = (v, n = 8) => '0x' + (v >>> 0).toString(16).toUpperCase().padStart(n, '0');
const main = $('#main'), SHEETS = [];
const LESSONS = window.LESSONS, learn = id => LESSONS.map((l, i) => l.blocks.includes(id) ? `<a href="#lesson-${i + 1}">Lesson ${i + 1}, ${l.t}</a>` : '').filter(Boolean).join('<br>');
const copyBox = id => `<div class="code"><pre id="${id}"></pre><button type="button" data-copy="${id}">Copy</button></div>`;
const pinId = p => 'pin-' + p.toLowerCase().replace('.', '-');
const amp = u => u >= 1000 ? `${+(u / 1000).toFixed(1)} mA` : `${+u.toFixed(1)} µA`;
const isGpio = s => /^P\d/.test(s);
let wantReg = null, uid = 0;

function sheet(C) {
const { PS, ERR, BLOCKS, SPECIAL, GPIO_FN, PACKAGES, GOTCHAS, REGIONS, CURRENTS, RATINGS, INST, REGS, CLK } = C;
const TO = '#' + C.prefix, isMb = C.id === 'nrf52833';
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(`${C.id}.${k}`)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(`${C.id}.${k}`, JSON.stringify(v)); } catch {} };
const block = id => BLOCKS.find(b => b.id === id);

const CHAPTERS = [['inside', 'Inside the chip'], ['pins', 'Pins'], ['blocks', 'Hardware blocks'], ['gotchas', 'Gotchas'], ['memory', 'Memory, clocks, power'], ['ratings', 'Ratings'], ...(isMb ? [['microbit', 'micro:bit V2']] : [])];
const ALL_GPIO = [...Array(32).keys()].map(n => 'P0.' + String(n).padStart(2, '0')).concat([...Array(C.p1).keys()].map(n => 'P1.' + String(n).padStart(2, '0')));
let studied = new Set(load('studied', []));
let pkg = load('pkg', ''); if (!PACKAGES[pkg]) pkg = Object.keys(PACKAGES)[0];
let pinFilter = 'all', selPin = null, fam = 'all', state = 'all', blockQ = '';

const src = (page, text = 'Product specification') => `<a href="${PS + page}">${text}</a>`;

function nav(ch) {
  $('#nav').innerHTML = CHAPTERS.map(([id, t]) => `<a href="${TO}${id}"${id === ch ? ' aria-current="page"' : ''}>${t}${id === 'blocks' ? ` <small>${studied.size}/${BLOCKS.length}</small>` : ''}</a>`).join('');
  const n = $('#nav'), on = $('[aria-current]', n); if (on) n.scrollLeft = on.offsetLeft - n.offsetLeft - 16;
}

/* ---------- Inside the chip ---------- */
function inside() {
  const n = studied.size, next = BLOCKS.filter(b => !studied.has(b.id));
  const order = ['cpu', 'gpio', 'clock', 'uarte', 'timer', 'saadc', 'twim', 'radio'];
  const todo = [...order.map(block).filter(b => !studied.has(b.id)), ...next.filter(b => !order.includes(b.id))].slice(0, 3);
  const wide = { system: 1, connectivity: 1 };
  main.innerHTML = `
  <section class="band board"><div class="hero"><div>
    <h1>Inside the ${C.name}</h1>
    <p>${C.lede} Pick any block to see what it does and open its registers.</p>
    <dl class="stats">${C.stats.map(([a, b]) => `<div><dt>${b}</dt><dd>${a}</dd></div>`).join('')}</dl>
  </div><div>
    <div class="chip"><div class="die">${['system', 'connectivity', 'timing', 'memory', 'analog', 'security', 'radio'].map(f => `<section class="${wide[f] || f === 'radio' ? 'w6' : ''}"><h3>${FAMILIES[f]}</h3><div>${BLOCKS.filter(b => b.fam === f).map(b => `<a href="${TO}block-${b.id}" data-say="${b.id}" class="${studied.has(b.id) ? 'ok' : ''}">${b.chip}</a>`).join('')}</div></section>`).join('')}</div></div>
    <p id="say" aria-live="polite">Point at a block for a one-line summary, or select it to open its page.</p>
  </div></div></section>
  <section class="band"><div class="two"><div>
    <h2>Your progress through the chip</h2>
    <p style="margin:12px 0">${n ? `You have studied ${n} of ${BLOCKS.length} blocks.` : `Mark a block as studied on its page and it is counted here.`}</p>
    <div class="meter"><i style="width:${n / BLOCKS.length * 100}%"></i></div>
    ${todo.length ? `<h3 style="margin-top:26px">Good blocks to read next</h3><ul class="list" style="margin-top:10px">${todo.map(b => `<li><a href="${TO}block-${b.id}">${b.name}</a><br>${b.sum}</li>`).join('')}</ul>` : ''}
  </div><div>
    <h2>Five things that bite</h2>
    <ul class="list" style="margin-top:12px">${C.bite.map(id => GOTCHAS.find(g => g.id === id)).map(g => `<li><a href="${TO}gotcha-${g.id}">${g.t}</a></li>`).join('')}</ul>
    <p style="margin-top:12px"><a href="${TO}gotchas">See all ${GOTCHAS.length} gotchas</a></p>
  </div></div></section>
  <section class="band soft"><h2>Browse by family</h2><div class="fams">${Object.entries(FAMILIES).map(([k, t]) => { const l = BLOCKS.filter(b => b.fam === k); return `<a style="background:var(--bg)" href="${TO}blocks-${k}">${t}<small>${l.length} block${l.length > 1 ? 's' : ''}</small></a>`; }).join('')}</div></section>`;
  const say = e => { const a = e.target.closest?.('[data-say]'); if (a) { const b = block(a.dataset.say); $('#say').innerHTML = `<b>${b.name}, ${b.fig}.</b> ${b.sum}`; } };
  $('.die').addEventListener('pointerover', say); $('.die').addEventListener('focusin', say);
}

/* ---------- Pins ---------- */
const FILTERS = [['all', 'All'], ['gpio', 'GPIO'], ['analog', 'Analog'], ['clock', 'Crystal'], ['nfc', 'NFC'], ['usb', 'USB'], ['debug', 'Debug and trace'], ['reset', 'Reset'], ['rf', 'Antenna'], ['power', 'Power'], ['sck', '8 Mbps SCK'], ['lf', 'Slow only']].filter(([k]) => k !== 'usb' && k !== 'sck' || (k === 'usb' ? 'D+' in SPECIAL : Object.values(PACKAGES).some(p => p.sck.length)));
const tags = (s, p) => isGpio(s) ? ['gpio', ...(GPIO_FN[s] || []).map(f => f[0]), ...(p.lf.includes(s) ? ['lf'] : []), ...(p.sck.includes(s) ? ['sck'] : [])] : SPECIAL[s][0].split(' ');
const ROWS = 'A B C D E F G H J K L M N P R T U V W Y AA AB AC AD'.split(' ');

function drawPackage() {
  const p = PACKAGES[pkg], C = 350; let out = '';
  const g = (pad, s, shape, label) => {
    const t = tags(s, p), off = pinFilter !== 'all' && !t.includes(pinFilter);
    return `<g class="pad${isGpio(s) ? '' : ' sup'}${off ? ' off' : ''}${s === selPin ? ' sel' : ''}" data-pin="${s}" tabindex="${off ? -1 : 0}" role="button" aria-label="${s}, pad ${pad === 'EP' ? 'under the chip' : pad}"><title>${s === 'NC' ? 'No connection' : s} · ${pad === 'EP' ? 'die pad' : pad}</title>${shape}${label}</g>`;
  };
  const text = (x, y, s, rot, anchor) => `<text x="${x}" y="${y}" text-anchor="${anchor}" dominant-baseline="central"${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}>${s}</text>`;
  if (p.grid) {
    const [cols, letters] = p.grid, step = Math.min(66, 600 / Math.max(cols, letters.length)), rad = step * .44;
    out = `<rect x="40" y="40" width="620" height="620" rx="10" fill="#17191c"/>`;
    for (const [pad, s] of p.pads) {
      const x = 350 + (+pad.slice(1) - (cols + 1) / 2) * step, y = 350 + (letters.indexOf(pad[0]) - (letters.length - 1) / 2) * step;
      out += g(pad, s, `<circle cx="${x}" cy="${y}" r="${rad}"/>`, `<text class="ball" x="${x}" y="${y + 5}"${s.length > 5 ? ` textLength="${step - 14}" lengthAdjust="spacingAndGlyphs"` : ''}>${s}</text>`);
    }
  } else {
    const a = pkg === 'aqfn', side4 = (p.pads.length - 1) / 4, L = 90, W = 520, R = L + W;
    out = `<rect x="${L}" y="${L}" width="${W}" height="${W}" rx="10" fill="#17191c"/>`;
    for (const [pad, s] of p.pads) {
      if (pad === 'EP') { out += g(pad, s, `<rect x="${C - 130}" y="${C - 130}" width="260" height="260" rx="6"/>`, `<text class="ball" x="${C}" y="${C + 5}">VSS, pad under the chip</text>`); continue; }
      let side, u, inner = 0;
      if (a) {
        const [, r, c] = pad.match(/([A-Z]+)(\d+)/), ri = ROWS.indexOf(r), ci = +c - 1;
        side = ri <= 1 && ci > 0 && ci < 23 ? 't' : ri >= 22 && ci > 0 && ci < 23 ? 'b' : ci <= 1 ? 'l' : 'r';
        inner = { t: ri === 1, b: ri === 22, l: ci === 1, r: ci === 22 }[side] ? 1 : 0;
        u = L + 12 + (side === 't' || side === 'b' ? ci : ri) * (W - 24) / 23;
      } else {
        const n = +pad - 1; side = 'lbrt'[Math.floor(n / side4)]; const k = n % side4;
        u = L + 62 + (side === 'l' || side === 'b' ? k : side4 - 1 - k) * (W - 124) / (side4 - 1);
      }
      const d = a ? 8 + inner * 26 : 6, l = a ? 18 : 34, w = a ? 17 : side4 > 10 ? 22 : 24, gap = 10;
      const [x, y, sw, sh] = side === 'l' ? [L + d, u - w / 2, l, w] : side === 'r' ? [R - d - l, u - w / 2, l, w] : side === 't' ? [u - w / 2, L + d, w, l] : [u - w / 2, R - d - l, w, l];
      const lab = side === 'l' ? text(L - gap, u, s, 0, 'end') : side === 'r' ? text(R + gap, u, s, 0, 'start') : side === 't' ? text(u, L - gap, s, -90, 'start') : text(u, R + gap, s, -90, 'end');
      const h = a ? 21.6 : 396 / (side4 - 1);
      const hit = side === 'l' ? [L - 60, u - h / 2, 118, h] : side === 'r' ? [R - 58, u - h / 2, 118, h] : side === 't' ? [u - h / 2, L - 60, h, 118] : [u - h / 2, R - 58, h, 118];
      out += g(pad, s, `<rect class="hit" x="${hit[0]}" y="${hit[1]}" width="${hit[2]}" height="${hit[3]}"/><rect x="${x}" y="${y}" width="${sw}" height="${sh}" rx="3"/>`, lab);
    }
  }
  $('#pkg').innerHTML = out;
}

function onBoard(s) {
  if (isMb) return `<p>On the <a href="#microbit">micro:bit V2</a>: ${MB_PINS[s] ? MB_PINS[s].replace(/^(?!LED)./, c => c.toLowerCase()) : 'not connected'}.</p>`;
  return `<p><a href="${window.DK.pin(C.kit[0], s)}">See ${s} on the ${C.kit[1]}</a></p>`;
}
function pinPanel() {
  const s = selPin, box = $('#pinbox');
  const where = Object.values(PACKAGES).map(p => { const l = p.pads.filter(x => x[1] === s).map(x => x[0] === 'EP' ? 'die pad' : x[0]); return `<tr><td>${p.name}</td><td>${l.length ? l.join(', ') : 'not available'}</td></tr>`; }).join('');
  let h = `<h2>${s === 'NC' ? 'No connection' : s}</h2>`;
  if (!isGpio(s)) h += `<p>${SPECIAL[s][1]}</p>`;
  else {
    const fn = GPIO_FN[s] || [], P = PACKAGES[pkg];
    h += `<p>${fn.length ? 'General-purpose I/O, and ' + fn.map(f => `<b>${f[1]}</b>`).join(', ') + '.' : 'General-purpose I/O with no fixed function.'} Digital peripherals such as UART, SPI, I²C and PWM can be routed here.</p>`;
    if (P.sck.includes(s)) h += `<p>Recommended for SCK when SPIM0, 1 or 2 runs at 8 Mbps.</p>`;
    if (P.lf.includes(s)) h += `<p class="warn"><b>Slow signals only.</b> On the ${P.name}, Nordic recommends standard drive and signals up to about 10 kHz here.</p>`;
    GOTCHAS.filter(g => g.kind === 'pin' && !['low-frequency', 'fast-spi'].includes(g.id) && g.pins.includes(s)).forEach(g => h += `<p class="warn"><b>Watch out.</b> <a href="${TO}gotcha-${g.id}">${g.t}</a></p>`);
  }
  h += `<table><thead><tr><th>Package</th><th>Pad</th></tr></thead><tbody>${where}</tbody></table>`;
  if (isGpio(s)) {
    const cnf = window.NRF_REGS.P0.find(r => r.n === 'PIN_CNF[n]'); // the same on all three chips
    h += `${onBoard(s)}<h3>Set up ${s}</h3><div class="form">${cnf.f.map(f => `<label for="cnf-${f[0]}">${{ DIR: 'Direction', INPUT: 'Input buffer', PULL: 'Pull', DRIVE: 'Drive', SENSE: 'Wake on level' }[f[0]]}<select id="cnf-${f[0]}" data-lsb="${f[1]}">${f[4].map(e => `<option value="${e[0]}"${(2 >>> f[1] & (1 << f[2]) - 1) === e[0] ? ' selected' : ''}>${e[1]}</option>`).join('')}</select></label>`).join('')}</div>${copyBox('cnfcode')}<p class="dim" style="font-size:15px">${src('gpio.html', 'GPIO chapter')} · ${src('pin.html', 'Pin assignments')}</p>`;
  } else h += `<p>${src('pin.html', 'Pin assignments')}</p>`;
  box.innerHTML = h;
  if (isGpio(s)) {
    const upd = () => { let v = 0; $$('select', box).forEach(e => v = (v | e.value << e.dataset.lsb) >>> 0); $('#cnfcode').textContent = `NRF_${s.slice(0, 2)}->PIN_CNF[${+s.slice(3)}] = ${hex(v)};`; };
    box.onchange = upd; upd();
  }
}
function pinTable() {
  const p = PACKAGES[pkg];
  return `<div class="scroll"><table><thead><tr><th>Pad</th><th>Signal</th><th>Function</th><th>Use</th></tr></thead><tbody>${p.pads.filter(([, s]) => pinFilter === 'all' || tags(s, p).includes(pinFilter)).map(([a, s]) => `<tr><td>${a === 'EP' ? 'Die pad' : a}</td><td><a href="${TO}${isGpio(s) ? pinId(s) : 'pins'}" data-pin="${s}">${s}</a></td><td>${isGpio(s) ? (GPIO_FN[s] || []).map(f => f[1]).join(', ') || 'GPIO' : SPECIAL[s][1]}</td><td>${p.lf.includes(s) ? 'Slow only' : p.sck.includes(s) ? '8 Mbps SCK' : ''}</td></tr>`).join('')}</tbody></table></div>`;
}
function drawGpios() {
  $('#gpios').innerHTML = ALL_GPIO.map(p => { const has = PACKAGES[pkg].pads.some(x => x[1] === p); return `<button type="button" data-pin="${p}" class="${has ? '' : 'no'}" aria-pressed="${p === selPin}"${has ? '' : ` title="Not on the ${PACKAGES[pkg].name}"`}>${p}</button>`; }).join('');
}
function pins() {
  selPin ||= 'P0.13';
  main.innerHTML = `<section class="band board">
    <h1>Pins</h1>
    <div class="row" id="pkgs" role="group" aria-label="Package">${Object.entries(PACKAGES).map(([k, p]) => `<button type="button" class="pill" data-pkg="${k}" aria-pressed="${k === pkg}">${p.name}, ${p.size}</button>`).join('')}</div>
    <div class="row" id="filters" role="group" aria-label="Show pins with a function">${FILTERS.map(([k, t]) => `<button type="button" class="pill" data-f="${k}" aria-pressed="${k === pinFilter}">${t}</button>`).join('')}</div>
    <div class="pinview"><div><svg id="pkg" viewBox="0 0 700 700" role="group" aria-label="Package seen from above"></svg><p class="dim" id="pkgnote" style="margin-top:8px"></p></div><div class="panel" id="pinbox" aria-live="polite"></div></div>
  </section>
  <section class="band"><h2>Pick a GPIO</h2><p class="dim">A dashed pin is not brought out on the selected package.</p><div class="gpios" id="gpios"></div>
    <details id="ptab"><summary style="cursor:pointer;padding:10px 0;font:600 18px var(--cond)">Show the pin map as a table</summary><div id="ptabin"></div></details></section>`;
  const redraw = () => {
    const p = PACKAGES[pkg], n = p.pads.filter(x => isGpio(x[1])).length;
    drawPackage(); drawGpios(); pinPanel(); $('#ptabin').innerHTML = pinTable();
    $('#pkgnote').textContent = `${p.name} (order code ${p.code}) seen from above, with ${n} GPIO pins. Gold pads are GPIO and grey pads have a fixed job.`;
    $$('[data-pkg]').forEach(b => b.setAttribute('aria-pressed', b.dataset.pkg === pkg)); $$('[data-f]').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === pinFilter));
  };
  const pick = e => {
    const t = e.target.closest('[data-pin],[data-pkg],[data-f]'); if (!t) return;
    if (t.dataset.pkg) { pkg = t.dataset.pkg; save('pkg', pkg); redraw(); return; }
    if (t.dataset.f) { pinFilter = t.dataset.f; redraw(); return; }
    e.preventDefault(); selPin = t.dataset.pin;
    history.replaceState(null, '', TO + (isGpio(selPin) ? pinId(selPin) : 'pins'));
    $$('#pkg .pad').forEach(g => g.classList.toggle('sel', g.dataset.pin === selPin)); drawGpios(); pinPanel();
    if (!t.closest('#pkg') || innerWidth <= 900) $('#pinbox').scrollIntoView({ block: 'nearest' });
  };
  $$('section', main).forEach(s => s.addEventListener('click', pick));
  $('#pkg').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') pick(e); });
  redraw();
}

/* ---------- Hardware blocks ---------- */
function blocks() {
  main.innerHTML = `<section class="band board"><h1>Hardware blocks</h1><p>All ${BLOCKS.length} blocks, by family. Each page has the key facts, known errata and a register browser.</p>
    <div class="row" role="group" aria-label="Family">${[['all', 'All families'], ...Object.entries(FAMILIES)].map(([k, t]) => `<button type="button" class="pill" data-fam="${k}">${t}</button>`).join('')}</div>
    <div class="row"><label class="vh" for="bq">Filter blocks</label><input id="bq" type="search" placeholder="Filter blocks" value="${esc(blockQ)}">${[['all', 'All'], ['done', 'Studied'], ['todo', 'Not yet']].map(([k, t]) => `<button type="button" class="pill" data-st="${k}">${t}</button>`).join('')}<span id="count" aria-live="polite"></span></div></section><section class="band" id="cards"></section>`;
  const draw = () => {
    const q = blockQ.trim().toLowerCase();
    const l = BLOCKS.filter(b => (fam === 'all' || b.fam === fam) && (state === 'all' || studied.has(b.id) === (state === 'done')) && (b.name + b.chip + b.sum + b.id).toLowerCase().includes(q));
    $$('[data-fam]').forEach(b => b.setAttribute('aria-pressed', b.dataset.fam === fam)); $$('[data-st]').forEach(b => b.setAttribute('aria-pressed', b.dataset.st === state));
    $('#count').textContent = `${l.length} block${l.length === 1 ? '' : 's'} shown`;
    $('#cards').innerHTML = Object.entries(FAMILIES).map(([k, t]) => { const f = l.filter(b => b.fam === k); return f.length ? `<h2>${t}</h2><div class="cards">${f.map(b => `<a href="${TO}block-${b.id}"><b>${b.name}</b><span>${b.sum}</span><em>${b.fig}</em><i>${studied.has(b.id) ? '✓ Studied' : 'Not studied yet'}</i></a>`).join('')}</div>` : ''; }).join('') || '<p>No block matches. Clear the filter or choose another family.</p>';
  };
  main.firstChild.addEventListener('click', e => { const t = e.target.closest('[data-fam],[data-st]'); if (t) { if (t.dataset.fam) fam = t.dataset.fam; else state = t.dataset.st; draw(); } });
  $('#bq').addEventListener('input', e => { blockQ = e.target.value; draw(); });
  draw();
}

function blockPage(id, wantReg) {
  const b = block(id), i = BLOCKS.indexOf(b), prev = BLOCKS[(i + BLOCKS.length - 1) % BLOCKS.length], next = BLOCKS[(i + 1) % BLOCKS.length];
  const got = GOTCHAS.filter(g => g.block === id), inst = INST.filter(x => b.regs.includes(x[2]));
  main.innerHTML = `<section class="band board"><p><a href="${TO}blocks">All blocks</a> / ${FAMILIES[b.fam]}</p>
    <div class="row" style="justify-content:space-between;gap:20px"><div style="flex:1 1 420px"><h1>${b.name}</h1><p style="margin-top:12px;font-size:18px">${b.sum}</p></div><div class="big">${b.fig}</div></div>
    <button type="button" class="pill" id="mark"></button></section>
  <section class="band"><div class="two"><div><h2>Key facts</h2><ul class="facts" style="margin-top:12px">${b.facts.map(f => `<li>${f}</li>`).join('')}</ul><p style="margin-top:14px">${src(b.page, 'Read this chapter in the product specification')}</p>${learn(id) ? `<h2 class="gaptop">Practise it${isMb ? '' : ' on a micro:bit V2'}</h2><p class="learnit">${learn(id)}</p>` : ''}</div>
    <div>${got.length ? `<h2>Watch out</h2><ul class="list" style="margin:12px 0 26px">${got.map(g => `<li><a href="${TO}gotcha-${g.id}">${g.t}</a></li>`).join('')}</ul>` : ''}
    <h2>Known errata, revision ${C.rev}</h2>${b.err.length ? `<ul class="list" style="margin-top:12px">${b.err.map(([n, t]) => `<li><a href="${ERR}anomaly_${C.num}_${n}.html">${n}</a> ${t}</li>`).join('')}</ul>` : `<p style="margin-top:12px">Nordic’s <a href="${ERR}err_${C.num}_new.html">errata list</a> has no entry for this block.</p>`}</div></div></section>
  ${b.regs.length ? `<section class="band" id="regsec"><h2>Registers</h2><p>Open a register to see its bits. Change a bit, a field or the hex value and the rest follows.</p>
    <div class="row"><label class="lab" for="inst">Instance<select id="inst">${inst.map(x => `<option value="${x[0]}">${x[0]} at ${hex(x[1])}</option>`).join('')}</select></label><label class="lab" for="rq">Find a register or field<input id="rq" type="search" autocomplete="off"></label></div>
    <p id="instnote" class="dim"></p><div class="regs" id="regs"></div></section>` : ''}
  <section class="band soft"><div class="row" style="justify-content:space-between"><a href="${TO}block-${prev.id}">Previous: ${prev.name}</a><a href="${TO}block-${next.id}">Next: ${next.name}</a></div></section>`;
  const mark = $('#mark'), paint = () => { const on = studied.has(id); mark.setAttribute('aria-pressed', on); mark.textContent = on ? '✓ Studied' : 'Mark as studied'; };
  mark.onclick = () => { studied.has(id) ? studied.delete(id) : studied.add(id); save('studied', [...studied]); paint(); nav('blocks'); }; paint();
  if (b.regs.length) registers(inst, wantReg);
}

function registers(inst, want) {
  const sel = $('#inst'), box = $('#regs'), rq = $('#rq');
  const cur = () => inst.find(x => x[0] === sel.value);
  if (want) { sel.value = want.inst; }
  const kind = r => r.n.startsWith('TASKS_') ? 'Tasks' : r.n.startsWith('EVENTS_') ? 'Events' : 'Registers';
  const list = () => {
    const x = cur(), q = rq.value.trim().toLowerCase();
    const rows = REGS[x[2]].filter(r => !q || (r.n + ' ' + r.t + ' ' + (r.f || []).map(f => f[0]).join(' ')).toLowerCase().includes(q));
    const nt = [x[3] == null ? 'No interrupt of its own.' : `Interrupt ${x[3]}.`];
    if (/^SPIM[012]$/.test(x[0]) && INST.some(i => i[0] === 'SPIM3')) nt.push('CSNPOL, PSELDCX, DCXCNT, IFTIMING, PSEL.CSN and rates above 8 Mbps exist on SPIM3 only.');
    if (/^TIMER[012]$/.test(x[0])) nt.push('Only compare registers 0 to 3 exist on this instance.');
    if (x[0] === 'RTC0') nt.push('Compare register 3 does not exist on this instance.');
    if (x[0] === 'P1') nt.push(`Only bits and pins 0 to ${C.p1 - 1} exist on P1.`);
    if (/^(UART0|SPI\d|TWI\d)$/.test(x[0])) nt.push('Deprecated. Use the EasyDMA version for new designs.');
    $('#instnote').textContent = nt.join(' ');
    let last = '';
    box.innerHTML = rows.map(r => { const k = kind(r), h = k !== last ? `<h3 style="padding:18px 0 8px">${k}</h3>` : ''; last = k; return h + `<div><button type="button" class="reg" data-r="${r.n}" aria-expanded="false"><i class="mono">${hex(r.o, 3)}</i><b>${r.n}</b><i>${{ RW1: 'RW once', W1: 'W once' }[r.a] || r.a}</i><span>${esc(r.t)}</span></button></div>`; }).join('') || '<p style="padding:16px 0">No register matches that search.</p>';
  };
  sel.onchange = list; rq.oninput = list;
  box.onclick = e => {
    const b = e.target.closest('.reg'); if (!b) return;
    const open = b.getAttribute('aria-expanded') === 'true';
    if (open) { b.nextElementSibling.remove(); b.setAttribute('aria-expanded', false); }
    else { b.setAttribute('aria-expanded', true); decoder(b.parentNode, cur(), REGS[cur()[2]].find(r => r.n === b.dataset.r)); }
  };
  list();
  if (want?.reg) { const b = $$('.reg', box).find(x => x.dataset.r === want.reg); if (b) { b.click(); requestAnimationFrame(() => b.scrollIntoView({ block: 'center' })); } }
}

function decoder(host, x, r) {
  const k = 'd' + ++uid, F = r.f || [], dims = r.d || []; let v = r.w ? 0 : r.r >>> 0, writing = !!r.w; const idx = dims.map(() => 0);
  const max = f => f[2] === 32 ? 0xFFFFFFFF : 2 ** f[2] - 1, get = f => Math.floor(v / 2 ** f[1]) % 2 ** f[2];
  const set = (f, n) => { v = v - get(f) * 2 ** f[1] + n * 2 ** f[1]; };
  /* In registers such as DIRSET and DIRCLR a written 1 acts and a written 0 does nothing. */
  const one = i => r.w[i] || r.w[0];
  const choices = i => writing ? [[0, 'No effect', 'No effect. This bit stays as it is.'], [1, one(i)[0], one(i)[1] + '.']] : F[i][4];
  const options = i => choices(i).map(e => `<option value="${e[0]}">${e[1]} (${e[0] > 255 ? hex(e[0]) : e[0]})</option>`).join('');
  const port = /^P[01]$/.test(x[0]) && { DIRSET: ['an output', 'outputs'], DIRCLR: ['an input', 'inputs'], OUTSET: ['high', 'high'], OUTCLR: ['low', 'low'] }[r.n];
  const effect = () => {
    const on = F.filter(get), kind = port ? 'pin' : 'field';
    if (!on.length) return 'Every bit is 0, so this write changes nothing.';
    const names = on.map(f => port ? `${x[0]}.${String(f[1]).padStart(2, '0')}` : f[0]);
    const list = on.length > 6 ? `${on.length} ${kind}s` : names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
    return (port ? `This write makes ${list} ${port[on.length > 1 ? 1 : 0]}.` : `This write acts on ${list}.`) + (on.length < F.length ? ` Every other ${kind} stays as it is.` : '');
  };
  const el = document.createElement('div'); el.className = 'dec';
  const inFld = n => F.findIndex(f => n >= f[1] && n < f[1] + f[2]);
  let spans = ''; for (let n = 31; n >= 0;) { const i = inFld(n), w = i >= 0 ? F[i][2] : (() => { let c = 1; while (n - c >= 0 && inFld(n - c) < 0) c++; return c; })(); spans += `<span style="grid-column:span ${w}"${i >= 0 ? ` title="${F[i][0]}"` : ''}>${i >= 0 && (w > 1 || F[i][0].length < 4) ? F[i][0] : ''}</span>`; n -= w; }
  const nums = [...Array(32).keys()].reverse();
  el.innerHTML = `<div class="form" style="max-width:640px"><label for="${k}v">Value<input id="${k}v" class="mono" spellcheck="false" autocomplete="off"></label>${dims.map((d, i) => `<label for="${k}i${i}">${'nm'[i]}, 0 to ${d[0] - 1}<input id="${k}i${i}" type="number" min="0" max="${d[0] - 1}" value="0"></label>`).join('')}<div class="lab">Address<code id="${k}a" style="line-height:44px;color:var(--ink)"></code></div></div>
    ${r.w ? `<p><b>Write 1 to act. A 0 leaves that bit alone.</b></p>${r.a === 'W' ? '' : `<div class="row" role="group" aria-label="What the value is"><button type="button" class="pill" data-w="1">A value I write</button><button type="button" class="pill" data-w="0">A value I read</button></div>`}<p data-effect aria-live="polite"></p>` : `<p class="dim" style="font-size:15px">Starts at the reset value, ${hex(r.r)}.</p>`}
    ${F.length ? `<div class="scroll"><div class="bits">${nums.map(n => `<small>${n}</small>`).join('')}${nums.map(n => `<button type="button" data-b="${n}" aria-label="Bit ${n}"${inFld(n) < 0 ? ' disabled' : ''}></button>`).join('')}${spans}</div></div>
    <table class="fields"><thead><tr><th>Field</th><th>Bits</th><th>Setting</th><th>Meaning</th></tr></thead><tbody>${F.map((f, i) => `<tr><td>${f[0]}</td><td>${f[2] > 1 ? `${f[1] + f[2] - 1}:${f[1]}` : f[1]}</td><td>${choices(i) ? `<select data-f="${i}" aria-label="${f[0]}">${options(i)}</select>` : `<input data-f="${i}" aria-label="${f[0]}" class="mono" autocomplete="off">`}</td><td>${esc(f[3])}<br><span class="dim" data-m="${i}"></span></td></tr>`).join('')}</tbody></table>` : '<p>This register has no named fields.</p>'}
    ${r.a === 'R' ? '<p class="dim">Read-only. Paste a value you read from the chip to decode it.</p>' : `<div data-code>${copyBox(k + 'c')}</div>`}`;
  host.append(el);
  const sync = skip => {
    const V = $(`#${k}v`); if (V !== skip) V.value = hex(v);
    let off = r.o; dims.forEach((d, i) => off += idx[i] * d[1]); $(`#${k}a`).textContent = hex(x[1] + off);
    $$('[data-b]', el).forEach(b => { const on = Math.floor(v / 2 ** b.dataset.b) % 2; b.textContent = on; b.classList.toggle('one', !!on); b.setAttribute('aria-pressed', !!on); });
    $$('[data-f]', el).forEach(e => { const f = F[e.dataset.f], n = get(f); if (e === skip) return;
      if (e.matches('select')) { const has = (choices(+e.dataset.f) || []).some(o => o[0] === n); let u = $('[data-u]', e); if (!has) { if (!u) { u = document.createElement('option'); u.dataset.u = 1; e.append(u); } u.value = n; u.textContent = `Not defined (${n > 255 ? hex(n) : n})`; } else u?.remove(); e.value = n; }
      else e.value = f[2] > 8 ? hex(n, Math.ceil(f[2] / 4)) : n; });
    $$('[data-m]', el).forEach(m => { const f = F[m.dataset.m]; m.textContent = choices(+m.dataset.m)?.find(o => o[0] === get(f))?.[2] || ''; });
    if (r.w) {
      $$('[data-w]', el).forEach(b => b.setAttribute('aria-pressed', writing === (b.dataset.w === '1')));
      $('[data-effect]', el).textContent = writing ? effect() : 'Reading gives the present state. It does not show what a write did.';
      $('[data-code]', el).hidden = !writing;
    }
    const c = $(`#${k}c`); if (c) c.textContent = `NRF_${x[0]}->${r.n.replace(/\[([nm])\]/g, (_, q) => `[${idx['nm'.indexOf(q)]}]`)} = ${hex(v)};`;
  };
  const parse = s => { s = s.trim(); return /^(0x[0-9a-f]+|\d+)$/i.test(s) ? Number(s) : NaN; };
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-w]'); if (!b) return; writing = b.dataset.w === '1';
    $$('select[data-f]', el).forEach(s => { s.innerHTML = choices(+s.dataset.f) ? options(+s.dataset.f) : '<option value="0">0</option><option value="1">1</option>'; }); sync();
  });
  el.addEventListener('click', e => { const b = e.target.closest('[data-b]'); if (b) { const w = 2 ** b.dataset.b; v += Math.floor(v / w) % 2 ? -w : w; sync(); } });
  el.addEventListener('input', e => {
    const t = e.target; let bad = false;
    if (t.id === k + 'v') { const n = parse(t.value); bad = !(n <= 0xFFFFFFFF); if (!bad) v = n; }
    else if (t.dataset.f) { const f = F[t.dataset.f], n = parse(t.value); bad = !(n <= max(f)); if (!bad) set(f, n); }
    else { const i = +t.id.slice(-1), n = parse(t.value); bad = !(n < dims[i][0]); if (!bad) idx[i] = n; }
    t.setAttribute('aria-invalid', bad); t.style.borderColor = bad ? 'var(--hot)' : ''; if (!bad) sync(t);
  });
  el.addEventListener('focusout', e => { if (e.target.matches('input:not([type=number])')) { e.target.style.borderColor = ''; sync(); } });
  sync();
}

/* ---------- Gotchas ---------- */
function gotchas(at) {
  const card = g => `<li id="g-${g.id}"><h3>${g.t}</h3><p style="margin:8px 0">${g.b}</p><p>${(g.pins || []).slice(0, 5).map(p => `<a href="${TO}${pinId(p)}">${p}</a>`).concat(`<a href="${TO}block-${g.block}">${block(g.block).name}</a>`, `<a href="${g.url || PS + g.page}">${g.src || 'Specification'}</a>`).join(' · ')}</p></li>`;
  const col = k => GOTCHAS.filter(g => g.kind === k);
  main.innerHTML = `<section class="band board"><h1>Hardware gotchas</h1><p>${GOTCHAS.length} things that surprise people new to this chip. Each one links to its source.</p></section>
  <section class="band"><div class="two"><div><h2>On particular pins</h2><ul class="list" style="margin-top:14px">${col('pin').map(card).join('')}</ul></div><div><h2>Across the chip</h2><ul class="list" style="margin-top:14px">${col('chip').slice(0, 5).map(card).join('')}</ul></div></div>
  <div class="two" style="margin-top:0">${[col('chip').slice(5, 9), col('chip').slice(9)].map(l => `<ul class="list">${l.map(card).join('')}</ul>`).join('')}</div></section>`;
  if (at) { const e = $('#g-' + CSS.escape(at)); if (e) { $('h3', e).style.cssText = 'background:var(--gold);color:#17191c;padding:4px 8px'; requestAnimationFrame(() => e.scrollIntoView({ block: 'start' })); } }
}

/* ---------- Memory, clocks, power ---------- */
function lookup(a) {
  const R = REGIONS.find(r => a >= r.a && a <= r.e);
  if (!R) return { h: 'Nothing is mapped at this address. An access here causes a fault.' };
  const res = [], isP = a >= 0x40000000 && a < 0x50100000 || a >= 0x10000000 && a < 0x10002000;
  if (isP) for (const x of INST) {
    // P1 is based at 0x50000300, but its first register sits at 0x50000804, after the last P0 register
    const lo = x[0] === 'P1' ? 0x50000800 : x[1], hi = x[0] === 'P0' ? 0x50000800 : (x[1] & ~0xFFF) + 0x1000;
    if (a < lo || a >= hi) continue;
    let hit = null; for (const r of REGS[x[2]]) { const d = r.d || [], rel = a - x[1] - r.o; if (!d.length ? rel === 0 : d.length === 1 && rel >= 0 && rel % d[0][1] === 0 && rel / d[0][1] < d[0][0]) hit = { n: r.n.replace('[n]', d.length ? `[${rel / d[0][1]}]` : ''), k: r.n }; }
    res.push({ inst: x[0], type: x[2], hit });
  }
  const page = a >= 0 && R.n === 'Flash' ? ` This is page ${Math.floor(a / 4096)} of ${C.pages}.` : '';
  return { r: R, h: `<b>${R.n}.</b> ${R.d}${page}`, res };
}
const LOW = .85 * Math.min(...CURRENTS.map(c => c.v)), SPAN = Math.log10(1.03 * Math.max(...CURRENTS.map(c => c.v)) / LOW);

function memory() {
  main.innerHTML = `<section class="band board"><h1>Memory, clocks and power</h1><p>Where everything lives, what drives it and what it costs in current.</p></section>
  <section class="band"><h2>The address map</h2><p>One 32-bit address space covers flash, RAM and every register. Select a region, or type an address to see what is there.</p>
    <div class="map" id="map">${REGIONS.map((r, i) => `<button type="button" data-i="${i}" class="${r.k ? 'k' : ''}"><b>${r.n}</b><code>${hex(r.a)} to ${hex(r.e)}</code><span>${r.s}</span></button>`).join('')}</div>
    <div class="two" style="align-items:start"><label class="lab" for="addr">Look up an address<input id="addr" class="mono" value="0x40007510" spellcheck="false" autocomplete="off"></label><div id="found" aria-live="polite"></div></div></section>
  <section class="band soft"><h2>The clock tree</h2><p>Select a clock or a block to trace its path.</p><div class="scroll"><svg id="clk" viewBox="0 0 960 400" role="group" aria-label="Clock tree, sources on the left and blocks on the right"></svg></div><p id="clksay" aria-live="polite"></p><p>${src('clock.html', 'Clock chapter')}</p></section>
  <section class="band"><h2>Current, from busy to off</h2><p>Typical values at 3 V and 25 °C. The scale is logarithmic: each quarter of the bar is about a factor of ${Math.round(10 ** (SPAN / 4))}.</p>
    <div class="ladder">${CURRENTS.map(c => `<div class="${c.act ? 'act' : ''}"><span>${c.n}<small>${c.d}</small></span><span><i style="width:${Math.log10(c.v / LOW) / SPAN * 100}%"></i></span><b>${amp(c.v)}</b></div>`).join('')}</div>
    <p>${src(C.currents, 'Current consumption chapter')}</p></section>
  <section class="band soft"><h2>How long will a battery last?</h2><div class="two" style="align-items:start"><div class="form">
    <label for="c-cap">Battery, mAh<input id="c-cap" type="number" min="1" value="220"></label><label for="c-act">When awake<select id="c-act">${CURRENTS.filter(c => c.act).map(c => `<option value="${c.id}">${c.n}, ${amp(c.v)}</option>`).join('')}</select></label>
    <label for="c-ms">Awake for, ms<input id="c-ms" type="number" min="0" step="any" value="5"></label><label for="c-s">Every, seconds<input id="c-s" type="number" min="0.001" step="any" value="1"></label>
    <label for="c-slp">When asleep<select id="c-slp">${CURRENTS.filter(c => !c.act).map(c => `<option value="${c.id}">${c.n}, ${amp(c.v)}</option>`).join('')}</select></label></div><div id="life" aria-live="polite"></div></div></section>`;

  const show = a => {
    const f = $('#found'), l = lookup(a);
    $$('#map button').forEach((b, i) => b.setAttribute('aria-pressed', REGIONS[i] === l.r));
    f.innerHTML = `<p>${l.h}</p>` + (l.res?.length ? `<ul class="list" style="margin-top:10px">${l.res.map(x => { const b = BLOCKS.find(b => b.regs.includes(x.type)); const to = b ? ` href="${TO}block-${b.id}"${x.hit ? ` data-reg="${x.inst}|${x.hit.k}"` : ` data-reg="${x.inst}|"`}` : ''; return `<li>${b ? `<a${to}>` : ''}<code>${x.inst}${x.hit ? '->' + x.hit.n : ''}</code>${b ? '</a>' : ''}${x.hit ? '' : ', no register at this offset'}</li>`; }).join('')}</ul>` : l.r?.block ? `<p style="margin-top:8px"><a href="${TO}block-${l.r.block}">${block(l.r.block).name}</a></p>` : '');
  };
  $('#map').onclick = e => { const b = e.target.closest('button'); if (b) { const r = REGIONS[b.dataset.i]; $('#addr').value = hex(r.a); show(r.a); } };
  $('#addr').oninput = e => { const s = e.target.value.trim(); if (/^(0x)?[0-9a-f]{1,8}$/i.test(s)) show(parseInt(s.replace(/^0x/i, ''), 16)); else $('#found').innerHTML = '<p>Type a hexadecimal address, such as 0x20000000.</p>'; };
  show(0x40007510);

  const svg = $('#clk'), X = [0, 350, 700], W = 260, H = 58, pos = k => { const n = CLK.nodes[k]; return [X[n[0]], 8 + n[1] * 82]; };
  svg.innerHTML = CLK.edges.map(([a, b]) => { const [x, y] = pos(a), [u, w] = pos(b); return `<path data-e="${a} ${b}" d="M${x + W} ${y + H / 2}C${x + W + 45} ${y + H / 2} ${u - 45} ${w + H / 2} ${u} ${w + H / 2}"/>`; }).join('') + Object.entries(CLK.nodes).map(([k, n]) => { const [x, y] = pos(k); return `<g data-n="${k}" tabindex="0" role="button" aria-label="${n[2]}, ${n[3]}"><rect x="${x + 1}" y="${y}" width="${W - 2}" height="${H}" rx="6"/><text x="${x + 14}" y="${y + 24}">${n[2]}</text><text class="s" x="${x + 14}" y="${y + 45}">${n[3]}</text></g>`; }).join('');
  const trace = k => {
    const on = new Set([k]), es = new Set(), walk = (n, d) => CLK.edges.forEach(([a, b], i) => { if ((d ? a : b) === n && !es.has(i)) { es.add(i); const t = d ? b : a; on.add(t); walk(t, d); } });
    walk(k, 1); walk(k, 0);
    if (k === 'xo') { on.delete('hfint'); es.delete(1); }
    if (k === 'hfint') { on.delete('xo'); es.delete(8); }
    $$('path', svg).forEach((p, i) => p.classList.toggle('on', es.has(i))); $$('g', svg).forEach(g => { g.classList.toggle('on', on.has(g.dataset.n)); g.classList.toggle('un', !on.has(g.dataset.n)); }); $('#clksay').textContent = CLK.say[k];
  };
  svg.onclick = e => { const g = e.target.closest('g'); if (g) trace(g.dataset.n); };
  svg.onkeydown = e => { const g = e.target.closest('g'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); trace(g.dataset.n); } };
  trace('hfxo');

  const ids = ['c-cap', 'c-act', 'c-ms', 'c-s', 'c-slp'], old = load('life', { 'c-act': 'cputx', 'c-slp': 'rtc' });
  ids.forEach(i => { if (old[i] != null) $('#' + i).value = old[i]; });
  const life = () => {
    const [cap, act, ms, s, slp] = ids.map(i => $('#' + i).value), A = CURRENTS.find(c => c.id === act), S = CURRENTS.find(c => c.id === slp);
    save('life', Object.fromEntries(ids.map(i => [i, $('#' + i).value])));
    if (!(cap > 0 && ms >= 0 && ms !== '' && s > 0) || ms / 1000 > s) { $('#life').innerHTML = '<p>Enter a battery size, and an awake time no longer than the interval.</p>'; return; }
    const duty = ms / 1000 / s, avg = A.v * duty + S.v * (1 - duty), days = cap * 1000 / avg / 24;
    $('#life').innerHTML = `<div class="big">${days >= 730 ? `${(days / 365).toFixed(1)} years` : days >= 2 ? `${Math.round(days)} days` : `${(days * 24).toFixed(1)} hours`}</div><p style="margin-top:8px">The average is ${amp(avg)}. The awake time accounts for ${Math.round(A.v * duty / avg * 100)} % of it.</p><p class="dim" style="margin-top:8px">An upper limit. It leaves out battery self-discharge, start-up time and the rest of your board.</p>`;
  };
  ids.forEach(i => $('#' + i).addEventListener('input', life)); life();
}

/* ---------- micro:bit V2 ---------- */
let mbSel = 'led', mbLed = [2, 2], mbUse = 'all';
const mbPin = p => `<a href="#${pinId(p)}">${p}</a>`;
function boardSvg() {
  const part = (id, label, body) => `<g class="part" data-part="${id}" tabindex="0" role="button" aria-label="${label}">${body}</g>`;
  const btn = (id, x, l) => part(id, 'Button ' + l, `<rect x="${x - 32}" y="178" width="64" height="64" rx="6" fill="#c9ced3"/><circle class="hl" cx="${x}" cy="210" r="20" fill="#24282d"/><text x="${x}" y="268">${l}</text>`);
  let leds = '';
  for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) leds += `<g class="led" data-led="${y},${x}" tabindex="0" role="button" aria-label="LED row ${y + 1}, column ${x + 1}"><rect class="hit" x="${161 + x * 40}" y="${110 + y * 40}" width="40" height="40"/><rect class="lamp" x="${174 + x * 40}" y="${119 + y * 40}" width="14" height="22" rx="2"/></g>`;
  let x = 8, edge = '';
  for (const [n, p] of MB_EDGE) { const big = /^(P[012]|3V|GND)$/.test(n), w = big ? 50 : 13; edge += p ? `<g class="part edge" data-edge="${n}" tabindex="0" role="button" aria-label="Edge pin ${n}, ${p}"><title>${n}, ${p}</title>` : `<g class="edge"><title>${n}</title>`; edge += `<rect class="hl" x="${x}" y="358" width="${w}" height="62" fill="var(--gold)"/>${big ? `<circle cx="${x + 25}" cy="368" r="15" fill="var(--board)" stroke="var(--gold)" stroke-width="9"/><text class="ink" x="${x + 25}" y="410">${n.replace('P', '')}</text>` : ''}</g>`; x += w + 2.4; }
  return `<rect x="4" y="4" width="512" height="416" rx="26" fill="#17191c"/>
  ${part('logo', 'Touch logo', `<rect class="hl" x="212" y="30" width="96" height="50" rx="25" fill="#17191c" stroke="var(--gold)" stroke-width="11"/><circle cx="242" cy="55" r="7" fill="var(--gold)"/><circle cx="278" cy="55" r="7" fill="var(--gold)"/>`)}
  ${part('mic', 'Microphone', `<rect class="hit" x="330" y="26" width="120" height="58"/><circle class="hl" cx="352" cy="55" r="8" fill="#e23b2e"/><text x="368" y="60" style="text-anchor:start">Microphone</text>`)}
  ${btn('btna', 62, 'A')}${btn('btnb', 458, 'B')}<g>${leds}</g>${edge}`;
}
function microbit() {
  const back = [['speaker', 'Speaker'], ['motion', 'Motion sensor'], ['usb', 'USB serial'], ['radio', 'Antenna and crystal']];
  const spare = ALL_GPIO.filter(p => !MB_PINS[p]);
  main.innerHTML = `<section class="band board"><h1>The nRF52833 on a micro:bit V2</h1><p>Only what matters on this board. Select an LED, a button or an edge pin to see which chip pins it uses and how to drive it. The <a href="#lessons">lessons</a> run on this board, and the <a href="#pinout">pinout</a> shows all its pins at once.</p>
    <div class="pinview"><div><svg id="mb" viewBox="0 0 520 424" role="group" aria-label="micro:bit V2, front"></svg>
      <p style="margin:14px 0 8px">On the back, or inside:</p><div class="row">${back.map(([k, t]) => `<button type="button" class="pill" data-part="${k}">${t}</button>`).join('')}</div></div><div class="panel" id="mbbox" aria-live="polite"></div></div></section>
  <section class="band"><h2>Edge connector</h2><p>Nineteen signals reach the edge. Seven are free as they come, and two more once you turn off NFC. P19 and P20 are the accessory I²C bus.</p>
    <div class="row" id="mbuse" role="group" aria-label="Show edge pins">${[['all', 'All'], ['free', 'Free to use'], ['care', 'Free with a condition'], ['taken', 'Used by the board'], ['ana', 'Analog']].map(([k, t]) => `<button type="button" class="pill" data-use="${k}">${t}</button>`).join('')}</div><div id="mbedge"></div>
    <p><a href="${MB_SRC.edge}">Edge connector reference</a></p></section>
  <section class="band soft"><div class="two"><div><h2>Blocks you will use</h2><ul class="list" style="margin-top:12px">${MB_BLOCKS.use.map(([i, t]) => `<li><a href="${TO}block-${i}">${block(i).name}</a><br>${t}</li>`).join('')}</ul></div>
    <div><h2>Before you write code</h2><ul class="list" style="margin-top:12px">${MB_NOTES.map(([t, b, i]) => `<li><h3>${t}</h3><p style="margin:6px 0">${b}</p><a href="${TO}block-${i}">${block(i).name}</a></li>`).join('')}</ul>
      <h2 style="margin-top:26px">Not usable here</h2><ul class="list" style="margin-top:12px">${MB_BLOCKS.not.map(([i, t]) => `<li><a href="${TO}block-${i}">${block(i).name}</a><br>${t}</li>`).join('')}<li>${spare.map(mbPin).join(', ')}<br>These ${spare.length} GPIOs are not connected to anything.</li></ul></div></div></section>
  <section class="band"><h2>What the chip draws on this board</h2><p>Typical chip current at 3 V with the DC/DC converter off. LEDs, sensors and the interface MCU come on top.</p>
    <div class="ladder">${MB_CURRENTS.map(([n, v]) => `<div class="act"><span>${n}</span><span><i style="width:${v / 16700 * 100}%"></i></span><b>${amp(v)}</b></div>`).join('')}</div>
    <p>Sleep currents and a battery estimate are under <a href="${TO}memory">Memory, clocks, power</a>. That estimate assumes the DC/DC converter is on.</p>
    <p class="dim">Wiring from the <a href="${MB_SRC.hw}">V2.2.1 schematic</a> and the <a href="${MB_SRC.map}">micro:bit pin map</a>. The V2.00 board has the same nRF52833 pin map but a different interface MCU.</p></section>`;
  const svg = $('#mb'), box = $('#mbbox'); svg.innerHTML = boardSvg();
  const links = l => l.length ? `<p>Blocks: ${l.map(i => `<a href="${TO}block-${i}">${block(i).name}</a>`).join(', ')}</p>` : '';
  const show = () => {
    let h, code = '';
    if (mbSel === 'led') {
      const [y, x] = mbLed, r = MB_ROWS[y], c = MB_COLS[x], P = p => `NRF_${p.slice(0, 2)}`, N = p => +p.slice(3);
      h = `<h2>LED ${y + 1}, ${x + 1}</h2><p>Row ${y + 1} is ${mbPin(r)}, column ${x + 1} is ${mbPin(c)}. The LED lights when its row is high and its column is low.</p>`;
      code = `${P(r)}->OUTSET = 1UL << ${N(r)};    // row ${y + 1} high\n${P(c)}->OUTCLR = 1UL << ${N(c)};    // column ${x + 1} low\n${P(r)}->DIRSET = 1UL << ${N(r)};\n${P(c)}->DIRSET = 1UL << ${N(c)};`;
      h += `${copyBox('mbcode')}<p>This lights one LED after a reset. To show a picture, light one row at a time and move to the next row from a timer interrupt, fast enough that the eye sees all five.</p>${links(['gpio', 'timer', 'pwm'])}`;
    } else if (MB_PARTS[mbSel]) {
      const p = MB_PARTS[mbSel]; code = p.c;
      h = `<h2>${p.n}</h2><p>${p.b}</p>${p.pins.length ? `<p>Chip pins: ${p.pins.map(mbPin).join(', ')}</p>` : ''}${copyBox('mbcode')}${p.note ? `<p>${p.note}</p>` : ''}${links(p.blocks)}`;
    } else {
      const [n, p, u, t] = MB_EDGE.find(e => e[0] === mbSel), a = (GPIO_FN[p] || []).find(f => f[0] === 'analog');
      const nfc = n === 'P8' || n === 'P9'; code = nfc ? `// once, then reset the chip\nNRF_NVMC->CONFIG = 1;               // allow writes\nwhile (!NRF_NVMC->READY) {}\nNRF_UICR->NFCPINS = 0xFFFFFFFE;     // pins become GPIO\nwhile (!NRF_NVMC->READY) {}\nNRF_NVMC->CONFIG = 0;` : `NRF_${p.slice(0, 2)}->DIRSET = 1UL << ${+p.slice(3)};\nNRF_${p.slice(0, 2)}->OUTSET = 1UL << ${+p.slice(3)};    // ${n} high`;
      h = `<h2>Edge ${n}</h2><p>Chip pin ${mbPin(p)}${a ? `, analog input ${a[1]}` : ''}. ${t}</p>${PACKAGES.aqfn.lf.includes(p) ? '<p class="warn"><b>Slow signals only.</b> Nordic recommends signals up to about 10 kHz on this chip pin.</p>' : ''}${u === 'free' || nfc ? copyBox('mbcode') : ''}${links(n === 'P19' || n === 'P20' ? ['twim'] : /P1[345]/.test(n) ? ['spim', 'gpio'] : ['gpio'])}`;
    }
    box.innerHTML = h; if ($('#mbcode')) $('#mbcode').textContent = code;
    $$('[data-part],[data-edge]', main).forEach(e => { const on = (e.dataset.part || e.dataset.edge) === mbSel; e.classList.toggle('sel', on); e.setAttribute('aria-pressed', on); });
    $$('.led', svg).forEach(e => { const on = mbSel === 'led' && e.dataset.led === mbLed.join(); e.classList.toggle('on', on); e.setAttribute('aria-pressed', on); });
  };
  const table = () => {
    $$('[data-use]').forEach(b => b.setAttribute('aria-pressed', b.dataset.use === mbUse));
    const ana = p => (GPIO_FN[p] || []).find(f => f[0] === 'analog')?.[1] || '';
    $('#mbedge').innerHTML = `<table><thead><tr><th>Edge</th><th>Chip pin</th><th>Analog</th><th>On this board</th></tr></thead><tbody>${MB_EDGE.filter(e => e[1] && (mbUse === 'all' || (mbUse === 'ana' ? ana(e[1]) : e[2] === mbUse))).sort((a, b) => a[0].slice(1) - b[0].slice(1)).map(([n, p, , t]) => `<tr><td><b>${n}</b></td><td>${mbPin(p)}</td><td>${ana(p)}</td><td>${t}${PACKAGES.aqfn.lf.includes(p) ? ' Slow signals only.' : ''}</td></tr>`).join('')}</tbody></table>`;
  };
  const pick = e => {
    const t = e.target.closest('[data-part],[data-edge],[data-led],[data-use]'); if (!t) return;
    if (t.dataset.use) { mbUse = t.dataset.use; table(); return; }
    e.preventDefault();
    if (t.dataset.led) { mbSel = 'led'; mbLed = t.dataset.led.split(',').map(Number); } else mbSel = t.dataset.part || t.dataset.edge;
    show(); if (innerWidth <= 900) box.scrollIntoView({ block: 'nearest' });
  };
  $$('section', main).forEach(s => s.addEventListener('click', pick));
  svg.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') pick(e); });
  show(); table();
}

/* ---------- Ratings ---------- */
function ratings() {
  main.innerHTML = `<section class="band board"><h1>Ratings</h1><p>What the chip needs to run, and what will damage it.</p></section><section class="band"><div class="two">${RATINGS.map(t => `<div><h2>${t.t}</h2><div class="scroll" style="margin:12px 0"><table><thead><tr>${t.h.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${t.r.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p>${src(t.page, 'Source')}</p></div>`).join('')}</div></section>`;
}

/* ---------- Routing ---------- */
/* The page of another chip that matches this one, for the chip switch. */
const same = (c, h, ch) => {
  const m = h.match(/^block-(.+)$/);
  if (m) return c.BLOCKS.some(b => b.id === m[1]) ? h : 'blocks';
  return ch === 'microbit' ? 'inside' : ch;
};
function route(h) {
  h = h.slice(C.prefix.length); let ch = h, m;
  if (m = h.match(/^block-(.+)$/)) { if (block(m[1])) { ch = 'blocks'; blockPage(m[1], wantReg); } else { ch = 'blocks'; blocks(); } }
  else if (m = h.match(/^pin-p(\d)-(\d\d)$/)) { const p = `P${m[1]}.${m[2]}`; ch = 'pins'; if (ALL_GPIO.includes(p)) selPin = p; pins(); }
  else if (m = h.match(/^gotcha-(.+)$/)) { ch = 'gotchas'; gotchas(m[1]); }
  else if (m = h.match(/^blocks-(.+)$/)) { ch = 'blocks'; if (FAMILIES[m[1]]) fam = m[1]; blocks(); }
  else if (h === 'pins') pins(); else if (h === 'blocks') { fam = 'all'; blocks(); } else if (h === 'gotchas') gotchas(); else if (h === 'memory') memory(); else if (h === 'ratings') ratings(); else if (h === 'microbit' && isMb) microbit();
  else { ch = 'inside'; inside(); }
  $('.board', main).insertAdjacentHTML('afterbegin', `<div class="row chips" role="navigation" aria-label="Chip">${CHIPS.map(c => `<a class="pill" href="#${c.prefix}${same(c, h, ch)}"${c === C ? ' aria-current="page"' : ''}>${c.name}</a>`).join('')}</div>`);
  const jump = wantReg?.reg || /^gotcha-/.test(h); wantReg = null; nav(ch); if (!jump) scrollTo(0, 0);
}
const INDEX = [
  ...ALL_GPIO.map(p => ({ t: p, s: 'Pin' + (GPIO_FN[p] ? ', ' + GPIO_FN[p].map(f => f[1]).join(', ') : '') + (isMb && MB_PINS[p] ? '. micro:bit V2: ' + MB_PINS[p] : ''), h: TO + pinId(p), w: 0 })),
  ...BLOCKS.map(b => ({ t: b.name, s: `${b.chip}. ${b.sum}`, h: `${TO}block-${b.id}`, w: 1 })),
  ...GOTCHAS.map(g => ({ t: g.t, s: 'Gotcha', h: `${TO}gotcha-${g.id}`, w: 2 })),
  ...BLOCKS.flatMap(b => b.regs.flatMap(k => REGS[k].map(r => ({ t: `${k}->${r.n}`, s: r.t, h: `${TO}block-${b.id}`, r: `${k}|${r.n}`, w: 3 }))))
];
const owns = h => h.startsWith(C.prefix) && (h = h.slice(C.prefix.length), CHAPTERS.some(c => c[0] === h) || /^(block|blocks|pin|gotcha)-/.test(h));
return { C, owns, route, INDEX, studied: () => studied.size };
}

SHEETS.push(...CHIPS.map(sheet));
const sheetFor = h => SHEETS.find(s => s.owns(h));
document.addEventListener('click', e => {
  const r = e.target.closest('[data-reg]');
  if (r) { const [i, g] = r.dataset.reg.split('|'), at = location.hash.slice(1); wantReg = { inst: i, reg: g }; if (r.getAttribute('href') === '#' + at) { e.preventDefault(); sheetFor(at).route(at); } }
  if (e.target.id === 'skip') { e.preventDefault(); main.focus(); }
});

/* ---------- Search ---------- */
/* Searches one chip at a time: the one named in the search, or else the one on the page. */
const COMMON = [
  ...LESSONS.map((l, i) => ({ t: l.t, s: `Lesson ${i + 1}. ${l.s}`, h: `#lesson-${i + 1}`, w: 2 })),
  ...CHIPS.map(c => ({ t: `${c.name} datasheet`, s: 'Blocks, pins, registers, memory, ratings', h: `#${c.prefix}inside`, w: 0 })),
  { t: 'Pinout', s: 'Labelled micro:bit V2, pin picker, functions and traps', h: '#pinout', w: 0 },
  ...window.DK.search,
  { t: 'micro:bit V2', s: 'Board, LED matrix, edge connector, starter code', h: '#microbit', w: 0 }
];
const q = $('#q'), hits = $('#hits'); let act = -1;
const close = () => { hits.hidden = true; q.setAttribute('aria-expanded', false); act = -1; };
const chipOf = h => sheetFor(h) || SHEETS.find(s => window.DK.owns(h) && window.DK.kitOf(h) === s.C.kit?.[0]) || SHEETS[0];
const find = () => {
  const all = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean); if (!all.length) return close();
  const isName = k => /^(nrf)?52\d{3}$/.test(k) && SHEETS.find(s => k.endsWith(s.C.id.slice(3)));
  const named = all.map(isName).find(Boolean), S = named || chipOf(location.hash.slice(1)), w = all.filter(k => !isName(k));
  const rank = (list, w) => list.map(x => { const t = x.t.toLowerCase(), a = t + ' ' + x.s.toLowerCase(); if (!w.every(k => a.includes(k))) return null; return { x, r: (t.startsWith(w[0]) ? 0 : w.every(k => t.includes(k)) ? 4 : 8) + x.w }; }).filter(Boolean);
  const l = [...rank(COMMON, all), ...(w.length ? rank(S.INDEX, w) : [])].sort((a, b) => a.r - b.r).slice(0, 30);
  hits.innerHTML = (l.map(({ x }) => `<a role="option" href="${x.h}"${x.r ? ` data-reg="${x.r}"` : ''}>${esc(x.t)}<small>${esc(x.s)}</small></a>`).join('') || '<p>Nothing found. Try a pin such as P0.13, a register such as PIN_CNF or a topic such as timers.</p>')
    + `<p class="hint">Pins, blocks and registers are from the ${S.C.name}. For another chip, add its number, such as ${CHIPS.find(c => c !== S.C).id.slice(3)}.</p>`;
  hits.hidden = false; q.setAttribute('aria-expanded', true); act = -1;
};
q.addEventListener('input', find); q.addEventListener('focus', find);
q.addEventListener('keydown', e => {
  const l = $$('a', hits); if (e.key === 'Escape') return close();
  if (e.key === 'Enter' && l.length && !hits.hidden) { e.preventDefault(); l[Math.max(act, 0)].click(); }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); act = (act + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length; l.forEach((a, i) => a.classList.toggle('on', i === act)); l[act]?.scrollIntoView({ block: 'nearest' }); }
});
hits.addEventListener('click', e => { if (e.target.closest('a')) { q.value = ''; setTimeout(close); } });
document.addEventListener('click', e => { if (!e.target.closest('.find')) close(); });
document.addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); q.focus(); } });

window.Datasheet = { owns: h => !!sheetFor(h), route: h => sheetFor(h).route(h), chip: h => sheetFor(h)?.C, studied: () => SHEETS[0].studied(), count: CHIPS[0].BLOCKS.length };
}
