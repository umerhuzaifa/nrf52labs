{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const L = window.LESSONS, N = L.length, KEY = 'nrf52833-lessons', main = $('#main');

/* ---------- progress ---------- */
/* per lesson: q = [tries, solved] for each question, c = challenge solved, m = misses, b = tried on a board, best = best score */
const blank = () => ({ q: [[0, 0], [0, 0], [0, 0]], c: 0, m: 0, b: 0, best: 0 });
const int = (v, max) => Math.max(0, Math.min(max, Math.floor(+v) || 0));
const clean = x => { const o = { reset: int(x?.reset, 1e14), l: {} }; for (let i = 1; i <= N; i++) { const s = x?.l?.[i]; if (!s) continue; const n = blank(); n.q = n.q.map((_, k) => { const a = String(s.q?.[k] ?? '0,0').split(','); return [int(a[0], 2), int(a[1], 1)]; }); n.c = int(s.c, 1); n.m = int(s.m, 99); n.b = int(s.b, 1); n.best = int(s.best, 100); o.l[i] = n; } return o; };
const pack = p => { const o = { reset: p.reset, l: {} }; for (const i in p.l) if (p.l[i].best || p.l[i].m || p.l[i].q.some(a => a[0])) o.l[i] = { ...p.l[i], q: p.l[i].q.map(a => a.join(',')) }; return o; };
const qPts = ([t, ok]) => ok ? (t <= 1 ? 20 : 10) : 0, cPts = s => s.c ? Math.max(15, 30 - 5 * s.m) : 0;
const now = s => s.q.reduce((a, b) => a + qPts(b), 0) + cPts(s) + (s.b ? 10 : 0);
const stars = n => n >= 95 ? 3 : n >= 75 ? 2 : n >= 50 ? 1 : 0;
const starTxt = n => `<span class="stars" role="img" aria-label="${stars(n)} of 3 stars">${'★'.repeat(stars(n))}<i>${'★'.repeat(3 - stars(n))}</i></span>`;
const merge = (a, b) => { if (a.reset !== b.reset) return a.reset > b.reset ? a : b; const o = { reset: a.reset, l: { ...a.l } }; for (const i in b.l) { const x = a.l[i], y = b.l[i]; o.l[i] = !x ? y : { ...(now(y) > now(x) ? y : x), best: Math.max(x.best, y.best) }; } return o; };
let P = clean(null), stored = 'here';
try { P = clean(JSON.parse(localStorage.getItem(KEY))); } catch {}
const get = i => P.l[i] ||= blank(), best = i => P.l[i]?.best || 0;
const total = () => { let t = 0; for (let i = 1; i <= N; i++) t += best(i); return t; };
let doc = null, busy = false, dirty = false;
const push = async () => { if (!doc) return; if (busy) { dirty = true; return; } busy = true; dirty = false; try { await doc.set(pack(P)); stored = 'account'; } catch { stored = 'fail'; } busy = false; note(); if (dirty) push(); };
const save = () => { for (const i in P.l) P.l[i].best = Math.max(P.l[i].best, now(P.l[i])); try { localStorage.setItem(KEY, JSON.stringify(pack(P))); } catch {} push(); head(); };
const note = () => { const e = $('#where'); if (e) e.textContent = stored === 'account' ? 'Your scores are saved to your account for this site, so you can continue on another device.' : stored === 'fail' ? 'Your scores are saved in this browser. Saving to your account did not work.' : 'Your scores are saved in this browser.'; };
/* On claude.ai the page can also keep scores in the reader's account. Anywhere else window.claude is missing and scores stay in localStorage. */
(async () => { try {
  const [db, user] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]); if (!db || !user) return;
  const id = await user.id(); if (!id) return; const d = db.doc(`data/users/${id}/progress`);
  const snap = await d.get(); if (!snap.exists && snap.metadata?.fromCache) return;
  const was = JSON.stringify(pack(P)), theirs = snap.exists ? clean(snap.data()) : clean(null); P = merge(P, theirs);
  doc = snap.metadata?.fromCache ? null : d; if (doc) stored = 'account';
  try { localStorage.setItem(KEY, JSON.stringify(pack(P))); } catch {}
  if (doc && JSON.stringify(pack(P)) !== JSON.stringify(pack(theirs))) push();
  head(); note(); if (JSON.stringify(pack(P)) !== was) { const h = location.hash.slice(1); if (num(h)) score(num(h)); else if (owns(h)) pages[h](); else window.Site?.redraw(); }
} catch {} })();

