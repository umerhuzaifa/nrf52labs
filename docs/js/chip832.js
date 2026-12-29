/* The nRF52832. Facts are summarised from Nordic's nRF52832 Product Specification. */
{
const { blocks, gotchas, clock, pads } = window.chipFrom;
const PS = 'https://docs.nordicsemi.com/r/bundle/ps_nrf52832/page/', ERR = 'https://docs.nordicsemi.com/r/bundle/errata_nrf52832_rev3/page/err/nrf52832/rev3/latest/';

const BLOCKS = blocks({
  drop: ['usbd', 'acl'],
  change: {
    cpu: { facts: ['Runs the Thumb-2 instruction set at 64 MHz.','Scores 215 CoreMark from flash with the instruction cache on, which is 3.36 CoreMark per MHz.','Has 37 interrupt vectors and 3 priority bits, so 8 priority levels.','Code in RAM runs with 0 wait states. Flash needs up to 2 with the cache off, or 3 on a miss with the cache on.','An FPU exception raises the FPU interrupt. Clear the exception bits in FPSCR to release the interrupt line.'] },
    gpio: { sum: '32 general-purpose pins in one port. Most digital peripherals can be routed to any of them.', fig: '32 pins', facts: ['There is one port, P0, with pins P0.00 to P0.31.','After reset a pin is an input with its buffer disconnected, no pull, standard drive and sensing off (PIN_CNF = 0x00000002).','Eight drive modes combine standard, high and disconnected drive for the 0 and 1 levels.','Internal pull-up and pull-down are 11 to 16 kΩ, typically 13 kΩ.','SENSE on a pin raises DETECT, which can wake the chip from System OFF.'] },
    gpiote: { facts: ['Each of the 8 channels owns one pin. Do not give the same pin to two channels.','SET and CLR tasks have fixed actions. OUT can set, clear or toggle.','IN events fire on a rising edge, a falling edge or any change.','The PORT event uses GPIO DETECT and is the low-power choice for waking from sleep.','While a channel controls a pin, normal GPIO writes to that pin do nothing.'] },
    power: { sum: 'Regulator, sleep modes, RAM retention, reset reasons and supply supervision.', fig: '0.3 µA OFF', facts: ['One supply, VDD, from 1.7 to 3.6 V. There is no high voltage input.','The regulator starts as an LDO. It can run as a DC/DC converter if the board has the external LC filter.','System OFF wakes on a GPIO DETECT, LPCOMP, an NFC field or a reset, and restarts the firmware.','The power-fail comparator warns at 1.7 V to 2.8 V in 0.1 V steps.','RESETREAS records why the chip last reset. GPREGRET and GPREGRET2 can each pass a byte to the next boot.'] },
    clock: { facts: ['HFCLK comes from the internal oscillator (HFINT, ±1.5 % typical) until you start the crystal oscillator (HFXO).','The crystal is 32 MHz and the oscillator output is 64 MHz.','LFCLK is 32.768 kHz from LFRC (the default), a crystal (LFXO) or synthesised from HFCLK (LFSYNT).','LFRC is within ±2 % uncalibrated, and ±250 ppm after calibration against HFXO.','LFXO typically takes 0.25 s to start. LFCLK runs from LFRC until it is ready.'] },
    easydma: { facts: ['There is no central DMA controller. Each peripheral has its own pointer (PTR), length (MAXCNT) and count (AMOUNT) registers.','On UARTE, SPIM, SPIS and TWIM the length is 8 bits, so one transfer moves at most 255 bytes.','EasyDMA cannot read flash. Copy constants to RAM before you send them.','A pointer outside RAM can cause a HardFault or corrupt memory.','ArrayList mode steps through buffers that sit one after another in RAM. Use it for transfers longer than 255 bytes.'] },
    debug: { facts: ['Debugging needs two dedicated pins, SWDIO and SWDCLK.','Parallel trace uses TRACECLK and TRACEDATA0 to 3. Serial trace uses SWO, which shares P0.18 with TRACEDATA0.','ETM instruction trace works only in parallel mode.','CTRL-AP stays reachable on a protected chip and offers ERASEALL.','Debug interface mode raises power use, so do not measure sleep current with a debugger attached.'] },
    ram: { fig: '64 kB', facts: ['Data RAM starts at 0x20000000. The same cells also appear as code RAM.','The QFAA and CIAA versions have 64 kB. The QFAB version has 32 kB.','RAM is split into slaves of two 4 kB sections each. Every section has its own power and retention bits in POWER.RAM[n].','Keeping all 64 kB in System OFF adds about 0.4 µA (0.7 µA against 0.3 µA).','No reset clears RAM, but its content may be corrupted, depending on the reset source.'] },
    flash: { facts: ['128 pages of 4 kB each. The QFAB version has 256 kB, so 64 pages.','Writes are whole 32-bit words and can only change 1 bits to 0. Only an erase returns bits to 1.','A word takes up to 338 µs to write. A page takes up to 89.7 ms to erase, and the full chip 295.3 ms.','A page is split into 8 blocks. Each block takes at most 181 writes before the page must be erased.','Endurance is at least 10,000 cycles. Retention is at least 10 years at 85 °C.','A 2 kB instruction cache can be enabled in NVMC. There is no partial erase.'] },
    ficr: { facts: ['Starts at 0x10000000 and cannot be erased.','DEVICEID holds a 64-bit unique identifier.','DEVICEADDR holds a 48-bit device address, and DEVICEADDRTYPE says if it is public or random.','INFO.PART reads 0x52832 on this chip.'] },
    uicr: { sum: 'Non-volatile settings read at boot: reset pin, NFC pins and protection.', facts: ['Written like flash, and takes effect only after a reset.','PSELRESET[0] and [1] must hold the same value to enable the reset pin, P0.21.','NFCPINS decides if P0.09 and P0.10 are antenna pins (the default) or GPIO.','APPROTECT controls whether a debugger can read the chip.'] },
    ecb: { fig: '6 µs/block' },
    ccm: { facts: ['Payloads go up to 27 bytes in default mode and 251 bytes with the extended length field.','Works at 1 Mbps and 2 Mbps. The setting must match the radio.','Shares the AES core and its ID with AAR, so the two cannot run at the same time.'] },
    aar: { facts: ['Tests up to 16 identity resolving keys. Eight keys take about 48 µs.','It only resolves addresses. Use ECB to generate one.','Shares its ID with CCM, so the two cannot run at the same time.'] },
    approtect: { facts: ['Build codes Gxx and later start protected. Codes up to Fxx start open.','To keep a new chip open, set UICR.APPROTECT to HwDisabled and have firmware write APPROTECT.DISABLE = SwDisable on every boot.','ERASEALL through CTRL-AP opens a locked chip, and erases flash, UICR and RAM.'] },
    uarte: { chip: 'UARTE', facts: ['One instance only. Baud rates run from 1200 to 1 Mbps.','Optional parity and CTS/RTS. There is always one stop bit.','Up to 255 bytes per transfer.','After RTS goes inactive the receiver can still accept four bytes.','Stop the transmitter and receiver before disabling the peripheral, or it will not reach its lowest power.','UART0 is the older version without EasyDMA. Nordic marks it deprecated.'] },
    spim: { chip: 'SPIM ×3', fig: '8 Mbps', facts: ['Three instances, all up to 8 Mbps.','There is no hardware chip select. Drive CSN from a GPIO.','Set up the pins in GPIO before you enable the peripheral.','Up to 255 bytes per transfer. Use an ArrayList for more.','SPI0 to SPI2 are older versions without EasyDMA. Nordic marks them deprecated.'] },
    lpcomp: { fig: '1.9 µA OFF', facts: ['Compares with a 15-level fraction of VDD, or with AIN0 or AIN1.','System OFF with LPCOMP wake-up draws 1.9 µA.','Optional hysteresis, typically 30 mV.','Shares its ID with COMP, so use one or the other.'] },
    pdm: { facts: ['Two microphones can share one data line as left and right.','The clock is 1.000, 1.032 or 1.067 MHz, always at ratio 64.','Gain adjusts from −20 to +20 dB in 0.5 dB steps.','Discard about the first 50 samples after starting.'] },
    pwm: { chip: 'PWM ×3', fig: '12 outputs', facts: ['Three instances with four channels each. The channels of one instance share a period.','A 15-bit counter runs edge-aligned (up) or centre-aligned (up and down).','Duty cycles are read from RAM by EasyDMA, in two sequences that can loop.','Bit 15 of each value sets the polarity. Bits 0 to 14 hold the duty.','In WaveForm mode the period is also read from RAM, which leaves three channels.'] },
    saadc: { facts: ['8, 10 or 12 bits, or 14 bits with oversampling.','Eight single-ended or four differential channels on AIN0 to AIN7. It can also measure VDD.','With the 0.6 V reference and gain 1/6, full scale is 3.6 V.','The acquisition time must suit the source: 3 µs for up to 10 kΩ, 40 µs for up to 800 kΩ.','Typical effective resolution is 9 bits. The converter draws about 700 µA while it runs.'] },
    temp: { facts: ['Range is −40 to 85 °C.','Accuracy is ±5 °C.','One conversion takes 36 µs. HFXO must run to reach the stated accuracy.','It reads the die, so it is warmer than the room when the chip is busy.'] },
    radio: { sum: 'Bluetooth LE and Nordic proprietary modes at 1 and 2 Mbps.', fig: '+4 dBm', facts: ['Bluetooth LE at 1 Mbps and 2 Mbps. There is no Long Range and no IEEE 802.15.4, so no Thread or Zigbee.','Sensitivity is −96 dBm at 1 Mbps.','Transmit power runs from −20 to +4 dBm.','Channel frequency is 2400 + FREQUENCY MHz, from 0 to 100. The MAP bit moves the range down to 2360 MHz.','HFXO must be running.'] }
  },
  add: { uicr: { id: 'bprot', fam: 'memory', name: 'Block protection', chip: 'BPROT', sum: 'Locks 4 kB blocks of flash against writing and erasing until the next reset.', fig: '128 blocks', page: 'bprot.html', regs: ['BPROT'],
    facts: ['Each of the 128 blocks covers one 4 kB flash page and has one bit in CONFIG0 to CONFIG3.','Writing a 1 protects a block. Only a reset takes the protection away.','Writing or erasing a protected block causes a hard fault.','It guards against writes only. The nRF52833 and nRF52840 have ACL, which can block reads too.','DISABLEINDEBUG starts at 1, so blocks are not protected while a debugger is connected.'] } },
  errata: {
    cpu: [[87,'Unexpected wake from System ON Idle when using FPU']],
    gpio: [[81,'PIN_CNF is not retained when in debug interface mode'],[173,'Writes to LATCH register take several CPU cycles to take effect'],[210,'Bits in GPIO LATCH register are incorrectly set to 1'],[277,'Static current is 300 µA higher than expected with PIN_CNF:SENSE enabled']],
    gpiote: [[89,'Static 400 µA current while using GPIOTE'],[97,'High current consumption in System ON Idle mode'],[155,'IN event may occur more than once on input edge'],[156,'Some CLR tasks give unintentional behavior']],
    power: [[15,'RAM[x].POWERSET/CLR read as zero'],[136,'Bits in RESETREAS are set when they should not be'],[262,'CPU does not resume execution after CPU IDLE']],
    clock: [[31,'Calibration values are not correctly loaded from FICR at reset'],[36,'Some registers are not reset when expected'],[68,'EVENTS_HFCLKSTARTED can be generated before HFCLK is stable'],[77,'RC oscillator is not calibrated when first started'],[101,'Sleep current increases after soft reset'],[132,'The LFRC oscillator might not start'],[146,'LFRC frequency deviation'],[192,'LFRC frequency offset after calibration'],[201,'EVENTS_HFCLKSTARTED might be generated twice']],
    easydma: [[109,'DMA access transfers might be corrupted']],
    debug: [[176,'Flash erase through CTRL-AP fails due to watchdog time-out']],
    mwu: [[75,'Increased current consumption']],
    ram: [[108,'RAM content cannot be trusted upon waking up from System ON Idle or System OFF mode'],[220,'RAM is not ready when written']],
    spim: [[58,'An additional byte is clocked out when RXD.MAXCNT = 1']],
    twim: [[149,'First clock pulse after clock stretching may be too long or too short'],[219,'I2C timing spec is violated at 400 kHz']],
    twis: [[83,'STOPPED event occurs twice if the STOP task is triggered during a transaction']],
    nfct: [[64,'Only full bytes can be received or transmitted, but supports 4-bit frame transmit'],[67,'Some events cannot be used with the PPI'],[72,'TASKS_ACTIVATE cannot be used with the PPI'],[79,'A false EVENTS_FIELDDETECTED event occurs after the field is lost'],[141,'HFCLK not stopped when entering SENSE mode'],[218,'Frame delay timing is too short after SLP_REQ']],
    i2s: [[51,'Aligned stereo slave mode does not work'],[54,'Wrong LRCK polarity in Aligned mode'],[55,'RXPTRUPD and TXPTRUPD events asserted after STOP'],[194,'STOP task does not switch off all resources'],[196,'PSEL acquires GPIOs regardless of ENABLE']],
    timer: [[78,'High current consumption when using timer STOP task only']],
    rtc: [[20,'Register values are invalid'],[179,'COMPARE event is generated twice from a single RTC compare match']],
    wdt: [[88,'Increased current consumption when configured to pause in System ON idle'],[213,'WDT configuration is cleared when entering system OFF']],
    pwm: [[183,'False SEQEND[0] and SEQEND[1] events']],
    saadc: [[74,'Started events fires prematurely'],[86,'Triggering START task after offset calibration may write a sample to RAM'],[150,'EVENT_STARTED does not fire'],[178,'END event firing too early'],[212,'Events are not generated when switching from scan mode to no-scan mode with burst enabled'],[241,'Static 400 µA current after SAADC is disabled'],[252,'Unexpected behavior when TASKS_CALIBRATEOFFSET is used during sampling'],[266,'Gain error exceeds specified value when using VDD as reference'],[276,'Static 400 µA current after SAADC is disabled in scan mode']],
    comp: [[12,'Reference ladder is not correctly calibrated'],[84,'ISOURCE not functional'],[113,'Single-ended mode with external reference is not functional'],[275,'Static 300 µA current after COMP has been enabled']],
    lpcomp: [[76,'READY event is set sooner than it should']],
    temp: [[66,'Linearity specification not met with default settings']],
    radio: [[91,'Radio performance using CSP package version'],[138,'Spurious emission on GPIO exceeds limits in radiated tests'],[143,'False CRC failures on specific addresses'],[182,'Fixes for anomalies #102, #106, and #107 do not take effect'],[204,'Switching between TX and RX causes unwanted emissions'],[245,'CRC is wrong when data whitening is enabled and address field is included in CRC calculation']]
  }
});

const GOTCHAS = gotchas({
  drop: ['fast-spi', 'regout0'],
  change: {
    'reset-pin': { b: 'P0.21 works as nRESET only after both UICR.PSELRESET registers hold the same pin setting and the chip has reset. Until then it is an ordinary GPIO, so a reset button on a new board has no effect.', pins: ['P0.21'] },
    'low-frequency': { b: 'P0.22 to P0.31 are marked for standard drive and signals of about 10 kHz or less. Fast edges there disturb the radio. Keep SPI, PWM and UART off them. Use the “Slow only” filter on the pin map to see them.', pins: ['P0.22','P0.23','P0.28','P0.31'] },
    'swo-pin': { t: 'Trace output takes P0.18', b: 'SWO shares P0.18 with TRACEDATA0. Parallel trace also takes P0.14, P0.15, P0.16 and P0.20. Keep them free if you plan to trace.', pins: ['P0.18','P0.14','P0.15','P0.16','P0.20'] },
    'not-5v': { t: 'Nothing on this chip takes 5 V', b: 'The absolute maximum on a pin is VDD + 0.3 V, and never above 3.9 V. The supply itself must stay at or below 3.6 V, so a USB or 5 V rail needs a regulator first. Use a level shifter for 5 V parts.' },
    dcdc: { b: 'The converter needs an external LC filter on DCC. The LDO is the default and works without it, so leave DCDCEN at 0 unless your board has the inductor.' },
    hfxo: { t: 'Radio and NFC need the crystal started', b: 'After reset the chip runs on its internal oscillator. Trigger HFCLKSTART and wait for the crystal before using the radio or activating NFC. A SoftDevice or an RTOS radio stack normally does this for you.' },
    'shared-id': { b: 'SPIM0, SPIS0, TWIM0 and TWIS0 sit at the same address, and only one can run at a time. The same goes for instance 1, for COMP with LPCOMP, and for AAR with CCM. SPIM2 shares with no I²C block, so it is a good choice when you need both buses.' },
    approtect: { b: 'From build code Gxx on, access port protection is active after a reset unless both UICR and firmware disable it. If your debugger is refused, ERASEALL recovers the chip but wipes it.' },
    'flash-stall': { b: 'A page erase takes up to 89.7 ms, and this chip has no partial erase to split it. Plan it around radio events. Flash also wears: count on 10,000 cycles per page.' },
    'sleep-leaks': { b: 'Revision 3 has known extra currents after peripherals were used: 400 µA from SAADC, 400 µA from GPIOTE, 300 µA from COMP and 300 µA from GPIO sense, for example. Each has a workaround in Nordic’s errata list.', url: ERR + 'err_832_new.html', src: 'Revision 3 errata' }
  },
  add: {
    'dma-flash': { id: 'dma-255', kind: 'chip', t: 'One DMA transfer stops at 255 bytes', b: 'MAXCNT is only 8 bits wide on UARTE, SPIM, SPIS and TWIM. Write 256 and the register keeps 0, so nothing is sent. Split long transfers, or use an ArrayList. Code moved from the nRF52833 or nRF52840 often trips on this, because their limit is 65,535.', block: 'easydma', page: 'uarte.html' },
    'flash-stall': { id: 'bprot-debug', kind: 'chip', t: 'Block protection is off while you debug', b: 'BPROT.DISABLEINDEBUG starts at 1, so protected flash can still be written with a debugger connected. Write 0 to it if you want to test your protection.', block: 'bprot', page: 'bprot.html' }
  }
});

const SPECIAL = {
  'VDD': ['power','Supply, 1.7 to 3.6 V.'], 'VSS': ['power','Ground.'], 'VSS_PA': ['power rf','Ground for the radio.'],
  'DCC': ['power','DC/DC converter output. Needs the external LC filter if you enable the converter.'],
  'DEC1': ['power','0.9 V regulator decoupling.'], 'DEC2': ['power','1.3 V regulator decoupling, for the radio supply.'], 'DEC3': ['power','Supply decoupling.'],
  'DEC4': ['power','1.3 V regulator decoupling. Input from the DC/DC converter, or output of the 1.3 V LDO.'],
  'ANT': ['rf','Single-ended antenna connection. The balun is on the chip.'], 'XC1': ['clock','32 MHz crystal.'], 'XC2': ['clock','32 MHz crystal.'],
  'SWDIO': ['debug','Serial wire debug data.'], 'SWDCLK': ['debug','Serial wire debug clock.'], 'NC': ['nc','No connection. Leave it unconnected.']
};
const GPIO_FN = {
  'P0.00': [['clock','XL1, 32.768 kHz crystal']], 'P0.01': [['clock','XL2, 32.768 kHz crystal']],
  'P0.02': [['analog','AIN0']], 'P0.03': [['analog','AIN1']], 'P0.04': [['analog','AIN2']], 'P0.05': [['analog','AIN3']],
  'P0.28': [['analog','AIN4']], 'P0.29': [['analog','AIN5']], 'P0.30': [['analog','AIN6']], 'P0.31': [['analog','AIN7']],
  'P0.09': [['nfc','NFC1, antenna']], 'P0.10': [['nfc','NFC2, antenna']], 'P0.21': [['reset','nRESET, if set in UICR']],
  'P0.20': [['debug','TRACECLK']], 'P0.18': [['debug','TRACEDATA0 or SWO']], 'P0.16': [['debug','TRACEDATA1']], 'P0.15': [['debug','TRACEDATA2']], 'P0.14': [['debug','TRACEDATA3']]
};
const lf = [22, 23, 24, 25, 26, 27, 28, 29, 30, 31].map(n => 'P0.' + n);
const PACKAGES = {
  qfn: { name: 'QFN48', code: 'QF', size: '6 × 6 mm', sck: [], lf, pads: pads(`1=DEC1 2=P0.00 3=P0.01 4=P0.02 5=P0.03 6=P0.04 7=P0.05 8=P0.06 9=P0.07 10=P0.08 11=P0.09 12=P0.10 13=VDD 14=P0.11 15=P0.12 16=P0.13 17=P0.14 18=P0.15 19=P0.16 20=P0.17 21=P0.18 22=P0.19 23=P0.20 24=P0.21
    25=SWDCLK 26=SWDIO 27=P0.22 28=P0.23 29=P0.24 30=ANT 31=VSS 32=DEC2 33=DEC3 34=XC1 35=XC2 36=VDD 37=P0.25 38=P0.26 39=P0.27 40=P0.28 41=P0.29 42=P0.30 43=P0.31 44=NC 45=VSS 46=DEC4 47=DCC 48=VDD EP=VSS`) },
  wlcsp: { name: 'WLCSP', code: 'CI', size: '3.0 × 3.2 mm', sck: [], lf, grid: [7, 'ABCDEFGH'], pads: pads(`A1=XC2 A2=DEC2 A3=P0.28 A4=P0.29 A5=P0.30 A6=DEC4 A7=VDD B2=XC1 B3=P0.25 B4=P0.27 B5=P0.31 B6=DCC B7=DEC1 C2=DEC3 C3=NC C4=VSS C5=VSS C6=P0.02 C7=P0.01 D1=ANT D2=VSS_PA D3=P0.26 D6=P0.03 D7=P0.00
    E1=P0.24 E2=P0.23 E3=VSS E6=P0.04 E7=P0.05 F1=SWDCLK F2=P0.22 F3=P0.19 F4=P0.11 F5=VSS F6=P0.07 F7=P0.06 G1=SWDIO G2=P0.20 G3=P0.17 G4=P0.13 G5=P0.10 G6=P0.09 G7=P0.08 H1=P0.21 H2=P0.18 H3=P0.16 H4=P0.15 H5=P0.14 H6=P0.12 H7=VDD`) }
};

const region = (n, x) => ({ ...window.REGIONS.find(r => r.n === n), ...x });
window.CHIPS.push({
  id: 'nrf52832', name: 'nRF52832', num: '832', prefix: '832-', rev: 3, pages: 128, p1: 0, currents: 'pmu.html', kit: ['dk', 'nRF52 DK'],
  lede: 'A 64 MHz Arm Cortex-M4 with Bluetooth LE and NFC. It is the oldest of the three chips on this site, with one port, one UART and no USB.',
  stats: [['64 MHz', 'Cortex-M4 with FPU'], ['512 kB', 'flash (256 kB on QFAB)'], ['64 kB', 'RAM (32 kB on QFAB)'], ['32', 'GPIO pins'], ['8', 'analog inputs'], ['+4 dBm', 'top radio output'], ['2 Mbps', 'Bluetooth LE'], ['1.7–3.6 V', 'supply range'], ['0.3 µA', 'System OFF']],
  bite: ['dma-255', 'nfc-pins', 'low-frequency', 'dma-flash', 'approtect'],
  PS, ERR, BLOCKS, SPECIAL, GPIO_FN, PACKAGES, GOTCHAS, INST: window.NRF_INSTANCES_832, REGS: window.NRF_REGS_832,
  REGIONS: [region('Flash'), region('Code RAM', { e: 0x0080FFFF, s: '64 kB' }), region('FICR'), region('UICR'), region('Data RAM', { e: 0x2000FFFF, s: '64 kB' }), region('APB peripherals'), region('GPIO ports', { n: 'GPIO port', d: 'P0 at 0x50000000.' }), region('Arm private peripherals')],
  CURRENTS: [
    { id: 'cputx', n: 'CPU busy and radio sending at 0 dBm', v: 9200, d: 'BLE 1 Mbps, DC/DC on', act: 1 },
    { id: 'cpurx', n: 'CPU busy and radio receiving', v: 9200, d: 'BLE 1 Mbps, DC/DC on', act: 1 },
    { id: 'tx0', n: 'Radio sending at 0 dBm', v: 7100, d: 'BLE 1 Mbps, DC/DC on', act: 1 },
    { id: 'rx', n: 'Radio receiving', v: 6500, d: 'BLE 1 Mbps, DC/DC on', act: 1 },
    { id: 'cpu', n: 'CPU running from flash', v: 3700, d: 'CoreMark at 64 MHz, HFXO, DC/DC on', act: 1 },
    { id: 'cpuram', n: 'CPU running from RAM', v: 3300, d: 'CoreMark at 64 MHz, HFXO, DC/DC on', act: 1 },
    { id: 'rtc', n: 'System ON, RTC running, no RAM kept', v: 1.9, d: 'The usual sleep state between events' },
    { id: 'lp', n: 'System OFF, LPCOMP on', v: 1.9, d: 'Wakes when an analog level crosses' },
    { id: 'onram', n: 'System ON, all 64 kB of RAM kept', v: 1.5, d: 'Wakes on any event' },
    { id: 'on', n: 'System ON, no RAM kept', v: 1.2, d: 'Wakes on any event' },
    { id: 'offram', n: 'System OFF, all 64 kB of RAM kept', v: 0.7, d: 'Wakes on reset' },
    { id: 'nfc', n: 'System OFF, waiting for an NFC field', v: 0.7, d: 'No RAM kept' },
    { id: 'off', n: 'System OFF', v: 0.3, d: 'Wakes on reset. No RAM kept' }
  ],
  RATINGS: [
    { t: 'Recommended operating conditions', page: 'recommended_op_conditions.html', h: ['Parameter','Min','Nominal','Max'], r: [['VDD supply','1.7 V','3.0 V','3.6 V'],['VDD rise time, 0 to 1.7 V','','','60 ms'],['Operating temperature','−40 °C','25 °C','85 °C']] },
    { t: 'Absolute maximum ratings', page: 'abs_max_ratings.html', h: ['Parameter','Min','Max'], r: [['VDD','−0.3 V','3.9 V'],['I/O pin, VDD up to 3.6 V','−0.3 V','VDD + 0.3 V'],['I/O pin, VDD above 3.6 V','−0.3 V','3.9 V'],['NFC antenna pin current','','80 mA'],['Radio input level','','10 dBm'],['Storage temperature','−40 °C','125 °C'],['ESD, human body model (QFN48)','','4 kV'],['ESD, human body model (WLCSP)','','2 kV'],['ESD, charged device (QFN48)','','1 kV'],['ESD, charged device (WLCSP)','','500 V']] },
    window.RATINGS[2],
    { t: 'Clock accuracy and start-up', page: 'clock.html', h: ['Parameter','Typical','Max'], r: [['HFINT tolerance','±1.5 %','±6 %'],['HFINT start-up time','3 µs',''],['HFXO tolerance for BLE','','±40 ppm'],['HFXO tolerance for proprietary radio','','±60 ppm'],['HFXO standby current','50 µA',''],['HFXO run current','250 µA',''],['HFXO start-up time','0.36 ms',''],['LFXO tolerance for BLE','','±250 ppm'],['LFXO run current','0.25 µA',''],['LFXO start-up time','0.25 s',''],['LFRC tolerance, uncalibrated','','±2 %'],['LFRC tolerance, calibrated','','±250 ppm'],['LFRC run current','0.6 µA','']] }
  ],
  CLK: clock({ nodes: { xo: [2, 1, 'Radio, NFC', 'need HFXO running'] }, say: {
    hfint: 'HFINT is what the chip boots on. It starts fast and is accurate to ±1.5 % (typical), which is too coarse for the radio.', hfxo: 'HFXO is the crystal oscillator. Start it with HFCLKSTART. The radio and an active NFC tag depend on it.',
    lfrc: 'LFRC needs no parts. Calibrate it against HFXO to get within ±250 ppm.', lfxo: 'LFXO uses 0.25 µA against 0.6 µA for LFRC and is more accurate, but costs a crystal and two pins.' } })
});
}
