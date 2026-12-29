/* Puts the datasheet and the lessons behind one menu, and draws the front page. */
{
const $ = s => document.querySelector(s), main = $('#main'), D = window.Datasheet, C = window.Course, P = window.Pinout, K = window.DK;
const MENU = [['home', 'Home'], ['pinout', 'Pinout'], ['inside', 'Datasheet'], ['lessons', 'Lessons'], ['setup', 'Set up'], ['scores', 'Scores']];
let here = 'home';
const menu = () => { $('#menu').innerHTML = MENU.map(([h, t]) => `<a href="#${h}"${h === here ? ' aria-current="page"' : ''}>${t}${h === 'scores' ? ` <b>${C.total()}</b>` : ''}</a>`).join(''); };
const home = () => {
  const n = C.next(), any = C.total() > 0, s = D.studied(), all = D.count;
  main.innerHTML = `<section class="band board"><div class="front"><div><h1>nrf52labs</h1><p>Learn the nRF52833, the chip inside the micro:bit V2. It is a small computer and a 2.4 GHz radio in one package. Look things up in the datasheet, then make them work in the lessons. There are also datasheets for the <a href="#832-inside">nRF52832</a> and the <a href="#840-inside">nRF52840</a>.</p><div class="row"><a class="btn gold" href="#lesson-${n}">${any ? `Continue with lesson ${n}` : 'Start lesson 1'}</a><a class="pill" href="#inside">Open the datasheet</a><a class="pill" href="#pinout">See the pinout</a></div></div>
    <div><div class="wide" id="trace" tabindex="0" role="group" aria-label="Signal path diagram"></div><p id="tracesay" aria-live="polite"></p><div class="row" id="routes"></div></div></div></section>
  <section class="band"><div class="doors"><div><h2>Interactive datasheets</h2><p>${s ? `You have studied ${s} of ${all} hardware blocks of the nRF52833.` : `Three chips, with all their hardware blocks, pins and registers.`}</p><div class="meter"><i style="width:${s / all * 100}%"></i></div>
      <ul class="links">${[['pinout', 'Pinout', 'the micro:bit V2, labelled'], ['pinout-dk', 'nRF52 DK pinout', 'the nRF52832 board'], ['pinout-dk840', 'nRF52840 DK pinout', 'the nRF52840 board'], ['inside', 'nRF52833 datasheet', 'the micro:bit V2 chip'], ['832-inside', 'nRF52832 datasheet', 'the nRF52 DK chip'], ['840-inside', 'nRF52840 datasheet', 'the nRF52840 DK chip'], ['pins', 'Pins', 'three packages'], ['blocks', 'Hardware blocks', 'registers and bits'], ['gotchas', 'Gotchas', 'common traps'], ['memory', 'Memory, clocks, power', 'battery estimate'], ['ratings', 'Ratings', 'safe limits'], ['microbit', 'micro:bit V2', 'board wiring']].map(([h, t, d]) => `<li><a href="#${h}">${t}<span>${d}</span></a></li>`).join('')}</ul></div>
    <div><h2>${C.count} lessons</h2><p>${any ? `You have ${C.total().toLocaleString('en-US')} of ${(C.count * 100).toLocaleString('en-US')} points.` : 'A diagram, a simulator, a C program and a quiz in each one.'}</p><div class="meter"><i style="width:${C.total() / C.count}%"></i></div>
      <ul class="links">${C.list.map((l, i) => ({ l, i })).filter(({ i }) => i >= Math.min(n - 1, C.count - 6) && i < Math.min(n - 1, C.count - 6) + 6).map(({ l, i }) => `<li><a href="#lesson-${i + 1}">${i + 1}. ${l.t}<span>${C.best(i + 1) ? C.best(i + 1) + ' points' : ''}</span></a></li>`).join('')}<li><a href="#lessons">See all ${C.count} lessons</a></li></ul></div></div></section>
  ${C.about()}`;
  C.tracer();
};
const route = keep => {
  let h = ''; try { h = decodeURIComponent(location.hash.slice(1)); } catch {}
  if (h === 'main') return;
  const dk = K.owns(h), po = dk || P.owns(h), ds = !po && D.owns(h), ln = !po && !ds && C.owns(h);
  here = po ? 'pinout' : ds ? 'inside' : ln ? (/^lesson-/.test(h) ? 'lessons' : h) : 'home';
  $('#css-ds').media = ds || po ? 'all' : 'not all'; $('#css-ln').media = ds || po ? 'not all' : 'all'; $('#nav').hidden = !ds;
  document.title = ({ home: '', pinout: 'Pinout, ', inside: 'Datasheet, ', lessons: 'Lessons, ', setup: 'Set up, ', scores: 'Scores, ' })[here] + (ds ? D.chip(h).name + ', ' : '') + 'nrf52labs';
  menu();
  if (dk) K.route(h); else if (po) P.route(h); else if (ds) D.route(h); else { ln ? C.route(h) : home(); if (keep !== true) { scrollTo(0, 0); if (h) main.focus({ preventScroll: true }); } }
};
window.Site = { menu, redraw: () => { if (here === 'home') route(true); } };
addEventListener('hashchange', route);
route();
}