/* ---------- shared pieces ---------- */
let cur = '';
const head = () => window.Site?.menu();
const codeBox = (id, t) => `<div class="code"><button data-copy="${id}">Copy</button><pre id="${id}" tabindex="0">${esc(t)}</pre></div>`;
document.addEventListener('click', async e => { const b = e.target.closest('[data-copy]'); if (!b) return; const p = $('#' + b.dataset.copy); try { await navigator.clipboard.writeText(p.textContent); b.textContent = 'Copied'; } catch { getSelection().selectAllChildren(p); b.textContent = 'Selected'; } setTimeout(() => b.textContent = 'Copy', 1600); });
const bar = (n, max = 100) => `<div class="meter"><i style="width:${n / max * 100}%"></i></div>`;
const list = () => `<ol class="course">${L.map((l, i) => { const n = best(i + 1); return `<li><a href="#lesson-${i + 1}"><span class="no">${i + 1}</span><span class="tx"><b>${l.t}</b><small>${l.s}</small></span><span class="sc">${n ? `${starTxt(n)}<b>${n}</b>` : '<small>Not started</small>'}</span></a></li>`; }).join('')}</ol>`;
const next = () => { for (let i = 1; i <= N; i++) if (!best(i)) return i; let k = 1; for (let i = 1; i <= N; i++) if (best(i) < best(k)) k = i; return k; };
const chain = c => `<ol class="chain">${c.map(([a, b, k, id]) => `<li class="${k}">${id ? `<a href="#block-${id}"><b>${a}</b><span>${b}</span></a>` : `<div><b>${a}</b><span>${b}</span></div>`}</li>`).join('')}</ol>`;

