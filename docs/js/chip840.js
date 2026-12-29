/* The nRF52840. Facts are summarised from Nordic's nRF52840 Product Specification. */
{
const { blocks, gotchas, clock, pads } = window.chipFrom;
const PS = 'https://docs.nordicsemi.com/r/bundle/ps_nrf52840/page/', ERR = 'https://docs.nordicsemi.com/r/bundle/errata_nrf52840_rev3/page/err/nrf52840/rev3/latest/';

const BLOCKS = blocks({
  change: {
    cpu: { facts: ['Runs the Thumb-2 instruction set at 64 MHz.','Scores 212 CoreMark from flash with the instruction cache on, which is 3.3 CoreMark per MHz.','Has 48 interrupt vectors and 3 priority bits, so 8 priority levels.','Code in RAM runs with 0 wait states. Flash needs 2 with the cache off, or 3 on a miss with the cache on.','An FPU exception raises the FPU interrupt. Clear the exception bits in FPSCR to release the interrupt line.'] },
    gpio: { sum: 'Up to 48 general-purpose pins in two ports. Most digital peripherals can be routed to any of them.', fig: '48 pins', facts: ['P0 has 32 pins (P0.00 to P0.31) and P1 has 16 (P1.00 to P1.15). The register map is the same for both ports.','After reset a pin is an input with its buffer disconnected, no pull, standard drive and sensing off (PIN_CNF = 0x00000002).','Eight drive modes combine standard, high and disconnected drive for the 0 and 1 levels.','Internal pull-up and pull-down are 11 to 16 kΩ, typically 13 kΩ.','SENSE on a pin raises DETECT, which can wake the chip from System OFF.'] },
    gpiote: { facts: ['Each of the 8 channels owns one pin. Do not give the same pin to two channels.','SET and CLR tasks have fixed actions. OUT can set, clear or toggle.','IN events fire on a rising edge, a falling edge or any change.','The PORT event uses GPIO DETECT and is the low-power choice: 2.4 µA asleep, against 17.4 µA for an IN event channel.','While a channel controls a pin, normal GPIO writes to that pin do nothing.'] },
    power: { fig: '0.4 µA OFF', facts: ['Normal voltage mode ties VDD to VDDH and uses only REG1. High voltage mode feeds VDDH alone and uses REG0 and REG1.','Both regulators can run as an LDO or as a DC/DC converter. Each converter needs its own external LC filter.','The QFN48 package supports normal voltage mode only.','System OFF wakes on a GPIO DETECT, LPCOMP, an NFC field, VBUS or a reset, and restarts the firmware.','The power-fail comparator warns at 1.7 V to 2.8 V on VDD, or 2.7 V to 4.2 V on VDDH.','RESETREAS records why the chip last reset. GPREGRET can pass a byte to the next boot.'] },
    clock: { facts: ['HFCLK comes from the internal oscillator (HFINT, ±1.5 % typical) until you start the crystal oscillator (HFXO).','The crystal is 32 MHz and the oscillator output is 64 MHz.','LFCLK is 32.768 kHz from LFRC (the default), a crystal (LFXO) or synthesised from HFCLK (LFSYNT).','LFRC is within ±5 % uncalibrated, and ±500 ppm after calibration against HFXO.','LFRC has an ultra-low power mode at 0.3 µA instead of 0.7 µA, with a wider ±2000 ppm after calibration. See erratum 209 before you use it.','LFXO typically takes 0.25 s to start. LFCLK runs from LFRC until it is ready.'] },
    ram: { fig: '256 kB', facts: ['Data RAM starts at 0x20000000. The same cells also appear as code RAM.','Slaves 0 to 7 each hold two 4 kB sections. Slave 8 holds six 32 kB sections.','Every section has its own power and retention bits in POWER.RAM[n].','Keeping all 256 kB in System OFF adds about 1.5 µA (1.86 µA against 0.40 µA).','No reset clears RAM, but its content may be corrupted, depending on the reset source.'] },
    flash: { fig: '1 MB', facts: ['256 pages of 4 kB each.','Writes are whole 32-bit words and can only change 1 bits to 0. Only an erase returns bits to 1.','A word takes 41 µs to write. A page takes 85 ms to erase, and the full chip 169 ms.','A word may be written twice before its page must be erased.','Endurance is at least 10,000 cycles. Retention is at least 10 years at 85 °C.','A 2 kB instruction cache can be enabled in NVMC.'] },
    ficr: { facts: ['Starts at 0x10000000 and cannot be erased.','DEVICEID holds a 64-bit unique identifier.','DEVICEADDR holds a 48-bit device address, and DEVICEADDRTYPE says if it is public or random.','INFO.PART reads 0x52840 on this chip.'] },
    approtect: { facts: ['Build codes Fxx and later start protected. Codes up to Dxx start open.','To keep a new chip open, set UICR.APPROTECT to HwDisabled and have firmware write APPROTECT.DISABLE = SwDisable on every boot.','ERASEALL through CTRL-AP opens a locked chip, and erases flash, UICR and RAM.'] },
    spim: { facts: ['Four instances. SPIM0, 1 and 2 reach 8 Mbps. Only SPIM3 goes to 32 Mbps.','Only SPIM3 has hardware chip select, the D/CX line for displays, and IFTIMING.','Set up the pins in GPIO before you enable the peripheral.','Up to 65,535 bytes per transfer.','SPI0 to SPI2 are older versions without EasyDMA. Nordic marks them deprecated.'] },
    lpcomp: { facts: ['Compares with a 15-level fraction of VDD, or with AIN0 or AIN1.','System OFF with LPCOMP wake-up draws 0.86 µA.','Optional 35 mV hysteresis. Start-up takes about 140 µs.','Shares its ID with COMP, so use one or the other.'] },
    temp: { facts: ['Range is −40 to 85 °C.','Accuracy is ±5 °C.','One conversion takes 36 µs. HFXO must run to reach the stated accuracy.','It reads the die, so it is warmer than the room when the chip is busy.'] },
    radio: { facts: ['Bluetooth LE at 125 kbps, 500 kbps, 1 Mbps and 2 Mbps. IEEE 802.15.4 at 250 kbps.','Sensitivity is −95 dBm at 1 Mbps and −103 dBm at 125 kbps.','Transmit power goes up to +8 dBm.','Channel frequency is 2400 + FREQUENCY MHz, from 0 to 100.','It has no direction finding. The nRF52833 does.','HFXO must be running.'] }
  },
  add: {
    aar: { id: 'cryptocell', fam: 'security', name: 'Crypto accelerator', chip: 'CryptoCell 310', sum: 'Hardware for public-key cryptography, hashes, ciphers and random numbers.', fig: 'RSA, ECC, AES', page: 'cryptocell.html', regs: ['CRYPTOCELL'],
      facts: ['Handles RSA up to 2048 bits, elliptic curves from P-192 to P-521, and Curve25519 with Ed25519.','Also does SHA-1, SHA-2 up to 256 bits, HMAC, AES-128, ChaCha20 with Poly1305, and true random numbers.','Use it through Nordic’s crypto library. The specification documents only its ENABLE register.','While ENABLE is 1 the chip cannot go into System ON idle. Turn it off as soon as the work is done.','Its DMA reads and writes RAM only, at most 65,535 bytes at a time. Copy constants out of flash first.'] },
    spis: { id: 'qspi', fam: 'connectivity', name: 'Quad SPI flash', chip: 'QSPI', sum: 'Connects an external flash chip over one, two or four data lines, and can run code from it.', fig: '32 MHz × 4', page: 'qspi.html', regs: ['QSPI'],
      facts: ['SCK runs from 2 to 32 MHz, as 32 MHz / (SCKFREQ + 1). Quad reads reach 16 MB per second.','Execute in place (XIP) maps the external flash into the address space, so the CPU can read data or run code from it. That region is read-only.','Supports 24-bit and 32-bit addresses. Erases are 4 kB, 64 kB or the whole chip.','EasyDMA buffers must be word-aligned in RAM, and lengths must be a multiple of 4.','READY after an erase task means the erase has started, not finished. Poll the flash chip’s status register.','Custom instructions send one opcode with up to 8 data bytes.'] }
  },
  errata: {
    cpu: [[87,'Unexpected wake from System ON Idle when using FPU']],
    gpio: [[81,'PIN_CNF is not retained when in debug interface mode'],[173,'Writes to LATCH register take several CPU cycles to take effect'],[210,'Bits in GPIO LATCH register are incorrectly set to 1'],[277,'Static current is 300 µA higher than expected with PIN_CNF:SENSE enabled']],
    gpiote: [[155,'IN event may occur more than once on input edge']],
    power: [[136,'Bits in RESETREAS are set when they should not be'],[246,'Intermittent extra current consumption when going to sleep']],
    clock: [[36,'Some registers are not reset when expected'],[209,'LFRC ULP mode calibration not functional']],
    debug: [[176,'Flash erase through CTRL-AP fails due to watchdog time-out'],[184,'NVMC erase or write from the external debugger fails when CPU is not halted']],
    flash: [[233,'NVMC READYNEXT not generated'],[242,'NVMC operations during POFWARN cause the CPU to hang']],
    spim: [[174,'SPIM3 events incorrectly connected to the PPI'],[193,'SPIM3 does not generate EVENTS_END and halts if suspended during last byte'],[195,'SPIM3 continues to draw current after disable'],[198,'SPIM3 transmit data might be corrupted']],
    spis: [[214,'Incorrect data transferred'],[270,'Incorrect SPIS timing values']],
    qspi: [[122,'QSPI uses current after being disabled'],[208,'PPI Deactivate task does not switch off all resources'],[215,'Reading QSPI registers after XIP might halt CPU'],[216,'Race condition occurs in XIP'],[244,'External flash and QSPI returns erroneous data when the SoftDevice is running']],
    twim: [[219,'I2C timing spec is violated at 400 kHz']],
    usbd: [[166,'ISO double buffering not functional'],[171,'USB might not power up'],[187,'USB cannot be enabled'],[199,'USBD cannot receive tasks during DMA']],
    nfct: [[190,'Event FIELDDETECTED may be generated too early'],[218,'Frame delay timing is too short after SLP_REQ']],
    i2s: [[55,'RXPTRUPD and TXPTRUPD events asserted after STOP'],[170,'NRF_I2S->PSEL CONNECT fields are not readable'],[194,'STOP task does not switch off all resources'],[196,'PSEL acquires GPIOs regardless of ENABLE']],
    timer: [[78,'High current consumption when using timer STOP task only']],
    rtc: [[20,'Register values are invalid'],[179,'COMPARE event is generated twice from a single RTC compare match']],
    wdt: [[213,'WDT configuration is cleared when entering system OFF']],
    pwm: [[183,'False SEQEND[0] and SEQEND[1] events']],
    saadc: [[212,'Events are not generated when switching from scan mode to no-scan mode with burst enabled'],[237,'TASKS_CALIBRATEOFFSET shall only be used before TASKS_START or after EVENTS_END'],[241,'Static 400 µA current after SAADC is disabled'],[252,'Unexpected behavior when TASKS_CALIBRATEOFFSET is used during sampling'],[266,'Gain error exceeds specified value when using VDD as reference'],[276,'Static 400 µA current after SAADC is disabled in scan mode']],
    comp: [[275,'Static 300 µA current after COMP has been enabled']],
    temp: [[66,'Linearity specification not met with default settings']],
    radio: [[153,'RSSI parameter adjustment'],[172,'Bluetooth Long Range co-channel performance'],[191,'High packet error rate in BLE Long Range mode'],[204,'Switching between TX and RX causes unwanted emissions'],[228,'No interrupt is generated for SYNC event'],[236,'Conversion formulas for RADIO energy related values incorrect in PS'],[243,'T_IFS is inaccurate with Bluetooth Long Range'],[245,'CRC is wrong when data whitening is enabled and address field is included in CRC calculation'],[248,'Reading DTX in MODECNF0 gives incorrect value'],[279,'Bluetooth Coded CI field RFU value is not handled automatically']]
  }
});

const GOTCHAS = gotchas({
  drop: ['fast-spi'],
  change: {
    'low-frequency': { b: 'Up to 21 GPIOs, depending on the package, are marked for standard drive and signals of about 10 kHz or less. Fast edges there disturb the radio. Keep SPI, PWM and UART off them. Use the “Slow only” filter on the pin map to see them.', pins: ['P0.02','P0.03','P0.28','P1.10','P1.15'] },
    'swo-pin': { b: 'SWO shares P1.00 with TRACEDATA0. Parallel trace also takes P0.07, P0.11, P0.12 and P1.09. Nordic suggests P1.00 for external flash as well, so a board with QSPI flash may have it in use.' },
    dcdc: { b: 'This chip has two converters, on DCC (REG1) and DCCH (REG0). Each needs its own external LC filter. The LDOs are the default and work without one, so leave DCDCEN and DCDCEN0 at 0 unless your board has the inductors.' },
    approtect: { b: 'From build code Fxx on, access port protection is active after a reset unless both UICR and firmware disable it. If your debugger is refused, ERASEALL recovers the chip but wipes it.' },
    'flash-stall': { b: 'A page erase takes 85 ms. Plan it around radio events, or split it with partial erase. Flash also wears: count on 10,000 cycles per page.' },
    'sleep-leaks': { b: 'Revision 3 has known extra currents after peripherals were used: 400 µA from SAADC, 300 µA from COMP and 300 µA from GPIO sense, for example. QSPI and SPIM3 also keep drawing current after you disable them. Each has a workaround in Nordic’s errata list.', url: ERR + 'err_840_new.html', src: 'Revision 3 errata' }
  },
  add: {
    'swo-pin': { id: 'qspi-pins', kind: 'pin', t: 'External flash wants particular pins', b: 'QSPI can be routed freely, but Nordic suggests P0.19 for SCK, with P0.18, P0.21, P0.22, P0.23 and P1.00 for chip select and data. Two of these have other jobs: P0.18 is the reset pin and P1.00 is SWO.', pins: ['P0.19','P0.18','P0.21','P0.22','P0.23'], block: 'qspi', page: 'pin.html' },
    'flash-stall': { id: 'cryptocell-on', kind: 'chip', t: 'CryptoCell keeps the chip awake', b: 'While CRYPTOCELL.ENABLE is 1 the chip cannot enter System ON idle, so it draws far more than expected in sleep. Write 0 as soon as the operation has finished.', block: 'cryptocell', page: 'cryptocell.html' }
  }
});

const SPECIAL = { ...window.SPECIAL,
  'DCCH': ['power','DC/DC converter output of REG0. Needs its own external LC filter if you enable that converter.'],
  'DEC2': ['power','1.3 V regulator decoupling.'],
  'DEC5': ['power','1.3 V decoupling on build codes Dxx and earlier. Not connected on Fxx and later.'] };
const lf = 'P0.02 P0.03 P0.09 P0.10 P0.28 P0.29 P0.30 P0.31 P1.01 P1.02 P1.03 P1.04 P1.05 P1.06 P1.07 P1.10 P1.11 P1.12 P1.13 P1.14 P1.15'.split(' ');
const PACKAGES = {
  aqfn: { name: 'aQFN73', code: 'QI', size: '7 × 7 mm', sck: [], lf, pads: pads(`A8=P0.31 A10=P0.29 A12=P0.02 A14=P1.15 A16=P1.13 A18=DEC2 A20=P1.10 A22=VDD A23=XC2 B1=VDD B3=DCC B5=DEC4 B7=VSS B9=P0.30 B11=P0.28 B13=P0.03 B15=P1.14 B17=P1.12 B19=P1.11 B24=XC1
    C1=DEC1 D2=P0.00 D23=DEC3 E24=DEC6 F2=P0.01 F23=VSS_PA G1=P0.26 H2=P0.27 H23=ANT J1=P0.04 J24=P0.10 K2=P0.05 L1=P0.06 L24=P0.09 M2=P0.07 N1=P0.08 N24=DEC5 P2=P1.08 P23=P1.07 R1=P1.09 R24=P1.06 T2=P0.11 T23=P1.05 U1=P0.12 U24=P1.04 V23=P1.03 W1=VDD W24=P1.02 Y2=VDDH Y23=P1.01 AA24=SWDCLK AB2=DCCH
    AC5=DECUSB AC9=P0.14 AC11=P0.16 AC13=P0.18 AC15=P0.19 AC17=P0.21 AC19=P0.23 AC21=P0.25 AC24=SWDIO AD2=VBUS AD4=D- AD6=D+ AD8=P0.13 AD10=P0.15 AD12=P0.17 AD14=VDD AD16=P0.20 AD18=P0.22 AD20=P0.24 AD22=P1.00 AD23=VDD EP=VSS`) },
  qfn: { name: 'QFN48', code: 'QF', size: '6 × 6 mm', sck: [], lf: 'P0.09 P0.10 P1.15 P0.03 P0.02 P0.28 P0.29 P0.30 P0.31'.split(' '), pads: pads(`1=DEC1 2=P0.00 3=P0.01 4=P0.04 5=P0.05 6=P0.07 7=P0.08 8=P1.08 9=P1.09 10=P0.11 11=P0.12 12=VDD 13=P0.13 14=P0.14 15=P0.17 16=P0.18 17=VDD 18=P0.19 19=P0.20 20=P0.21 21=P0.22 22=P0.23 23=P0.24 24=P1.00
    25=VDD 26=SWDIO 27=SWDCLK 28=NC 29=P0.09 30=P0.10 31=ANT 32=VSS_PA 33=DEC6 34=DEC3 35=XC1 36=XC2 37=VDD 38=P1.15 39=P0.03 40=P0.02 41=P0.28 42=P0.29 43=P0.30 44=P0.31 45=VSS 46=DEC4 47=DCC 48=VDD EP=VSS`) },
  wlcsp: { name: 'WLCSP', code: 'CK', size: '3.5 × 3.6 mm', sck: [], lf, grid: [10, 'ABCDEFGHJK'], pads: pads(`A1=XC1 A2=XC2 A3=P1.11 A4=P1.13 A5=P0.03 A6=P0.28 A7=P0.30 A8=DEC4 A9=DCC A10=DEC1 B3=VDD B4=P1.10 B5=P1.14 B6=P0.02 B7=VSS B8=VDD B9=P0.00 B10=P0.01 C1=VSS_PA C2=DEC6 C4=VSS C5=P1.12 C6=P1.15 C7=P0.29 C8=P0.31 C9=P0.26 C10=P0.04
    D3=VSS D4=VSS D5=VSS D6=VSS D7=VSS D8=VSS D9=P0.27 D10=P0.05 E1=ANT E2=P0.10 E3=P1.06 E4=VSS E5=VSS E6=VSS E7=VSS E8=VSS E9=P0.06 E10=P0.08 F1=P0.09 F2=DEC5 F3=P1.03 F4=VSS F5=VSS F6=VSS F7=VSS F8=VSS F9=P0.07 F10=P1.09
    G1=P1.07 G2=P1.05 G3=P1.02 G4=VSS G5=VSS G6=VSS G7=VSS G8=VSS G9=P1.08 G10=P0.12 H1=P1.04 H2=SWDCLK H4=P0.24 H5=P0.23 H6=P0.16 H7=P0.13 H8=P0.11 H9=DCCH H10=VDD J1=P1.01 J2=SWDIO J3=P1.00 J4=P0.21 J5=P0.20 J6=P0.17 J7=P0.14 J8=D- J9=VBUS J10=VDDH K1=VDD K2=P0.25 K3=P0.22 K4=P0.19 K5=VDD K6=P0.18 K7=P0.15 K8=D+ K9=DECUSB K10=VSS`) }
};

const region = (n, x) => ({ ...window.REGIONS.find(r => r.n === n), ...x });
window.CHIPS.push({
  id: 'nrf52840', name: 'nRF52840', num: '840', prefix: '840-', rev: 3, pages: 256, p1: 16, currents: 'chapters/current_consumption/doc/frontpage.html', kit: ['dk840', 'nRF52840 DK'],
  lede: 'A 64 MHz Arm Cortex-M4 with Bluetooth LE, Thread, Zigbee, NFC and USB. It has the most memory of the three chips on this site, and adds a crypto accelerator and an interface for external flash.',
  stats: [['64 MHz', 'Cortex-M4 with FPU'], ['1 MB', 'flash'], ['256 kB', 'RAM'], ['48', 'GPIO pins'], ['8', 'analog inputs'], ['+8 dBm', 'top radio output'], ['2 Mbps', 'Bluetooth LE'], ['1.7–5.5 V', 'supply range'], ['0.4 µA', 'System OFF']],
  bite: ['regout0', 'nfc-pins', 'low-frequency', 'cryptocell-on', 'approtect'],
  PS, ERR, BLOCKS, SPECIAL, GPIO_FN: window.GPIO_FN, PACKAGES, GOTCHAS, INST: window.NRF_INSTANCES_840, REGS: window.NRF_REGS_840,
  REGIONS: [region('Flash', { e: 0x000FFFFF, s: '1 MB' }), region('Code RAM', { e: 0x0083FFFF, s: '256 kB' }), region('FICR'), region('UICR'),
    { a: 0x12000000, e: 0x19FFFFFF, n: 'External flash (XIP)', s: '128 MB', d: 'A flash chip on QSPI, seen as read-only memory. Set up QSPI before you read here.', block: 'qspi' },
    region('Data RAM', { e: 0x2003FFFF, s: '256 kB' }), region('APB peripherals'), region('GPIO ports'),
    { a: 0x5002A000, e: 0x5002AFFF, n: 'CryptoCell', s: 'on AHB', d: 'The crypto accelerator. Only its ENABLE register is documented.', block: 'cryptocell' }, region('Arm private peripherals')],
  CURRENTS: [
    { id: 'tx8', n: 'Radio sending at +8 dBm', v: 16400, d: 'BLE 1 Mbps, DC/DC on', act: 1 },
    { id: 'cpurx', n: 'CPU busy and radio receiving', v: 8600, d: 'BLE 1 Mbps, DC/DC on', act: 1 },
    { id: 'cputx', n: 'CPU busy and radio sending at 0 dBm', v: 8100, d: 'BLE 1 Mbps, DC/DC on', act: 1 },
    { id: 'tx0', n: 'Radio sending at 0 dBm', v: 6400, d: 'BLE 1 Mbps, DC/DC on', act: 1 },
    { id: 'rx', n: 'Radio receiving', v: 6260, d: 'BLE 1 Mbps, DC/DC on', act: 1 },
    { id: 'cpu', n: 'CPU running from flash', v: 3300, d: 'CoreMark at 64 MHz, HFXO, DC/DC on', act: 1 },
    { id: 'cpuram', n: 'CPU running from RAM', v: 2800, d: 'CoreMark at 64 MHz, HFXO, DC/DC on', act: 1 },
    { id: 'gpiote', n: 'System ON, waiting for a GPIOTE input event', v: 17.37, d: 'All RAM kept' },
    { id: 'rtc', n: 'System ON, RTC running, all RAM kept', v: 3.16, d: 'The usual sleep state between events' },
    { id: 'port', n: 'System ON, waiting for a PORT event', v: 2.36, d: 'All RAM kept' },
    { id: 'offram', n: 'System OFF, all RAM kept', v: 1.86, d: 'Wakes on reset' },
    { id: 'rtcoff', n: 'System ON, RTC running, no RAM kept', v: 1.5, d: 'Wakes on any event' },
    { id: 'on', n: 'System ON, no RAM kept', v: 0.97, d: 'Wakes on any event' },
    { id: 'lp', n: 'System OFF, LPCOMP on', v: 0.86, d: 'Wakes when an analog level crosses' },
    { id: 'off', n: 'System OFF', v: 0.4, d: 'Wakes on reset. No RAM kept' }
  ],
  RATINGS: [
    { ...window.RATINGS[0], r: [...window.RATINGS[0].r.filter(r => !/^(Extended|Junction)/.test(r[0])), ['Junction temperature','','','90 °C']] },
    { t: 'Absolute maximum ratings', page: 'abs_max_ratings.html', h: ['Parameter','Min','Max'], r: [['VDD','−0.3 V','3.9 V'],['VDDH','−0.3 V','5.8 V'],['VBUS','−0.3 V','5.8 V'],['I/O pin, VDD up to 3.6 V','−0.3 V','VDD + 0.3 V'],['I/O pin, VDD above 3.6 V','−0.3 V','3.9 V'],['NFC antenna pin current','','80 mA'],['Radio input level','','10 dBm'],['Storage temperature','−40 °C','125 °C'],['ESD, human body model (aQFN73)','','2 kV'],['ESD, human body model (QFN48)','','4 kV'],['ESD, human body model (WLCSP)','','1 kV'],['ESD, charged device (aQFN73)','','450 V'],['ESD, charged device (QFN48)','','1 kV'],['ESD, charged device (WLCSP)','','500 V']] },
    window.RATINGS[2],
    { t: 'Clock accuracy and start-up', page: 'clock.html', h: ['Parameter','Typical','Max'], r: [['HFINT tolerance','±1.5 %','±8 %'],['HFXO tolerance for BLE, packets over 200 bytes','','±30 ppm'],['HFXO tolerance for BLE, packets up to 200 bytes','','±40 ppm'],['HFXO tolerance for proprietary radio','','±60 ppm'],['HFXO standby current, 3.2 × 2.5 mm crystal','80 µA',''],['LFXO tolerance for BLE','','±500 ppm'],['LFXO run current','0.23 µA',''],['LFXO start-up time','0.25 s',''],['LFRC tolerance, uncalibrated','','±5 %'],['LFRC tolerance, calibrated','','±500 ppm'],['LFRC run current','0.7 µA',''],['LFRC tolerance, ultra-low power mode, calibrated','','±2000 ppm'],['LFRC run current, ultra-low power mode','0.3 µA','']] }
  ],
  CLK: clock({})
});
}
