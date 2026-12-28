/* One simulator per lesson. Each has html() and run(root, done); done(ok, text) reports a checked answer.
   Practice moves are free. Only the Check button counts as an attempt. */
window.SIMS = (() => {
  const hex = v => '0x' + (v >>> 0).toString(16).toUpperCase().padStart(8, '0');
  const sel = (id, label, opts, v) => `<label>${label}<select id="${id}">${opts.map(o => { const [a, b] = Array.isArray(o) ? o : [o, o]; return `<option value="${a}"${String(a) === String(v) ? ' selected' : ''}>${b}</option>`; }).join('')}</select></label>`;
  const rng = (id, label, min, max, step, v) => `<label><span>${label}</span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${v}"></label>`;
  const num = (id, label, v, min, max) => `<label>${label}<input type="number" inputmode="numeric" id="${id}" value="${v}" min="${min}" max="${max}"></label>`;
  const check = (t = 'Check my answer') => `<button class="btn" id="chk">${t}</button>`;
  const q = (r, s) => r.querySelector(s), qa = (r, s) => [...r.querySelectorAll(s)];
  const on = (r, ids, fn) => ids.split(' ').forEach(i => q(r, '#' + i).addEventListener('input', fn));
  const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  const fmt = (n, d = 2) => (+n.toFixed(d)).toLocaleString('en-US', { maximumFractionDigits: d });
  const svg = (w, h, inner, label) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${inner}</svg>`;
  const S = {};

  S.reg = { html: () => `<p class="lab">Value to write. Select bits to build it.</p><div class="bits" id="val"></div>
      <div class="form">${sel('op', 'Where to write it', [['out', 'OUT = value'], ['or', 'OUT |= value'], ['set', 'OUTSET = value'], ['clr', 'OUTCLR = value']])}</div>
      <pre id="line"></pre><div class="row"><button class="btn alt" id="wr">Write</button><button class="pill" id="rst">Start again</button></div>
      <p class="lab">Port 0 output pins now: <b class="mono" id="now"></b></p><div class="bits out" id="outb"></div>${check()}`,
    run(r, done) {
      let v = 0, o = 8;
      const cells = (id, tag) => { q(r, id).innerHTML = Array.from({ length: 32 }, (_, i) => 31 - i).map(b => `<${tag} data-b="${b}"${tag === 'button' ? ` aria-pressed="false" aria-label="Bit ${b}"` : ''}>${b}</${tag}>`).join(''); };
      cells('#val', 'button'); cells('#outb', 'span');
      const draw = () => {
        qa(r, '#val button').forEach(b => b.setAttribute('aria-pressed', !!(v >>> b.dataset.b & 1)));
        qa(r, '#outb span').forEach(b => b.classList.toggle('on', !!(o >>> b.dataset.b & 1)));
        q(r, '#now').textContent = hex(o);
        q(r, '#line').textContent = { out: 'NRF_P0->OUT = ', or: 'NRF_P0->OUT |= ', set: 'NRF_P0->OUTSET = ', clr: 'NRF_P0->OUTCLR = ' }[q(r, '#op').value] + hex(v) + ';';
      };
      q(r, '#val').onclick = e => { const b = e.target.dataset.b; if (b !== undefined) { v = (v ^ (1 << b)) >>> 0; draw(); } };
      on(r, 'op', draw);
      q(r, '#wr').onclick = () => { const k = q(r, '#op').value; o = (k === 'out' ? v : k === 'clr' ? o & ~v : o | v) >>> 0; draw(); };
      q(r, '#rst').onclick = () => { v = 0; o = 8; draw(); };
      q(r, '#chk').onclick = () => done(o === 0x208000, o === 0x208000 ? 'OUT is 0x00208000. Pins 15 and 21 are on.' : o & 8 ? 'Pin 3 is still on. OUTCLR can switch off one pin.' : `OUT is ${hex(o)}. Only bits 15 and 21 should be set.`);
      draw();
    } };

  S.led = { html: () => `<div class="simrow"><div id="mx"></div><div><p class="lab">Rows. Select a pin to switch it between high and low.</p><div class="pins" id="rw"></div><p class="lab gap">Columns</p><div class="pins" id="cl"></div></div></div>${check()}`,
    run(r, done) {
      const RP = ['P0.21', 'P0.22', 'P0.15', 'P0.24', 'P0.19'], CP = ['P0.28', 'P0.11', 'P0.31', 'P1.05', 'P0.30'], R = [0, 0, 0, 0, 0], C = [0, 0, 0, 0, 0];
      const lit = (a, b) => R[a] && !C[b];
      const draw = () => {
        const f = document.activeElement?.dataset?.p;
        [['#rw', RP, R, 'r'], ['#cl', CP, C, 'c']].forEach(([id, n, a, k]) => q(r, id).innerHTML = n.map((p, i) => `<button data-p="${k}${i}" aria-pressed="${!!a[i]}"><b>${k === 'r' ? 'Row' : 'Col'} ${i + 1}</b><span>${p}</span><i>${a[i] ? 'high' : 'low'}</i></button>`).join(''));
        let s = '';
        for (let i = 0; i < 5; i++) s += `<path d="M40 ${50 + i * 50}H290" class="w ${R[i] ? 'hi' : ''}"/><text x="18" y="${55 + i * 50}">${i + 1}</text><path d="M${65 + i * 50} 30V275" class="w ${C[i] ? 'hi' : ''}"/><text x="${65 + i * 50}" y="20">${i + 1}</text>`;
        for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) s += `<circle cx="${65 + j * 50}" cy="${50 + i * 50}" r="14" class="lamp ${lit(i, j) ? 'on' : ''}"/>`;
        q(r, '#mx').innerHTML = svg(310, 285, s, 'LED matrix. Bright wires are high.');
        if (f) q(r, `[data-p=${f}]`)?.focus();
      };
      r.addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (!b) return; const a = b.dataset.p[0] === 'r' ? R : C, i = b.dataset.p[1]; a[i] ^= 1; draw(); });
      q(r, '#chk').onclick = () => { let n = 0; for (let i = 0; i < 25; i++) if (lit(i / 5 | 0, i % 5)) n++; const ok = n === 1 && lit(1, 3); done(ok, ok ? 'One path only: row 2 high, column 4 low, and every other column high.' : !n ? 'Nothing is lit. A row must be high and a column low.' : lit(1, 3) ? `${n} LEDs are lit. Raise the columns that you do not want.` : 'A different LED is lit. Row 2 must be high and column 4 low.'); };
      draw();
    } };

  S.btn = { html: () => `<div class="simrow"><div id="ckt"></div><div class="stack"><div class="form">${sel('ext', 'External 10 kΩ pull-up', [['1', 'Fitted'], ['0', 'Removed']])}${sel('pull', 'Internal pull', [['0', 'None'], ['1', 'Pull-down'], ['3', 'Pull-up']])}${sel('buf', 'Input buffer', [['1', 'Disconnected'], ['0', 'Connected']])}</div><pre id="line"></pre><button class="btn alt" id="press" aria-pressed="false">Press the button</button><p>IN reads <b class="big mono" id="in"></b> <span id="why" class="dim"></span></p></div></div>${check()}`,
    run(r, done) {
      let down = 0; const g = i => +q(r, '#' + i).value;
      const read = d => { const e = g('ext'), p = g('pull'); if (g('buf')) return ['0', 'The buffer is disconnected, so IN is always 0.']; if (d) return ['0', 'The button pulls the pin to ground.']; if (e && p === 1) return ['?', 'Two resistors fight, and the pin sits between low and high.']; if (e || p === 3) return ['1', 'The resistor pulls the pin high.']; if (p === 1) return ['0', 'The pull-down holds the pin low.']; return ['?', 'The pin floats. It can read anything.']; };
      const draw = () => {
        const e = g('ext'), p = g('pull'), [a, w] = read(down);
        const res = (x, y, on) => `<rect x="${x - 9}" y="${y}" width="18" height="44" class="res ${on ? '' : 'off'}"/>`;
        q(r, '#ckt').innerHTML = svg(340, 270, `<rect x="190" y="14" width="140" height="242" rx="8" class="die2"/><text x="260" y="246">nRF52833</text>
          <text x="80" y="20">3.3 V</text><path d="M80 28V40M80 84V135" class="w ${e ? 'hi' : 'off'}"/>${res(80, 40, e)}<text x="36" y="66">10 kΩ</text>
          <path d="M80 135H290" class="w ${a === '1' ? 'hi' : ''}"/><rect x="180" y="125" width="20" height="20" class="pad"/><text x="160" y="118">P0.14</text>
          <path d="M226 135V${p === 1 ? 160 : 96}" class="w ${p ? '' : 'off'}"/>${res(226, p === 1 ? 160 : 52, p)}<text x="280" y="${p === 1 ? 188 : 78}">${p === 3 ? 'pull-up' : p === 1 ? 'pull-down' : 'no pull'}</text>
          <path d="M282 122L304 135L282 148Z" class="buf ${g('buf') ? 'off' : ''}"/>
          <path d="M80 135V165M80 ${down ? 165 : 205}V225M62 225H98M70 232H90M76 239H84" class="w"/><path d="M80 165L${down ? '80 205' : '102 200'}" class="w hi"/><circle cx="80" cy="165" r="4" class="dot"/><circle cx="80" cy="205" r="4" class="dot"/><text x="36" y="190">Button</text>`, 'Button circuit connected to pin P0.14');
        q(r, '#line').textContent = `NRF_P0->PIN_CNF[14] = ${'0x' + ((g('buf') << 1) | (p << 2)).toString(16).toUpperCase()};`;
        q(r, '#in').textContent = a; q(r, '#why').textContent = w;
        const b = q(r, '#press'); b.setAttribute('aria-pressed', !!down); b.textContent = down ? 'Release the button' : 'Press the button';
      };
      on(r, 'ext pull buf', draw); q(r, '#press').onclick = () => { down ^= 1; draw(); };
      q(r, '#chk').onclick = () => { const ok = !g('ext') && read(0)[0] === '1' && read(1)[0] === '0'; done(ok, ok ? 'The internal pull-up does the job, so the board needs no resistor.' : g('ext') ? 'Remove the external resistor first.' : g('buf') ? 'The input buffer is still disconnected.' : 'Released must read 1. Look at the pull setting.'); };
      draw();
    } };

  S.timer = { html: () => `<div class="form">${sel('pre', 'PRESCALER', Array.from({ length: 10 }, (_, i) => i), 0)}${num('cc', 'CC[0]', 10000, 1, 4294967295)}${sel('bit', 'BITMODE', [['16', '16 bits'], ['8', '8 bits'], ['24', '24 bits'], ['32', '32 bits']])}</div><div id="g"></div><p id="t" class="read"></p>${check()}`,
    run(r, done) {
      const get = () => { const p = +q(r, '#pre').value, cc = Math.floor(+q(r, '#cc').value) || 0, b = +q(r, '#bit').value; return { p, cc, b, f: 16e6 / 2 ** p, fits: cc > 0 && cc < 2 ** b, ms: cc * 2 ** p / 16e3 }; };
      const draw = () => {
        const { f, fits, ms, cc, b } = get(), n = fits ? Math.min(20, 1000 / ms) : 0, w = 640 / Math.max(n, .01); let d = '', m = '';
        if (n) for (let i = 0; i * w < 640; i++) { const x = 40 + i * w, e = Math.min(1, (640 - i * w) / w); d += `M${x} 130L${x + w * e} ${130 - 90 * e}` + (e === 1 ? 'V130' : ''); if (e === 1) m += `<circle cx="${x + w}" cy="40" r="4" class="ev"/>`; }
        q(r, '#g').innerHTML = svg(700, 165, `<path d="M40 130H680" class="ax"/><path d="M40 40H680" class="ax dash"/><path d="${d || 'M40 130H680'}" class="sig"/>${m}<text x="44" y="28" class="l">CC[0]</text><text x="44" y="155" class="l">0</text><text x="680" y="155" class="r">1 second</text>`, 'Counter value over one second');
        q(r, '#t').innerHTML = `Counts at <b>${f >= 1e6 ? fmt(f / 1e6, 3) + ' MHz' : fmt(f / 1e3, 3) + ' kHz'}</b>. ` + (fits ? `One event every <b>${ms >= 1 ? fmt(ms, 3) + ' ms' : fmt(ms * 1000, 3) + ' µs'}</b>.${ms > 1000 ? ' The first event is beyond this graph.' : 1000 / ms > 20 ? ' The graph shows at most 20 cycles, so it is not to scale here.' : ''}` : `<b>${fmt(cc, 0)}</b> does not fit into ${b} bits. The largest value is ${fmt(2 ** b - 1, 0)}.`);
      };
      on(r, 'pre cc bit', draw);
      q(r, '#chk').onclick = () => { const { fits, ms, b } = get(), ok = fits && Math.abs(ms - 250) < 1e-9; done(ok, ok ? 'Exactly 250 ms. Other pairs of prescaler and compare value work too.' : !fits ? `The compare value does not fit into ${b} bits.` : `This gives ${fmt(ms, 3)} ms. Aim for CC times 2 to the power of PRESCALER = 4,000,000.`); };
      draw();
    } };

  S.irq = { html: () => `<div class="form">${sel('tp', 'Timer priority', [0, 1, 2, 3, 4, 5, 6, 7], 3)}${sel('bp', 'Button priority', [0, 1, 2, 3, 4, 5, 6, 7], 6)}${rng('at', 'Button pressed at <b id="atv"></b>', 0, 12, .5, 10)}</div><div id="g"></div><p id="t" class="read"></p>${check('Run and check')}`,
    run(r, done) {
      const get = () => { const tp = +q(r, '#tp').value, bp = +q(r, '#bp').value, at = +q(r, '#at').value; const during = at > 2 && at < 8, pre = during && bp < tp; let tEnd = 8, tSt = 2, bs = at; if (during) { if (pre) tEnd = 9; else bs = 8; } else if (at < 2 && at + 1 > 2) { if (tp < bp) { bs = at; } else tSt = at + 1, tEnd = tSt + 6; } else if (at === 2 && tp <= bp) bs = 8; else if (at === 2) tSt = 3, tEnd = 9; return { tp, bp, at, during, pre, tSt, tEnd, bs, early: at < 2 && at + 1 > 2 && tp < bp }; };
      const draw = () => {
        const s = get(), X = t => 90 + t * 41, bar = (y, a, b, c) => b > a ? `<rect x="${X(a)}" y="${y}" width="${(b - a) * 41}" height="30" rx="3" class="${c}"/>` : '';
        let t, b, busy;
        if (s.pre) { t = [[2, s.at], [s.at + 1, 9]]; b = [[s.at, s.at + 1]]; } else if (s.early) { t = [[2, 8]]; b = [[s.at, 2], [8, 8 + s.at - 1]]; } else { t = [[s.tSt, s.tEnd]]; b = [[s.bs, s.bs + 1]]; }
        busy = [...t, ...b].sort((x, y) => x[0] - y[0]); let m = '', c = 0; busy.forEach(([x, y]) => { m += bar(110, c, x, 'b0'); c = Math.max(c, y); }); m += bar(110, c, 14, 'b0');
        q(r, '#atv').textContent = s.at + ' ms';
        q(r, '#g').innerHTML = svg(680, 195, `<text x="4" y="40" class="l">Button</text><text x="4" y="85" class="l">Timer</text><text x="4" y="130" class="l">main()</text>${[0, 2, 4, 6, 8, 10, 12, 14].map(i => `<path d="M${X(i)} 14V150" class="ax"/><text x="${X(i)}" y="170">${i}</text>`).join('')}<text x="${X(7)}" y="189">milliseconds</text>${t.map(z => bar(65, ...z, 'b1')).join('')}${b.map(z => bar(20, ...z, 'b2')).join('')}${m}<path d="M${X(s.at)} 6V150" class="mark"/>`, 'Which code runs at each moment');
        q(r, '#t').textContent = s.pre ? 'The button handler cuts in. The timer handler finishes 1 ms later.' : s.during || (s.at === 2 && s.bs === 8) ? `The button handler waits ${fmt(s.bs - s.at, 1)} ms.` : s.early ? 'The timer handler interrupts the button handler.' : 'The button handler starts at once, because the timer handler is not running.';
      };
      on(r, 'tp bp at', draw);
      q(r, '#chk').onclick = () => { const s = get(); done(s.pre, s.pre ? `Priority ${s.bp} beats priority ${s.tp}, so the button handler starts immediately.` : !s.during ? 'Press the button later than 2 ms and before 8 ms.' : s.bp === s.tp ? 'Equal priorities do not interrupt each other.' : 'The button has a higher number, so it is less urgent and waits.'); };
      draw();
    } };

  S.scan = { html: () => `<div class="simrow"><div><p class="lab">Your picture</p><div class="paint" id="pt">${Array.from({ length: 25 }, (_, i) => `<button data-i="${i}" aria-pressed="false" aria-label="Row ${(i / 5 | 0) + 1}, column ${i % 5 + 1}"></button>`).join('')}</div><button class="pill gap" id="hrt">Draw a heart</button></div><div><p class="lab">What the chip shows, slowed down</p><div class="paint show" id="sh">${'<i></i>'.repeat(25)}</div></div></div><div class="form">${rng('ms', 'Time per row: <b id="msv"></b>', .2, 12, .1, 10)}</div><p id="t" class="read"></p>${check()}`,
    run(r, done) {
      const P = Array(25).fill(0); let row = 0; const ms = () => +q(r, '#ms').value;
      const show = () => qa(r, '#sh i').forEach((c, i) => c.classList.toggle('on', !!(P[i] && (still() || (i / 5 | 0) === row))));
      const draw = () => { const f = 1000 / ms() / 5; q(r, '#msv').textContent = fmt(ms(), 1) + ' ms'; q(r, '#t').innerHTML = `<b>${fmt(f, 0)}</b> pictures and <b>${fmt(1000 / ms(), 0)}</b> interrupts per second. ` + (f < 60 ? 'Your eye sees flicker.' : ms() < 1 ? 'It looks steady, but it wakes the CPU more than it needs to.' : 'It looks steady.'); qa(r, '#pt button').forEach((b, i) => b.setAttribute('aria-pressed', !!P[i])); show(); };
      q(r, '#pt').onclick = e => { const i = e.target.dataset.i; if (i !== undefined) { P[i] ^= 1; draw(); } };
      q(r, '#hrt').onclick = () => { [...'0101011111111110111000100'].forEach((c, i) => P[i] = +c); draw(); };
      on(r, 'ms', draw);
      const h = setInterval(() => { if (!r.isConnected) return clearInterval(h); if (still()) return; row = (row + 1) % 5; show(); }, 400);
      q(r, '#chk').onclick = () => { const f = 1000 / ms() / 5, ok = P.some(Boolean) && f >= 60 && ms() >= 1; done(ok, !P.some(Boolean) ? 'Draw something first.' : ok ? `${fmt(f, 0)} pictures per second, with ${fmt(1000 / ms(), 0)} interrupts per second.` : f < 60 ? `${fmt(f, 0)} pictures per second is too slow. Shorten the row time.` : 'More than 1,000 interrupts per second. Lengthen the row time.'); };
      draw();
    } };

  S.pwm = { html: () => `<div class="form">${sel('pre', 'PRESCALER', [0, 1, 2, 3, 4, 5, 6, 7], 4)}${num('top', 'COUNTERTOP', 2000, 3, 32767)}${num('cmp', 'Duty value', 1000, 0, 32767)}</div><div id="g"></div><p id="t" class="read"></p><div class="row"><button class="btn alt" id="play">Play the tone</button>${check()}</div>`,
    run(r, done) {
      const get = () => { const top = Math.floor(+q(r, '#top').value) || 0, c = Math.max(0, Math.floor(+q(r, '#cmp').value) || 0), p = +q(r, '#pre').value; return { good: top >= 3 && top <= 32767, f: 16e6 / 2 ** p / top, d: Math.min(1, c / top) }; };
      const draw = () => {
        const { good, f, d } = get(), n = good ? Math.max(.2, Math.min(24, f / 250)) : 0, w = 640 / (n || 1); let s = 'M40 120';
        if (good) for (let x = 40; x < 680; x += w) { const e = Math.min(680, x + w * d); s += d ? `V40H${e}${d < 1 && e < 680 ? `V120H${Math.min(680, x + w)}` : ''}` : `H${Math.min(680, x + w)}`; }
        q(r, '#g').innerHTML = svg(700, 160, `<path d="M40 120H680" class="ax"/><path d="${s}" class="sig sq"/><text x="34" y="45" class="r">3.3 V</text><text x="34" y="125" class="r">0 V</text><text x="680" y="150" class="r">${good && (f > 6000 || f < 50) ? 'not to scale at this frequency' : '4 ms'}</text>`, 'PWM output');
        q(r, '#t').innerHTML = good ? `<b>${fmt(f, 1)} Hz</b> at <b>${fmt(d * 100, 1)} %</b> duty. An LED would look ${d < .1 ? 'dim' : d < .5 ? 'medium bright' : 'bright'}.` : 'COUNTERTOP must be between 3 and 32,767.';
      };
      on(r, 'pre top cmp', draw);
      q(r, '#play').onclick = () => {
        const { good, f, d } = get(), t = q(r, '#t');
        if (!good || f < 40 || f > 12000 || d <= 0 || d >= 1) { t.textContent = 'That is not an audible tone. Aim for 100 to 10,000 Hz with a duty between 0 and 100 %.'; return; }
        try { const A = window.__ac ||= new (window.AudioContext || window.webkitAudioContext)(); A.resume(); const N = 24, re = new Float32Array(N), im = new Float32Array(N); for (let k = 1; k < N; k++) re[k] = 2 / (k * Math.PI) * Math.sin(k * Math.PI * d); const o = A.createOscillator(), g = A.createGain(), z = A.currentTime; o.setPeriodicWave(A.createPeriodicWave(re, im)); o.frequency.value = f; g.gain.setValueAtTime(0, z); g.gain.linearRampToValueAtTime(.12, z + .01); g.gain.setValueAtTime(.12, z + .6); g.gain.linearRampToValueAtTime(0, z + .65); o.connect(g).connect(A.destination); o.start(); o.stop(z + .7); } catch { t.textContent = 'This browser cannot play sound here.'; }
      };
      q(r, '#chk').onclick = () => { const { good, f, d } = get(), F = Math.abs(f - 1000) < .5, D = Math.abs(d - .25) < .0005; done(good && F && D, !good ? 'COUNTERTOP must be between 3 and 32,767.' : F && D ? '1,000 Hz at 25 %.' : F ? `The frequency is right. The duty is ${fmt(d * 100, 1)} %.` : `The frequency is ${fmt(f, 1)} Hz. Divide the counter clock by 1,000 to find COUNTERTOP.`); };
      draw();
    } };

  S.adc = { html: () => `<div class="form">${sel('gn', 'Gain', [[1 / 6, '1/6'], [.2, '1/5'], [.25, '1/4'], [1 / 3, '1/3'], [.5, '1/2'], [1, '1'], [2, '2'], [4, '4']], 1)}${sel('rs', 'Resolution', [[8, '8 bits'], [10, '10 bits'], [12, '12 bits']], 8)}${rng('v', 'Input voltage: <b id="vv"></b>', 0, 3.3, .01, 1.5)}</div><div id="g"></div><p id="t" class="read"></p>${check()}`,
    run(r, done) {
      const get = () => { const g = +q(r, '#gn').value, n = +q(r, '#rs').value, v = +q(r, '#v').value, fs = .6 / g, max = 2 ** n - 1; return { n, v, fs, max, code: Math.min(max, Math.floor(v / fs * 2 ** n + 1e-9)), step: fs / 2 ** n * 1000 }; };
      const draw = () => {
        const { v, fs, max, code, step } = get(), X = a => 60 + a / 3.3 * 600, Y = c => 170 - c / max * 140;
        q(r, '#vv').textContent = v.toFixed(2) + ' V';
        q(r, '#g').innerHTML = svg(700, 215, `<path d="M60 20V170H670" class="ax"/><path d="M60 170L${X(Math.min(3.3, fs))} ${Y(Math.min(1, 3.3 / fs) * max)}${fs < 3.3 ? `H${X(3.3)}` : ''}" class="sig"/>${fs < 3.3 ? `<rect x="${X(fs)}" y="22" width="${X(3.3) - X(fs)}" height="148" class="clip"/><text x="${Math.min(620, (X(fs) + X(3.3)) / 2)}" y="105">clipped</text>` : ''}<path d="M${X(v)} 170V${Y(code)}H60" class="mark"/><circle cx="${X(v)}" cy="${Y(code)}" r="6" class="ev"/><text x="52" y="35" class="r">${max}</text><text x="52" y="174" class="r">0</text><text x="60" y="192">0 V</text><text x="660" y="192">3.3 V</text>`, 'Result for each input voltage');
        q(r, '#t').innerHTML = `Result <b>${fmt(code, 0)}</b> of ${fmt(max, 0)}. Full scale is <b>${fmt(fs)} V</b> and one step is <b>${fmt(step, 3)} mV</b>.${v >= fs ? ' The input is above full scale.' : ''}`;
      };
      on(r, 'gn rs v', draw);
      q(r, '#chk').onclick = () => { const { fs, n } = get(), ok = fs > 3.3 && n === 12; done(ok, ok ? 'Full scale is 3.6 V, just above 3.3 V, and one step is 0.88 mV.' : fs <= 3.3 ? `Full scale is ${fmt(fs)} V, so 3.3 V clips.` : 'It never clips, but the steps could be smaller.'); };
      draw();
    } };

  S.uart = { html: () => `<div id="g"></div><p class="lab">Select each data bit that is high. The value is worked out for you.</p><div class="bits eight" id="bt"></div><p id="t" class="read"></p><div class="form"><label>The letter is<input id="ans" maxlength="1" autocomplete="off" autocapitalize="characters" spellcheck="false"></label></div>${check()}
      <div class="sub"><h3>Send your own</h3><div class="form"><label>Character<input id="mine" maxlength="1" value="A" autocomplete="off"></label></div><div id="g2"></div></div>`,
    run(r, done) {
      const L = 65 + Math.floor(Math.random() * 26); let v = 0;
      const frame = (c, tag) => { const b = [1, 0, ...Array.from({ length: 8 }, (_, i) => c >> i & 1), 1, 1], y = x => x ? 40 : 110; let d = `M20 ${y(1)}`, s = ''; b.forEach((x, i) => { d += `V${y(x)}H${20 + (i + 1) * 55}`; if (i > 0 && i < 11) s += `<path d="M${20 + i * 55} 24V126" class="ax dash"/>`; s += `<text x="${47 + i * 55}" y="146">${i === 0 || i === 11 ? 'idle' : i === 1 ? 'start' : i === 10 ? 'stop' : 'D' + (i - 2)}</text>`; }); return svg(700, 158, s + `<path d="${d}" class="sig sq"/>`, tag); };
      q(r, '#g').innerHTML = frame(L, 'Mystery UART frame: high is 1, low is 0');
      q(r, '#bt').innerHTML = Array.from({ length: 8 }, (_, i) => `<button data-b="${i}" aria-pressed="false">D${i}</button>`).join('');
      const draw = () => { qa(r, '#bt button').forEach((b, i) => b.setAttribute('aria-pressed', !!(v >> i & 1))); q(r, '#t').innerHTML = `Value: <b>${v}</b> = 0x${v.toString(16).toUpperCase().padStart(2, '0')}. In ASCII, A is 65, B is 66, and so on.`; };
      q(r, '#bt').onclick = e => { const b = e.target.dataset.b; if (b !== undefined) { v ^= 1 << b; draw(); } };
      const mine = () => { const c = q(r, '#mine').value.charCodeAt(0); q(r, '#g2').innerHTML = c < 128 ? frame(c, 'Frame for your character') : '<p>Type one plain letter, digit or sign.</p>'; };
      on(r, 'mine', mine); mine(); draw();
      q(r, '#chk').onclick = () => { const a = q(r, '#ans').value, ok = a.toUpperCase() === String.fromCharCode(L); done(ok, ok ? `Yes, 0x${L.toString(16).toUpperCase()} is ${String.fromCharCode(L)}.` : a ? 'Not that one. D0 comes first and is worth 1, D1 is worth 2, D2 is worth 4.' : 'Type the letter first.', !a); };
    } };

  S.i2c = { html: () => `<p class="lab">Pieces. You can use one more than once.</p><div class="row" id="pc">${['START', '0x19', '0x32', '0x33', '0x0F', 'data byte', 'STOP'].map(p => `<button class="pill mono" data-p="${p}">${p}</button>`).join('')}</div><p class="lab">On the bus</p><ol class="bus" id="bus"></ol><div class="row"><button class="pill" id="undo">Remove last</button>${check()}</div>`,
    run(r, done) {
      let s = []; const want = ['START', '0x32', '0x0F', 'START', '0x33', 'data byte', 'STOP'], who = { '0x32': 'address + write', '0x33': 'address + read', '0x19': 'address, not shifted', '0x0F': 'register number', 'data byte': 'from the sensor', START: 'master', STOP: 'master' };
      const draw = () => q(r, '#bus').innerHTML = s.length ? s.map(p => `<li class="${p === 'data byte' ? 'sl' : ''}"><b>${p}</b><span>${who[p]}</span></li>`).join('') : '<li class="none">The bus is idle. Add the first piece.</li>';
      q(r, '#pc').onclick = e => { const p = e.target.dataset.p; if (p && s.length < 10) { s.push(p); draw(); } };
      q(r, '#undo').onclick = () => { s.pop(); draw(); };
      q(r, '#chk').onclick = () => {
        if (!s.length) return done(false, 'Add some pieces first.', true);
        const i = want.findIndex((w, k) => s[k] !== w), ok = i < 0 && s.length === want.length;
        done(ok, ok ? 'The sensor sends back 0x33, its identity number. That happens to equal the read address byte.' : i < 0 ? 'Stop after STOP.' : s[i] === undefined ? `The first ${i} pieces are right, and the exchange goes on.` : `Piece ${i + 1} is wrong. ` + ['Every exchange opens with START.', 'First address the sensor for a write. The 7-bit address moves up one bit.', 'Now send the number of the register.', 'Start again without a STOP, to switch from writing to reading.', 'Address the sensor again, this time for a read.', 'Now the sensor sends its data.', 'End with STOP.'][i]);
      };
      draw();
    } };

  S.ppi = { html: () => `<div class="form">${sel('ev', 'Event', [['g', 'GPIOTE EVENTS_IN[0]'], ['t', 'TIMER1 EVENTS_COMPARE[0]'], ['e', 'SAADC EVENTS_END']])}${sel('rt', 'Route', [['i', 'Interrupt'], ['p', 'PPI channel']])}${sel('ta', 'Task', [['o', 'GPIOTE TASKS_OUT[0]'], ['st', 'SAADC TASKS_START'], ['sa', 'SAADC TASKS_SAMPLE'], ['ts', 'TIMER1 TASKS_STOP']])}</div><div id="g"></div><p id="t" class="read"></p>${check('Run and check')}`,
    run(r, done) {
      const g = i => q(r, '#' + i).value;
      const draw = () => {
        const p = g('rt') === 'p', name = i => q(r, '#' + i).selectedOptions[0].textContent.split(' '), E = name('ev'), T = name('ta');
        const box = (x, y, a, b, c) => `<rect x="${x}" y="${y}" width="190" height="62" rx="6" class="nd ${c}"/><text x="${x + 95}" y="${y + 26}">${a}</text><text x="${x + 95}" y="${y + 47}" class="sm">${b}</text>`;
        q(r, '#g').innerHTML = svg(700, 210, `<path d="M200 105H228V${p ? 41 : 169}H255M445 ${p ? 41 : 169}H472V105H500" class="sig flow"/>${box(10, 74, E[0], E[1], 'on')}${box(255, 10, 'PPI', p ? 'connects them' : 'not used', p ? 'on' : '')}${box(255, 138, 'CPU', p ? 'asleep' : 'wakes, runs a handler', p ? '' : 'on hot')}${box(500, 74, T[0], T[1], 'on')}`, 'Path from the event to the task');
        q(r, '#t').textContent = p ? 'The task starts about one clock tick after the event. The CPU sleeps.' : 'The CPU has to wake up, save its registers and run your handler first.';
      };
      on(r, 'ev rt ta', draw);
      q(r, '#chk').onclick = () => { const e = g('ev'), t = g('ta'), p = g('rt') === 'p', ok = e === 't' && t === 'sa' && p; done(ok, ok ? 'Every timer tick takes a sample at an exact time, and EasyDMA stores it in RAM.' : e !== 't' ? 'The job runs at every timer tick, so the event must come from the timer.' : t === 'st' ? 'START only prepares the result buffer. Another task takes the sample.' : t !== 'sa' ? 'That task does not take an ADC sample.' : 'The interrupt route works, but it wakes the CPU.'); };
      draw();
    } };

  S.sleep = { html: () => `<div class="form">${sel('iv', 'Wake up every', [[.1, '0.1 s'], [.5, '0.5 s'], [1, '1 s'], [5, '5 s'], [60, '60 s']], .1)}${rng('aw', 'Awake each time: <b id="awv"></b>', .5, 20, .5, 10)}${sel('md', 'Between the work', [['w', 'Loop and wait'], ['n', 'System ON sleep, RTC'], ['f', 'System OFF']])}</div><div id="g"></div><p id="t" class="read"></p>${check()}`,
    run(r, done) {
      const get = () => { const T = +q(r, '#iv').value, a = +q(r, '#aw').value, m = q(r, '#md').value, b = { w: 5600, n: 2.6, f: .6 }[m], k = a / 1000 / T; return { T, a, m, b, k, I: k * 5600 + (1 - k) * b }; };
      const draw = () => {
        const { T, a, m, b, k, I } = get(), Y = i => 150 - (Math.log10(i) + 1) / 5 * 130, w = Math.max(3, k * 600); let d = `M50 ${Y(b)}`;
        for (let i = 0; i < 3; i++) { const x = 60 + i * 200; d += `H${x}V${Y(5600)}H${x + Math.max(3, w / 3)}V${Y(b)}`; } d += 'H670';
        q(r, '#awv').textContent = a + ' ms';
        q(r, '#g').innerHTML = svg(700, 185, `${[[1, '1 µA'], [100, '100 µA'], [10000, '10 mA']].map(([v, l]) => `<path d="M50 ${Y(v)}H670" class="ax"/><text x="46" y="${Y(v) + 5}" class="r sm">${l}</text>`).join('')}<path d="${d}" class="sig sq"/><path d="M50 ${Y(I)}H670" class="mark"/><text x="668" y="${Y(I) - 6}" class="r">average</text><text x="360" y="178">three wake-ups, ${T} s apart</text>`, 'Current over time on a logarithmic scale');
        q(r, '#t').innerHTML = `Average <b>${I >= 1000 ? fmt(I / 1000) + ' mA' : fmt(I, 1) + ' µA'}</b> for the chip alone. ` + (m === 'f' ? 'In System OFF the RTC stops, so nothing here can wake the chip on time.' : `A 200 mAh battery would last about <b>${(h => h > 24 * 365 ? fmt(h / 8760, 1) + ' years' : h > 48 ? fmt(h / 24, 0) + ' days' : fmt(h, 0) + ' hours')(2e5 / I)}</b> in theory.`);
      };
      on(r, 'iv aw md', draw);
      q(r, '#chk').onclick = () => { const { T, m, I } = get(), ok = m === 'n' && T <= 1 && I < 20; done(ok, ok ? `${fmt(I, 1)} µA on average. LEDs and sensors on the board would add to that.` : m === 'f' ? 'System OFF stops the RTC and restarts the program when it wakes.' : m === 'w' ? 'Waiting in a loop costs as much as working.' : T > 1 ? 'It must wake at least once per second.' : `${fmt(I, 1)} µA is still too much. Wake less often or finish sooner.`); };
      draw();
    } };

  S.radio = { html: () => { const b = (k, n, f, a, m) => `<fieldset><legend>${n}</legend><div class="form">${num('f' + k, 'FREQUENCY', f, 0, 100)}${sel('a' + k, 'Address prefix', ['0x33', '0x34', '0x7A'], a)}${sel('m' + k, 'Mode', [['0', 'Nordic 1 Mbps'], ['1', 'Nordic 2 Mbps'], ['3', 'Bluetooth LE 1 Mbps']], m)}</div><p class="mono" id="h${k}"></p></fieldset>`; return `<div class="simrow">${b('t', 'Sender', 26, '0x33', '0')}${b('r', 'Receiver', 80, '0x7A', '1')}</div><div id="g"></div>${check('Send a packet and check')}`; },
    run(r, done) {
      const g = i => q(r, '#' + i).value, F = k => { const v = g('f' + k); return v !== '' && +v >= 0 && +v <= 100 && Number.isInteger(+v) ? 2400 + +v : null; };
      const draw = (st = 0) => {
        ['t', 'r'].forEach(k => q(r, '#h' + k).textContent = F(k) ? F(k) + ' MHz' : 'Use a whole number from 0 to 100.');
        const X = f => 60 + (f - 2400) * 5.8;
        q(r, '#g').innerHTML = svg(700, 175, `<path d="M60 120H640" class="ax"/><text x="60" y="142">2400</text><text x="640" y="142">2500 MHz</text>${F('t') ? `<path d="M${X(F('t')) - 22} 120Q${X(F('t'))} -10 ${X(F('t')) + 22} 120Z" class="hump"/><text x="${X(F('t'))}" y="42">sender</text>` : ''}${F('r') ? `<path d="M${X(F('r')) - 12} 120V80H${X(F('r')) + 12}V120" class="mark"/><text x="${X(F('r'))}" y="160">receiver listens here</text>` : ''}`, 'Sender and receiver on the radio band');
      };
      'ft at mt fr ar mr'.split(' ').forEach(i => q(r, '#' + i).addEventListener('input', () => draw()));
      q(r, '#chk').onclick = () => { const f = F('t') && F('t') === F('r'), a = g('at') === g('ar'), m = g('mt') === g('mr'), ok = f && a && m && F('t') === 2450; done(ok, ok ? 'The packet arrived, the CRC is correct and the LED toggles.' : !f ? 'The receiver listens on a different frequency.' : !m ? 'The receiver hears energy, but the modes differ, so it cannot decode the bits.' : !a ? 'The receiver hears a packet for a different address and ignores it.' : `The packet arrived on ${F('t')} MHz, but the task asks for 2450 MHz.`); };
      draw();
    } };
  return S;
})();