/* ---------- parts of the front page ---------- */
let tr = 0;
const trace = () => {
  const T = window.TRACE, R = T.routes[tr], C = ([x, y]) => [72 + x * 189, 48 + y * 86]; let s = '<rect x="168" y="4" width="564" height="340" rx="10" class="die2"/>';
  let d = ''; R.p.forEach((k, i) => { const [x, y] = C(T.nodes[k]); if (!i) { d = `M${x} ${y}`; return; } const [a, b] = C(T.nodes[R.p[i - 1]]); d += a === x ? `L${x} ${y}` : `C${(a + x) / 2} ${b} ${(a + x) / 2} ${y} ${x} ${y}`; });
  s += `<path d="${d}" class="sig flow"/>`;
  for (const k in T.nodes) { const n = T.nodes[k], [x, y] = C(n), i = R.p.indexOf(k), out = n[0] === 0 || n[0] === 4; s += `<g class="nd2 ${out ? 'ext' : ''} ${i >= 0 ? 'on' : ''}"><rect x="${x - 66}" y="${y - 27}" width="132" height="54" rx="6"/><text x="${x}" y="${out ? y + 6 : y - 2}">${n[2]}</text>${out ? '' : `<text x="${x}" y="${y + 17}" class="sm">${n[3]}</text>`}</g>`; }
  $('#trace').innerHTML = `<svg viewBox="0 0 900 352" role="img" aria-label="Signal path: ${R.p.map(k => T.nodes[k][2]).join(', ')}">${s}</svg>`;
  $('#tracesay').innerHTML = `<b>${R.p.map(k => T.nodes[k][2]).join(' to ')}.</b> ${R.s}`;
  $$('#routes button').forEach((b, i) => b.setAttribute('aria-pressed', i === tr));
};
const about = () => `<section class="band board"><h2>The nRF52833 in numbers</h2><dl class="stats"><div><dt>Arm Cortex-M4 CPU with floating point</dt><dd>64 MHz</dd></div><div><dt>Flash for your program</dt><dd>512 kB</dd></div><div><dt>RAM for your data</dt><dd>128 kB</dd></div><div><dt>Highest radio output power</dt><dd>+8 dBm</dd></div><div><dt>Asleep, RTC on, all RAM kept*</dt><dd>2.6 µA</dd></div><div><dt>Operating temperature</dt><dd>−40 to 105 °C</dd></div></dl><p class="dim">* At 3 V, running from the chip’s built-in linear regulator, as on the micro:bit. Other parts of a board add to this.</p></section>
  <section class="band soft"><div class="two"><div><h2>What it is good at</h2><ul class="facts"><li><b>Radio.</b> Bluetooth LE with direction finding, Bluetooth mesh, Thread, Zigbee, NFC and simple Nordic protocols share the same chip.</li><li><b>Low power.</b> It sleeps at a few microamps, so a small battery can last for months or years.</li><li><b>Working on its own.</b> EasyDMA and PPI let peripherals run while the CPU sleeps.</li><li><b>Heat.</b> It is rated to 105 °C, which suits lamps and industrial equipment.</li></ul></div>
    <div><h2>Where it is used</h2><ul class="facts"><li>Professional lighting</li><li>Asset tracking and indoor positioning</li><li>Wearables and smart home devices</li><li>Teaching, through the micro:bit V2</li></ul><p>It is not made for heavy work. It has no Wi-Fi, no video output and far less memory than a phone or a Raspberry Pi.</p></div></div></section>
  <section class="band"><h2>How it compares with its relatives</h2><p>Code moves easily between these four chips, because they share most of their peripherals.</p><div class="scroll" tabindex="0" role="group" aria-label="Family comparison, scrolls sideways"><table class="fam">${window.FAMILY.map((r, i) => `<tr>${r.map((c, j) => i && j ? `<td${j === 3 ? ' class="me"' : ''}>${c}</td>` : `<th scope="${i ? 'row' : 'col'}"${j === 3 ? ' class="me"' : ''}>${c}</th>`).join('')}</tr>`).join('')}</table></div></section>
  <section class="band soft"><h2>Ways to program it</h2><div class="two"><div><h3>Easier</h3><ul class="facts"><li><b>MakeCode or MicroPython</b> on the micro:bit. You are running in minutes, but the registers are hidden.</li><li><b>Arduino</b> with a community nRF52 core.</li></ul></div><div><h3>Closer to the chip</h3><ul class="facts"><li><b>nRF Connect SDK</b>, Nordic’s own kit based on Zephyr. Use it for products and for Bluetooth.</li><li><b>Bare metal C</b>, used here. You write to the registers yourself, so you see how everything works.</li></ul></div></div></section>`;
const tracer = () => { $('#routes').innerHTML = window.TRACE.routes.map((r, i) => `<button class="pill" data-r="${i}">${r.t}</button>`).join(''); $('#routes').onclick = e => { const b = e.target.closest('[data-r]'); if (b) { tr = +b.dataset.r; trace(); } }; trace(); };

