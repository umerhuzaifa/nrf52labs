/* Opens every page, follows every internal link, and solves every lesson in a real browser. */
const assert = require('assert'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const serve = require('./server');
const DOCS = path.join(__dirname, '..', 'docs');

const SCREENS = [
  { name: 'desktop', viewport: { width: 1280, height: 900 } },
  { name: 'phone', viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true },
  { name: 'tablet, dark', viewport: { width: 720, height: 900 }, colorScheme: 'dark' },
];

/* What a learner does to solve the challenge of each lesson. */
const SOLVE = {
  1: async p => { for (const b of [15, 21]) await p.click(`#val [data-b="${b}"]`); await p.click('#wr'); },
  2: async p => { for (const x of ['r1', 'c0', 'c1', 'c2', 'c4']) await p.click(`[data-p=${x}]`); },
  3: async p => { await p.selectOption('#ext', '0'); await p.selectOption('#pull', '3'); await p.selectOption('#buf', '0'); },
  4: async p => { await p.selectOption('#pre', '4'); await p.fill('#cc', '250000'); await p.selectOption('#bit', '32'); },
  5: async p => { await p.selectOption('#bp', '1'); await p.fill('#at', '4'); },
  6: async p => { await p.click('#hrt'); await p.fill('#ms', '2'); },
  7: async p => { await p.fill('#top', '1000'); await p.fill('#cmp', '250'); },
  8: async p => { await p.selectOption('#gn', { label: '1/6' }); await p.selectOption('#rs', '12'); },
  9: async p => {
    const levels = [...(await p.getAttribute('#sim #g .sig', 'd')).matchAll(/V(\d+)/g)].map(m => m[1] === '40');
    const code = levels.slice(2, 10).reduce((sum, high, bit) => sum + (high ? 1 << bit : 0), 0);
    await p.fill('#ans', String.fromCharCode(code));
  },
  10: async p => { for (const x of ['START', '0x32', '0x0F', 'START', '0x33', 'data byte', 'STOP']) await p.click(`#pc [data-p="${x}"]`); },
  11: async p => { await p.selectOption('#ev', 't'); await p.selectOption('#rt', 'p'); await p.selectOption('#ta', 'sa'); },
  12: async p => { await p.selectOption('#iv', '1'); await p.fill('#aw', '2'); await p.selectOption('#md', 'n'); },
  13: async p => { for (const k of ['t', 'r']) { await p.fill('#f' + k, '50'); await p.selectOption('#a' + k, '0x33'); await p.selectOption('#m' + k, '0'); } },
};

/* In these registers a written 1 acts on its bit and a written 0 changes nothing. */
const WRITES = [
  ['gpio', 'DIRSET', /Sets pin to output/, 'This write makes P0.05 an output. Every other pin stays as it is.'],
  ['gpio', 'DIRCLR', /Sets pin to input/, 'This write makes P0.05 an input. Every other pin stays as it is.'],
  ['gpio', 'OUTSET', /Sets the pin high/, 'This write makes P0.05 high. Every other pin stays as it is.'],
  ['gpio', 'OUTCLR', /Sets the pin low/, 'This write makes P0.05 low. Every other pin stays as it is.'],
  ['timer', 'INTENCLR', /Disable/, null],
  ['ppi', 'CHENCLR', /Disable channel/, 'This write acts on CH5. Every other field stays as it is.'],
  ['power', 'RESETREAS', /Clears this flag/, null],
];

async function checkSetAndClear(page, open) {
  for (const [block, name, meaning, effect] of WRITES) {
    await open('home');
    await open('block-' + block);
    await page.locator(`[data-r="${name}"]`).first().click();
    const dec = page.locator('.dec').first(), meanings = dec.locator('[data-m]'), says = dec.locator('[data-effect]');
    assert.match(await says.textContent(), /changes nothing/, `${name}: writing 0`);
    for (const text of await meanings.allTextContents()) assert.match(text, /^No effect/, `${name}: a 0 bit`);
    const bit = dec.locator('[data-b]:not([disabled])'), five = dec.locator('[data-b="5"]:not([disabled])');
    await (effect ? five : bit.last()).click();
    const after = await meanings.allTextContents();
    assert.strictEqual(after.filter(t => meaning.test(t)).length, 1, `${name}: one bit acts`);
    assert.strictEqual(after.filter(t => /^No effect/.test(t)).length, after.length - 1, `${name}: the other bits do not`);
    if (effect) assert.strictEqual(await says.textContent(), effect);
    await dec.locator('[data-w="0"]').click();
    assert.doesNotMatch((await meanings.allTextContents()).join(' '), /No effect/, `${name}: reading`);
  }
}

/* Every chip shows its own pins, packages and registers, and the switch keeps the reader on the same page. */
async function checkChips(page, open) {
  const chips = await page.evaluate(() => CHIPS.map(c => ({ name: c.name, prefix: c.prefix, pins: 32 + c.p1, packages: Object.keys(c.PACKAGES).map(k => [k, c.PACKAGES[k].pads.length]) })));
  for (const c of chips) {
    await open(c.prefix + 'inside');
    assert.strictEqual(await page.textContent('h1'), 'Inside the ' + c.name);
    assert.strictEqual(await page.textContent('.chips [aria-current]'), c.name);
    await open(c.prefix + 'pins');
    assert.strictEqual(await page.locator('#gpios button').count(), c.pins, `${c.name}: GPIOs`);
    for (const [key, pads] of c.packages) {
      await page.click(`[data-pkg="${key}"]`);
      assert.strictEqual(await page.locator('#pkg .pad').count(), pads, `${c.name} ${key}: pads`);
    }
    for (const pin of await page.$$eval('#gpios button', all => all.map(b => b.dataset.pin))) {
      await page.click(`#gpios [data-pin="${pin}"]`);
      assert.strictEqual(await page.textContent('#pinbox h2'), pin);
    }
    await open(c.prefix + 'memory');
    assert.strictEqual(await page.$$eval('#clk g rect', all => Math.min(...all.map(r => r.getBBox().height))), 58, 'clock tree boxes');
    await page.fill('#addr', '0x50000504');
    assert.match(await page.textContent('#found'), /P0->OUT/, `${c.name}: address lookup`);
    await page.fill('#q', `${c.name} TIMER0->TASKS_START`);
    await page.press('#q', 'Enter');
    await page.waitForSelector('.dec');
    assert.strictEqual(await page.textContent('.chips [aria-current]'), c.name, 'search finds the named chip');
  }
  for (const [from, to] of [['block-uarte', '832-block-uarte'], ['block-usbd', '832-blocks'], ['microbit', '832-inside']]) {
    await open(from);
    await page.click('.chips a:text-is("nRF52832")');
    await page.waitForFunction(h => location.hash === '#' + h, to);
  }
}

/* The data of each chip must agree with itself and with Nordic's register file. */
function checkData() {
  global.window = {};
  for (const f of ['data', 'registers', 'registers832', 'registers840', 'chips', 'chip832', 'chip840']) (0, eval)(fs.readFileSync(path.join(DOCS, 'js', f + '.js'), 'utf8'));
  for (const c of window.CHIPS) {
    const name = (port, n) => `P${port}.${String(n).padStart(2, '0')}`;
    const gpio = [...[...Array(32).keys()].map(n => name(0, n)), ...[...Array(c.p1).keys()].map(n => name(1, n))];
    for (const b of c.BLOCKS) {
      for (const k of b.regs) assert(c.REGS[k], `${c.name}: no registers for ${k}`);
      const count = b.chip.match(/^([A-Z0-9]+) ×(\d)$/);
      if (count) assert.strictEqual(c.INST.filter(i => i[0].slice(0, -1) === count[1]).length, +count[2], `${c.name}: ${b.chip}`);
    }
    for (const g of c.GOTCHAS) {
      assert(c.BLOCKS.some(b => b.id === g.block), `${c.name}: gotcha ${g.id} has no block`);
      for (const p of g.pins || []) assert(gpio.includes(p), `${c.name}: no pin ${p}`);
    }
    for (const id of c.bite) assert(c.GOTCHAS.some(g => g.id === id), `${c.name}: no gotcha ${id}`);
    const all = new Set();
    for (const [key, p] of Object.entries(c.PACKAGES)) {
      const signals = p.pads.map(x => x[1]), pins = signals.filter(s => gpio.includes(s));
      assert.strictEqual(new Set(p.pads.map(x => x[0])).size, p.pads.length, `${c.name} ${key}: a pad is listed twice`);
      assert.strictEqual(new Set(pins).size, pins.length, `${c.name} ${key}: a GPIO is listed twice`);
      for (const s of signals) { all.add(s); assert(gpio.includes(s) || c.SPECIAL[s], `${c.name} ${key}: unknown signal ${s}`); }
      for (const s of p.lf) assert(pins.includes(s), `${c.name} ${key}: slow pin ${s} is not on the package`);
    }
    for (const s of [...gpio, ...Object.keys(c.SPECIAL)]) assert(all.has(s), `${c.name}: ${s} is on no package`);
  }
}

async function check(browser, url, { name, ...options }) {
  const context = await browser.newContext(options), page = await context.newPage(), errors = [];
  await context.route(/googleapis|gstatic/, r => r.abort());
  page.setDefaultTimeout(5000);
  page.on('pageerror', e => errors.push(e.message));
  const open = async hash => { await page.evaluate(h => { location.hash = h; }, hash); await page.waitForTimeout(25); };
  const width = options.viewport.width;

  await page.goto(url);
  const pages = await page.evaluate(() => ['home', 'pinout', 'pinout-p0-14', 'pinout-dk', 'dk-p0-21', 'pinout-dk840', 'dk840-p1-15', 'inside', 'pins', 'pin-p0-13', 'blocks', 'gotchas', 'memory', 'ratings', 'microbit',
    'lessons', 'setup', 'scores', ...CHIPS.flatMap(c => c.BLOCKS.map(b => `${c.prefix}block-${b.id}`)),
    ...CHIPS.slice(1).flatMap(c => ['inside', 'pins', 'pin-p0-13', 'blocks', 'gotchas', 'memory', 'ratings'].map(h => c.prefix + h)), ...LESSONS.map((_, i) => 'lesson-' + (i + 1))]);
  for (const hash of pages) {
    await open(hash);
    const seen = await page.evaluate(() => ({
      title: document.querySelector('main h1')?.textContent,
      width: document.documentElement.scrollWidth,
      dead: [...document.querySelectorAll('a[href^="#"]')].map(a => a.getAttribute('href').slice(1))
        .filter(h => !['main', 'home'].includes(h) && !Pinout.owns(h) && !DK.owns(h) && !Datasheet.owns(h) && !Course.owns(h)),
    }));
    assert(seen.title, `#${hash} has no heading`);
    assert(seen.width <= width, `#${hash} is ${seen.width}px wide on a ${width}px screen`);
    assert.deepStrictEqual(seen.dead, [], `#${hash} has dead links`);
  }

  await open('pinout');
  for (const pin of await page.$$eval('#po-draw [data-po]', all => all.map(e => e.dataset.po))) {
    await page.locator(`#po-draw [data-po="${pin}"]`).first().click();
    assert.strictEqual(await page.textContent('#po-box h2'), pin);
  }
  await page.click('[data-kind=analog]');
  assert.strictEqual(await page.locator('.po-tiles .on').count(), 8, 'eight analog pins');
  await page.click('#po-sw');
  assert.strictEqual(await page.locator('.po-table tbody tr').count(), 8, 'the table follows the filter');

  for (const [id, pins, analog] of [['dk', 32, 8], ['dk840', 48, 8]]) {
    await open('pinout-' + id);
    assert.strictEqual(new Set(await page.$$eval('#dk-draw [data-po]', all => all.map(e => e.dataset.po))).size, pins, `${id}: the drawing shows every pin`);
    for (const tag of await page.$$('#dk-draw [data-po]')) {
      await tag.click();
      assert.strictEqual(await page.textContent('#dk-box h2'), await tag.getAttribute('data-po'));
    }
    await page.click('[data-kind=analog]');
    assert.strictEqual(await page.locator('#dk-map .on').count(), analog, `${id}: analog pins`);
    await page.click('#dk-sw');
    assert.strictEqual(await page.locator('#dk-map tbody tr').count(), analog, `${id}: the table follows the filter`);
    for (const example of await page.$$('[data-code]')) {
      await example.click();
      assert.match(await page.textContent('#dk-code'), /NRF_/);
    }
  }

  await page.fill('#q', 'PIN_CNF');
  await page.press('#q', 'Enter');
  await page.waitForSelector('.dec');

  await checkChips(page, open);

  await checkSetAndClear(page, open);

  const lessons = await page.evaluate(() => LESSONS.map(l => ({ title: l.t, answers: l.quiz.map(q => q[2]) })));
  for (const [i, { title, answers }] of lessons.entries()) {
    await open(`lesson-${i + 1}`);
    assert.strictEqual(await page.textContent('h1'), title);
    await SOLVE[i + 1](page);
    await page.click('#chk');
    assert.match(await page.textContent('#simfb'), /^Solved, 30 points/, `lesson ${i + 1}: challenge`);
    for (const [k, answer] of answers.entries()) await page.click(`[data-k="${k}"] [data-j="${answer}"]`);
    await page.check('#brd');
    assert.strictEqual(await page.textContent('.big3 b'), '100', `lesson ${i + 1}: score`);
  }

  await open('scores');
  await page.reload();
  assert.strictEqual(await page.textContent('.menu b'), String(lessons.length * 100), 'scores survive a reload');
  await page.click('#wipe');
  await page.click('#yes');
  assert.strictEqual(await page.textContent('.menu b'), '0', 'scores can be reset');
  assert.deepStrictEqual(errors, []);
  await context.close();
  console.log(`ok  ${name}: ${pages.length} pages, ${lessons.length} lessons`);
}

/* The pins that js/pinout.js lists for a lesson must be the ones its program names. */
function checkPins() {
  global.window = {};
  global.document = { querySelector: () => null };
  for (const f of ['data', 'microbit', 'course', 'pinout']) (0, eval)(fs.readFileSync(path.join(DOCS, 'js', f + '.js'), 'utf8'));
  for (const [n, pins] of Object.entries(window.Pinout.used)) {
    const code = fs.readFileSync(path.join(DOCS, '..', 'firmware', 'src', `lesson${n.padStart(2, '0')}.c`), 'utf8');
    for (const pin of pins) assert.match(code, new RegExp(`\\b${+pin.slice(3)}\\b`), `lesson ${n} does not use ${pin}`);
  }
}

(async () => {
  checkData();
  checkPins();
  const server = await serve(0), browser = await chromium.launch();
  try { await Promise.all(SCREENS.map(s => check(browser, `http://127.0.0.1:${server.address().port}/`, s))); }
  finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
