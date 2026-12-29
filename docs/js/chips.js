/* One entry per chip that has an interactive datasheet. The nRF52833 comes from data.js. chip832.js and chip840.js
   start from its blocks and gotchas and replace what differs, so read data.js first. */
window.CHIPS = [{
  id: 'nrf52833', name: 'nRF52833', num: '833', prefix: '', rev: 2, pages: 128, p1: 10, currents: 'chapters/current_consumption/doc/frontpage.html',
  lede: 'A 64 MHz Arm Cortex-M4 with Bluetooth LE, Thread, Zigbee, NFC and USB on one chip.',
  stats: [['64 MHz', 'Cortex-M4 with FPU'], ['512 kB', 'flash'], ['128 kB', 'RAM'], ['42', 'GPIO pins'], ['8', 'analog inputs'], ['+8 dBm', 'top radio output'], ['2 Mbps', 'Bluetooth LE'], ['1.7–5.5 V', 'supply range'], ['0.6 µA', 'System OFF']],
  bite: ['regout0', 'nfc-pins', 'low-frequency', 'dma-flash', 'approtect'],
  PS: window.PS, ERR: window.ERR, BLOCKS: window.BLOCKS, SPECIAL: window.SPECIAL, GPIO_FN: window.GPIO_FN, PACKAGES: window.PACKAGES, GOTCHAS: window.GOTCHAS,
  REGIONS: window.REGIONS, CURRENTS: window.CURRENTS, RATINGS: window.RATINGS, INST: window.NRF_INSTANCES, REGS: window.NRF_REGS,
  CLK: {
  nodes: { hfint: [0, 0, 'HFINT', 'internal, 64 MHz'], hfxo: [0, 1, 'HFXO', '32 MHz crystal, 64 MHz out'], lfsynt: [0, 2, 'LFSYNT', 'made from HFCLK'], lfrc: [0, 3, 'LFRC', 'internal, the default'], lfxo: [0, 4, 'LFXO', '32.768 kHz crystal'],
    cpuclk: [1, .4, 'HCLK64M', '64 MHz'], pclk: [1, 1.7, 'PCLK32M, 16M, 1M', 'peripheral clocks'], lfclk: [1, 3.3, 'LFCLK', '32.768 kHz'],
    cpu: [2, 0, 'CPU', 'and memory buses'], xo: [2, 1, 'Radio, USB, NFC', 'need HFXO running'], per: [2, 2, 'TIMER, PWM, serial, SAADC', 'run on either source'], rtc: [2, 3, 'RTC', 'keeps time in sleep'], wdt: [2, 4, 'WDT', 'starts LFRC if needed'] },
  edges: [['hfint', 'cpuclk'], ['hfint', 'pclk'], ['hfxo', 'cpuclk'], ['hfxo', 'pclk'], ['lfsynt', 'lfclk'], ['lfrc', 'lfclk'], ['lfxo', 'lfclk'], ['cpuclk', 'cpu'], ['pclk', 'xo'], ['pclk', 'per'], ['lfclk', 'rtc'], ['lfclk', 'wdt']],
  say: { hfint: 'HFINT is what the chip boots on. It starts fast and is accurate to ±1.5 % (typical), which is too coarse for the radio and USB.', hfxo: 'HFXO is the crystal oscillator. Start it with HFCLKSTART. The radio, USB and an active NFC tag depend on it.', lfsynt: 'LFSYNT divides HFCLK down to 32.768 kHz. It saves a crystal, but keeps HFCLK running, so sleep current rises.', lfrc: 'LFRC needs no parts. Calibrate it against HFXO to get within ±500 ppm.', lfxo: 'LFXO uses 0.23 µA against 0.7 µA for LFRC and is more accurate, but costs a crystal and two pins.',
    cpuclk: 'HCLK64M is the CPU clock. The CPU always runs at 64 MHz and stops in sleep.', pclk: 'PCLK32M, PCLK16M and PCLK1M are derived from HFCLK and started on demand.', lfclk: 'LFCLK keeps going in System ON sleep. Your firmware picks the source and starts it.', cpu: 'The CPU runs from either high frequency source.', xo: 'These blocks need crystal accuracy. Start HFXO before you use them.', per: 'These work on HFINT, but their timing is only as accurate as the source. Start HFXO for precise baud rates.', rtc: 'The RTC runs from LFCLK, which is why it can wake the chip at very low current.', wdt: 'The watchdog runs from LFCLK, and forces LFRC on if no other source is running.' }
}
}];

/* Builds a chip from the nRF52833. `change` maps a block or gotcha id to the properties that differ, `add` maps the id
   it should follow to a new entry, and ids in `drop` are left out. Errata are never carried over. */
window.chipFrom = {
  blocks: ({ change, add = {}, drop = [], errata }) => window.BLOCKS.flatMap(b => [drop.includes(b.id) ? [] : { ...b, ...change[b.id] }, add[b.id] || []].flat()).map(b => ({ ...b, err: errata[b.id] || [] })),
  gotchas: ({ change, add = {}, drop = [] }) => window.GOTCHAS.flatMap(g => [drop.includes(g.id) ? [] : { ...g, ...change[g.id] }, add[g.id] || []].flat()),
  clock: ({ nodes = {}, say = {} }) => { const c = window.CHIPS[0].CLK; return { edges: c.edges, nodes: { ...c.nodes, ...nodes }, say: { ...c.say, ...say } }; },
  pads: s => s.trim().split(/\s+/).map(x => x.split('='))
};