/* ---------- lesson ---------- */
const score = i => {
  const s = get(i), n = now(s), e = $('#score'); if (!e) return;
  e.innerHTML = `<div class="big3"><b>${n}</b><span>of 100</span>${starTxt(n)}</div>${bar(n)}<ul><li><span>Challenge</span><b>${cPts(s)} / 30</b></li><li><span>Questions</span><b>${s.q.reduce((a, b) => a + qPts(b), 0)} / 60</b></li><li><span>On your board</span><b>${s.b ? 10 : 0} / 10</b></li></ul>${s.best > n ? `<p class="dim">Your best is ${s.best}.</p>` : ''}${n || s.m || s.q.some(a => a[0]) ? '<button class="pill" id="again">Try this lesson again</button>' : ''}`;
  const a = $('#again'); if (a) a.onclick = () => { P.l[i] = { ...blank(), best: s.best }; save(); lesson(i); $('#sim').scrollIntoView(); };
};
const quiz = i => {
  const s = get(i);
  $('#quiz').innerHTML = L[i - 1].quiz.map(([t, o, a, why], k) => { const [tries, ok] = s.q[k], over = ok || tries >= 2; return `<fieldset data-k="${k}"><legend>${esc(t)}</legend><div class="opts">${o.map((x, j) => `<button data-j="${j}"${over ? ' disabled' : ''} class="${over && j === a ? 'right' : ''}">${esc(x)}${over && j === a ? ' <span>correct answer</span>' : ''}</button>`).join('')}</div><p class="fb" aria-live="polite">${over ? `<b>${ok ? `Right, ${qPts(s.q[k])} points.` : 'No points this time.'}</b> ${esc(why)}` : tries ? 'Not that one. One more try for 10 points.' : ''}</p></fieldset>`; }).join('');
};
const lesson = i => {
  const l = L[i - 1], s = get(i), nn = String(i).padStart(2, '0');
  main.innerHTML = `<section class="band board top"><p class="dim">Lesson ${i} of ${N}</p><h1>${l.t}</h1><p><b>Goal:</b> ${l.goal}</p></section>
  <div class="band cols"><div class="body"><section><h2>How it works</h2>${l.idea.map(p => `<p>${p}</p>`).join('')}${chain(l.chain)}<p class="dim">${l.chain.some(c => c[3]) ? 'Black boxes are inside the chip. Gold names open the datasheet.' : ''}</p></section>
    <section class="sim" id="sim"><h2>Try it</h2><p><b>Challenge:</b> ${l.task}</p><div class="stage">${SIMS[l.sim].html()}</div><p id="simfb" class="fb" role="status">${s.c ? `Solved, ${cPts(s)} points. You can keep playing.` : ''}</p></section>
    <section><h2>The program</h2><p>This is the whole program for the micro:bit V2. ${i === 1 ? 'The <a href="#setup">set-up page</a> shows how to build it.' : `Build it with <code>make LESSON=${nn}</code>. See <a href="#setup">Set up</a>.`}</p>${codeBox('src', window.CODE[i - 1])}</section>
    <section><h2>On your board</h2><ol class="steps">${l.steps.map(x => `<li>${x}</li>`).join('')}</ol><label class="tick"><input type="checkbox" id="brd"${s.b ? ' checked' : ''}> I ran it on a board (10 points)</label></section>
    <section><h2>Questions</h2><p>20 points for the first try, 10 for the second.</p><div id="quiz"></div></section>
    <nav class="pn" aria-label="Lessons">${i > 1 ? `<a href="#lesson-${i - 1}"><small>Previous</small>${L[i - 2].t}</a>` : '<span></span>'}${i < N ? `<a href="#lesson-${i + 1}"><small>Next</small>${L[i].t}</a>` : '<a href="#scores"><small>Finish</small>See your scores</a>'}</nav></div>
    <aside><div id="score" class="card"></div></aside></div>`;
  quiz(i); score(i);
  const own = $('#sim .sub'); if (own) $('#sim').append(own);
  SIMS[l.sim].run($('#sim'), (ok, text, free) => {
    const s = get(i), f = $('#simfb'), had = s.c;
    if (!had && ok) { s.c = 1; save(); } else if (!had && !free) { s.m++; save(); }
    f.className = 'fb ' + (ok ? 'good' : 'bad'); f.textContent = (ok ? (had ? 'Correct again. ' : `Solved, ${cPts(s)} points. `) : '') + text; score(i);
  });
  $('#quiz').onclick = e => { const b = e.target.closest('[data-j]'); if (!b || b.disabled) return; const k = +b.closest('fieldset').dataset.k, s = get(i), a = s.q[k]; if (a[1] || a[0] >= 2) return; a[0]++; if (+b.dataset.j === l.quiz[k][2]) a[1] = 1; const j = b.dataset.j; save(); quiz(i); score(i); const fs = $(`#quiz [data-k="${k}"]`); if (!a[1] && a[0] < 2) { const w = $(`[data-j="${j}"]`, fs); w.classList.add('wrong'); w.disabled = true; } const f = $('.fb', fs); f.tabIndex = -1; f.focus({ preventScroll: true }); };
  $('#brd').onchange = e => { get(i).b = +e.target.checked; save(); score(i); };
};

/* ---------- set up, scores ---------- */
const setup = () => { main.innerHTML = `<section class="band board top"><h1>Set up your computer</h1><p>You need this only to run the programs on a real board. The simulators and questions work without it.</p></section>
  <div class="band narrow"><section><h2>What you need</h2><ul class="facts"><li>A micro:bit V2. Version 1 has a different chip, and these programs will not run on it.</li><li>A USB cable that carries data.</li><li>For lesson 13, a second micro:bit V2.</li></ul></section>
  <section><h2>Install the compiler</h2><p>You need the Arm GCC compiler, <code>make</code> and <code>curl</code>. On Ubuntu, Debian or Windows with WSL:</p>${codeBox('inst', 'sudo apt install gcc-arm-none-eabi libnewlib-arm-none-eabi make curl')}<p>On a Mac, with Homebrew:</p>${codeBox('brew', 'brew install --cask gcc-arm-embedded')}</section>
  <section><h2>Make the project folder</h2><p>Create a folder with a <code>src</code> folder inside. Save each program as <code>src/lesson01.c</code>, <code>src/lesson02.c</code> and so on. Save this as <code>Makefile</code> in the main folder:</p>${codeBox('mk', window.MAKEFILE)}<p>The first build downloads Nordic’s register definitions and Arm’s CMSIS headers from GitHub.</p></section>
  <section><h2>Build and flash</h2>${codeBox('bld', 'make LESSON=01')}<p>Plug in the micro:bit. It shows up as a drive called MICROBIT. Copy <code>lesson01.hex</code> onto it. The board restarts and runs your program.</p><p>This replaces the program that is on the board now. To go back, copy any MakeCode or MicroPython hex file onto the drive.</p></section>
  <section><h2>If something goes wrong</h2><ul class="facts"><li><b>No MICROBIT drive.</b> Try another cable. Some only charge.</li><li><b>A FAIL.TXT file appears.</b> Open it. It says why the copy failed.</li><li><b>The linker warns that _close, _read, _lseek or _write “will always fail”.</b> You can ignore this. The programs do not use files.</li><li><b>Nothing happens.</b> Press the reset button on the back once.</li></ul></section></div>`; };
const lessons = () => { main.innerHTML = `<section class="band board top"><h1>Lessons</h1><p>Take them in order the first time. Each one has a diagram, a simulator with a challenge, a C program for the micro:bit V2 and three questions. You can do everything except the board step without hardware.</p></section><section class="band">${list()}</section>`; };
const scores = () => {
  const t = total(), st = L.reduce((a, _, i) => a + stars(best(i + 1)), 0), done = L.filter((_, i) => best(i + 1) >= 50).length;
  main.innerHTML = `<section class="band board top"><h1>${t.toLocaleString('en-US')} of ${(N * 100).toLocaleString('en-US')} points</h1><p>${st} of ${N * 3} stars, and ${done} of ${N} lessons at 50 points or more.</p>${bar(t, N * 100)}</section>
  <section class="band"><h2>By lesson</h2><ul class="tally">${L.map((l, i) => { const n = best(i + 1); return `<li><a href="#lesson-${i + 1}">${i + 1}. ${l.t}</a>${bar(n)}<b>${n}</b>${starTxt(n)}</li>`; }).join('')}</ul></section>
  <section class="band soft"><div class="two"><div><h2>How points work</h2><ul class="facts"><li>Challenge: 30 points, minus 5 for each wrong check, but never less than 15.</li><li>Three questions: 20 points for the first try, 10 for the second.</li><li>Running the program on a board: 10 points, on your word.</li><li>Stars come at 50, 75 and 95 points. Without a board you can reach 90 points and two stars.</li><li>If you repeat a lesson, your best score counts.</li></ul></div><div><h2>Your data</h2><p id="where"></p><div id="rs"><button class="pill" id="wipe">Reset all scores</button></div></div></div></section>`;
  note();
  $('#wipe').onclick = () => { $('#rs').innerHTML = '<p>This deletes all your points and stars. You cannot undo it.</p><div class="row"><button class="btn red" id="yes">Delete my scores</button><button class="pill" id="no">Keep them</button></div>'; $('#no').focus(); $('#no').onclick = scores; $('#yes').onclick = () => { P = clean(null); P.reset = Date.now(); save(); scores(); }; };
};

/* ---------- routes ---------- */
const pages = { lessons, setup, scores }, num = h => { const m = h.match(/^lesson-(\d+)$/); return m && +m[1] >= 1 && +m[1] <= N ? +m[1] : 0; };
const owns = h => !!(num(h) || Object.hasOwn(pages, h));
const route = h => { cur = h; num(h) ? lesson(num(h)) : pages[h](); };
window.Course = { owns, route, total, best, next, about, tracer, list: L, count: N };
}
