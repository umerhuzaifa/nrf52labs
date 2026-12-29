/* Content for the nRF52833 interactive datasheet.
   Facts are summarised from Nordic's nRF52833 Product Specification; `page` names the
   chapter each block was taken from, so every entry links back to its source. */
window.PS = 'https://docs.nordicsemi.com/r/bundle/ps_nrf52833/page/';
window.ERR = 'https://docs.nordicsemi.com/r/bundle/errata_nrf52833_rev2/page/err/nrf52833/rev2/latest/';

window.FAMILIES = {
  system: 'System', memory: 'Memory', security: 'Security', connectivity: 'Connectivity',
  timing: 'Timing', analog: 'Analog', radio: 'Radio'
};

/* id, family, name, short name on the chip, one-line summary, headline figure, spec page,
   regs: register sets (from registers.js) shown for the block, facts, errata [id, title] */
window.BLOCKS = [
  { id:'cpu', fam:'system', name:'CPU', chip:'Cortex-M4F', sum:'Arm Cortex-M4 with a single-precision floating-point unit. It runs your firmware.', fig:'64 MHz', page:'cpu.html', regs:[],
    facts:['Runs the Thumb-2 instruction set at 64 MHz.','Scores 217 CoreMark from flash with the instruction cache on, which is 3.4 CoreMark per MHz.','Has 48 interrupt vectors and 3 priority bits, so 8 priority levels.','Code in RAM runs with 0 wait states. Flash needs 2 with the cache off, or 3 on a miss with the cache on.','An FPU exception raises the FPU interrupt. Clear the exception bits in FPSCR to release the interrupt line.'],
    err:[[87,'Unexpected wake from System ON Idle when using FPU']] },
  { id:'gpio', fam:'system', name:'GPIO', chip:'GPIO', sum:'Up to 42 general-purpose pins in two ports. Most digital peripherals can be routed to any of them.', fig:'42 pins', page:'gpio.html', regs:['P0'],
    facts:['P0 has 32 pins (P0.00 to P0.31) and P1 has 10 (P1.00 to P1.09). The register map is the same for both ports.','After reset a pin is an input with its buffer disconnected, no pull, standard drive and sensing off (PIN_CNF = 0x00000002).','Eight drive modes combine standard, high and disconnected drive for the 0 and 1 levels.','Internal pull-up and pull-down are 11 to 16 kΩ, typically 13 kΩ.','SENSE on a pin raises DETECT, which can wake the chip from System OFF.'],
    err:[[173,'Writes to LATCH register take several CPU cycles to take effect'],[210,'Bits in GPIO LATCH register are incorrectly set to 1'],[277,'Static current is 300 µA higher than expected with PIN_CNF:SENSE enabled']] },
  { id:'gpiote', fam:'system', name:'GPIO tasks and events', chip:'GPIOTE', sum:'Turns pin edges into events and lets events drive pins without the CPU.', fig:'8 channels', page:'gpiote.html', regs:['GPIOTE'],
    facts:['Each of the 8 channels owns one pin. Do not give the same pin to two channels.','SET and CLR tasks have fixed actions. OUT can set, clear or toggle.','IN events fire on a rising edge, a falling edge or any change.','The PORT event uses GPIO DETECT and is the low-power choice: 1.8 µA asleep, against 7.4 µA for an IN event channel.','While a channel controls a pin, normal GPIO writes to that pin do nothing.'], err:[] },
  { id:'ppi', fam:'system', name:'Programmable peripheral interconnect', chip:'PPI', sum:'Wires an event in one peripheral to a task in another, with no CPU involved.', fig:'20 + 12 channels', page:'ppi.html', regs:['PPI'],
    facts:['20 channels are programmable (CH0 to CH19). Another 12 are pre-wired for the radio, TIMER0, RTC0, AAR and CCM.','Every channel has a fork, so one event can trigger two tasks at once.','Six channel groups can be switched on and off by tasks.','Signals synchronise to the 16 MHz clock, so an event arrives up to one 62.5 ns period later.'], err:[] },
  { id:'egu', fam:'system', name:'Event generator and software interrupts', chip:'EGU / SWI', sum:'Software-triggered events and interrupts, used to hand work to a lower priority level.', fig:'6 × 16 channels', page:'egu.html', regs:['EGU0'],
    facts:['Six instances, each with 16 trigger tasks paired with 16 events.','Tasks can be triggered from firmware or through PPI.','Each EGU shares its ID and interrupt with the SWI of the same number.'], err:[] },
  { id:'power', fam:'system', name:'Power management', chip:'POWER', sum:'Regulators, sleep modes, RAM retention, reset reasons and supply supervision.', fig:'0.6 µA OFF', page:'power.html', regs:['POWER'],
    facts:['Normal voltage mode ties VDD to VDDH and uses only REG1. High voltage mode feeds VDDH alone and uses REG0 and REG1.','REG1 can run as an LDO or as a DC/DC converter. REG0 is LDO only.','System OFF wakes on a GPIO DETECT, LPCOMP, an NFC field, VBUS or a reset, and restarts the firmware.','The power-fail comparator warns at 1.7 V to 2.8 V on VDD, or 2.7 V to 4.2 V on VDDH, in 0.1 V steps.','RESETREAS records why the chip last reset. GPREGRET can pass a byte to the next boot.'],
    err:[[136,'Bits in RESETREAS are set when they should not be'],[246,'Intermittent extra current consumption when going to sleep']] },
  { id:'clock', fam:'system', name:'Clock control', chip:'CLOCK', sum:'Starts, stops and calibrates the high and low frequency clocks.', fig:'64 MHz / 32 kHz', page:'clock.html', regs:['CLOCK'],
    facts:['HFCLK comes from the internal oscillator (HFINT, ±1.5 % typical) until you start the crystal oscillator (HFXO).','The crystal is 32 MHz and the oscillator output is 64 MHz.','LFCLK is 32.768 kHz from LFRC (the default), a crystal (LFXO) or synthesised from HFCLK (LFSYNT).','LFRC is within ±5 % uncalibrated, and ±500 ppm after calibration against HFXO.','LFXO typically takes 0.25 s to start. LFCLK runs from LFRC until it is ready.'],
    err:[[36,'Some registers are not reset when expected']] },
  { id:'easydma', fam:'system', name:'EasyDMA', chip:'EasyDMA', sum:'A small DMA engine built into each peripheral that moves data to and from RAM.', fig:'RAM only', page:'easydma.html', regs:[],
    facts:['There is no central DMA controller. Each peripheral has its own pointer (PTR), length (MAXCNT) and count (AMOUNT) registers.','EasyDMA cannot read flash. Copy constants to RAM before you send them.','A pointer outside RAM can cause a HardFault or corrupt memory.','ArrayList mode steps through buffers that sit one after another in RAM.','When bus masters compete for one RAM slave, the lower-priority one waits. The CPU has the highest priority and SPIM3 the lowest.'], err:[] },
  { id:'debug', fam:'system', name:'Debug and trace', chip:'SWD / ETM', sum:'Serial wire debug, instruction trace and the control access port.', fig:'2-wire SWD', page:'dif.html', regs:[],
    facts:['Debugging needs two dedicated pins, SWDIO and SWDCLK.','Parallel trace uses TRACECLK and TRACEDATA0 to 3. Serial trace uses SWO, which shares P1.00 with TRACEDATA0.','ETM instruction trace works only in parallel mode.','CTRL-AP stays reachable on a protected chip and offers ERASEALL.','Debug interface mode raises power use, so do not measure sleep current with a debugger attached.'],
    err:[[176,'Flash erase through CTRL-AP fails due to watchdog time-out'],[184,'NVMC erase or write from the external debugger fails when CPU is not halted']] },
  { id:'mwu', fam:'system', name:'Memory watch unit', chip:'MWU', sum:'Raises an event when the CPU touches a chosen address range.', fig:'4 + 2 regions', page:'mwu.html', regs:['MWU'],
    facts:['Four regions are free to configure and two cover peripheral space.','Each region reports reads and writes separately, as an interrupt or a non-maskable interrupt.','Only CPU accesses are watched. EasyDMA accesses are not.'], err:[] },

  { id:'ram', fam:'memory', name:'RAM', chip:'RAM', sum:'Variables, heap, stacks and every EasyDMA buffer.', fig:'128 kB', page:'memory.html', regs:[],
    facts:['Data RAM starts at 0x20000000. The same cells also appear as code RAM.','Slaves 0 to 7 each hold two 4 kB sections. Slave 8 holds two 32 kB sections.','Every section has its own power and retention bits in POWER.RAM[n].','Keeping all 128 kB in System OFF adds about 0.7 µA (1.3 µA against 0.6 µA).','No reset clears RAM, but its content may be corrupted, depending on the reset source.'], err:[] },
  { id:'flash', fam:'memory', name:'Flash and NVMC', chip:'Flash', sum:'Program storage, with the controller that writes and erases it.', fig:'512 kB', page:'nvmc.html', regs:['NVMC'],
    facts:['128 pages of 4 kB each.','Writes are whole 32-bit words and can only change 1 bits to 0. Only an erase returns bits to 1.','A word takes 42.5 µs to write. A page takes 87.5 ms to erase, and the full chip 173 ms.','A word may be written twice before its page must be erased.','Endurance is at least 10,000 cycles. Retention is at least 10 years at 85 °C.','A 2 kB instruction cache can be enabled in NVMC.'],
    err:[[233,'NVMC READYNEXT not generated'],[251,'NVMC ERASEALL is blocked when access port protection is enabled']] },
  { id:'ficr', fam:'memory', name:'Factory information', chip:'FICR', sum:'Read-only data written at the factory: unique ID, radio address and chip variant.', fig:'64-bit ID', page:'ficr.html', regs:['FICR'],
    facts:['Starts at 0x10000000 and cannot be erased.','DEVICEID holds a 64-bit unique identifier.','DEVICEADDR holds a 48-bit device address, and DEVICEADDRTYPE says if it is public or random.','INFO.PART reads 0x52833 on this chip.'], err:[] },
  { id:'uicr', fam:'memory', name:'User configuration', chip:'UICR', sum:'Non-volatile settings read at boot: reset pin, NFC pins, I/O voltage and protection.', fig:'0x10001000', page:'uicr.html', regs:['UICR'],
    facts:['Written like flash, and takes effect only after a reset.','PSELRESET[0] and [1] must hold the same value to enable the reset pin.','NFCPINS decides if P0.09 and P0.10 are antenna pins (the default) or GPIO.','REGOUT0 sets the I/O voltage in high voltage mode: 1.8, 2.1, 2.4, 2.7, 3.0 or 3.3 V. The erased default is 1.8 V.'], err:[] },
  { id:'acl', fam:'memory', name:'Access control lists', chip:'ACL', sum:'Locks flash regions against reading or writing until the next reset.', fig:'8 regions', page:'acl.html', regs:['ACL'],
    facts:['Each region is a whole number of 4 kB pages and at most half the flash.','ADDR, SIZE and PERM can each be written once per boot.','A blocked access causes a bus fault.','Any reset clears the configuration, so boot code has to set it every time.'], err:[] },

  { id:'ecb', fam:'security', name:'AES block encryption', chip:'AES ECB', sum:'Encrypts one 16-byte block with AES-128.', fig:'7.2 µs/block', page:'ecb.html', regs:['ECB'],
    facts:['128-bit key and 128-bit block.','Encrypts only. There is no decrypt operation.','Shares the AES core with CCM and AAR, and has the lowest priority. A conflict aborts it with ERRORECB.'], err:[] },
  { id:'ccm', fam:'security', name:'AES CCM', chip:'AES CCM', sum:'Encrypts and authenticates Bluetooth LE packets as the radio sends or receives them.', fig:'251-byte payload', page:'ccm.html', regs:['CCM'],
    facts:['Payloads go up to 27 bytes in default mode and 251 bytes in extended mode.','Works at 125 kbps, 500 kbps, 1 Mbps and 2 Mbps. The setting must match the radio.','Key stream generation takes at most 50 µs and has to finish before the packet starts.'],
    err:[[263,'On-the-fly decryption fails for direction finding packets']] },
  { id:'aar', fam:'security', name:'Address resolver', chip:'AAR', sum:'Checks a private Bluetooth address against a list of known devices.', fig:'16 keys', page:'aar.html', regs:['AAR'],
    facts:['Tests up to 16 identity resolving keys, at up to 6 µs each.','It only resolves addresses. Use ECB to generate one.','Shares its ID with CCM, so the two cannot run at the same time.'], err:[] },
  { id:'rng', fam:'security', name:'Random number generator', chip:'RNG', sum:'True random bytes from internal noise.', fig:'30 µs/byte', page:'rng.html', regs:['RNG'],
    facts:['Delivers one byte per VALRDY event.','About 30 µs per byte raw, or 120 µs with bias correction.','Bias correction is off after reset. Turn it on when you need a uniform distribution.'], err:[] },
  { id:'approtect', fam:'security', name:'Access port protection', chip:'APPROTECT', sum:'Stops a debugger from reading the chip.', fig:'On by default', page:'dif.html', regs:['APPROTECT'],
    facts:['Build codes Bxx and later start protected. Older codes start open.','To keep a new chip open, set UICR.APPROTECT to HwDisabled and have firmware write APPROTECT.DISABLE = SwDisable on every boot.','ERASEALL through CTRL-AP opens a locked chip, and erases flash, UICR and RAM.'], err:[] },

  { id:'uarte', fam:'connectivity', name:'UART', chip:'UARTE ×2', sum:'Asynchronous serial with EasyDMA and optional hardware flow control.', fig:'1 Mbps', page:'uarte.html', regs:['UARTE0','UART0'],
    facts:['Two instances. Baud rates run from 1200 to 1 Mbps.','Optional parity, one or two stop bits, and CTS/RTS.','Up to 65,535 bytes per transfer.','After RTS goes inactive the receiver can still accept four bytes.','Stop the transmitter and receiver before disabling the peripheral, or it will not reach its lowest power.','UART0 is the older version without EasyDMA. Nordic marks it deprecated.'], err:[] },
  { id:'spim', fam:'connectivity', name:'SPI master', chip:'SPIM ×4', sum:'Drives displays, flash chips and sensors, with data moved by EasyDMA.', fig:'32 Mbps', page:'spim.html', regs:['SPIM0','SPI0'],
    facts:['Four instances. SPIM0, 1 and 2 reach 8 Mbps. Only SPIM3 goes to 32 Mbps.','Only SPIM3 has hardware chip select, the D/CX line for displays, and IFTIMING.','Set up the pins in GPIO before you enable the peripheral.','Up to 65,535 bytes per transfer.','At 8 Mbps on SPIM0 to 2, use one of the recommended SCK pins.','SPI0 to SPI2 are older versions without EasyDMA. Nordic marks them deprecated.'], err:[] },
  { id:'spis', fam:'connectivity', name:'SPI slave', chip:'SPIS ×3', sum:'Lets another controller read and write buffers in RAM over SPI.', fig:'8 Mbps', page:'spis.html', regs:['SPIS0'],
    facts:['Three instances, up to 8 Mbps.','A hardware semaphore decides if the CPU or the SPI slave owns the buffers.','If the CPU holds the semaphore when CSN goes low, the transaction is ignored and MISO sends the DEF character.','When the transmit buffer runs out, MISO sends the ORC character.'],
    err:[[271,'Incorrect SPIS timing values']] },
  { id:'twim', fam:'connectivity', name:'I²C master', chip:'TWIM ×2', sum:'Two-wire master for sensors and small peripherals.', fig:'400 kbps', page:'twim.html', regs:['TWIM0','TWI0'],
    facts:['Two instances at 100, 250 or 400 kbps.','Set both pins as inputs with S0D1 drive before enabling.','Supports clock stretching, but not several masters on one bus.','The master does not stop by itself. Trigger STOP by a shortcut or from software.','TWI0 and TWI1 are older versions without EasyDMA. Nordic marks them deprecated.'],
    err:[[219,'I2C timing spec is violated at 400 kHz']] },
  { id:'twis', fam:'connectivity', name:'I²C slave', chip:'TWIS ×2', sum:'Answers to one or two addresses on somebody else’s I²C bus.', fig:'2 addresses', page:'twis.html', regs:['TWIS0'],
    facts:['Two instances at 100 or 400 kbps.','Matches up to two addresses.','Stretches the clock until a buffer is ready, so the master must support stretching.'], err:[] },
  { id:'usbd', fam:'connectivity', name:'USB device', chip:'USBD', sum:'Full-speed USB 2.0 device controller with a built-in transceiver.', fig:'12 Mbps', page:'usbd.html', regs:['USBD'],
    facts:['Two control, 14 bulk or interrupt, and 2 isochronous endpoints.','Bulk and interrupt buffers are 64 bytes. Isochronous endpoints share 1 kB.','HFXO must be running for USB to respond.','The D+ pull-up is internal and controlled in software. Turn it on only after USBPWRRDY and READY.','Only one EasyDMA transfer can run at a time across all endpoints.'],
    err:[[187,'USB cannot be enabled'],[223,'Unexpected behavior after reset'],[268,'USB packets can be corrupted due to inaccurate D+/D- timing']] },
  { id:'nfct', fam:'connectivity', name:'NFC tag', chip:'NFCT', sum:'Makes the chip look like an NFC-A tag that a phone can read.', fig:'106 kbps', page:'nfc.html', regs:['NFCT'],
    facts:['Listens at 13.56 MHz. It is a tag, not a reader.','Collision resolution, CRC and parity are handled in hardware.','A field can wake the chip from System OFF.','HFXO must run before ACTIVATE, but not while sensing for a field.'],
    err:[[190,'Event FIELDDETECTED may be generated too early'],[218,'Frame delay timing is too short after SLP_REQ']] },
  { id:'i2s', fam:'connectivity', name:'I²S audio', chip:'I2S', sum:'Digital audio to and from codecs, amplifiers and microphones.', fig:'24-bit', page:'i2s.html', regs:['I2S'],
    facts:['Master or slave, in both directions at once.','Samples are 8, 16 or 24 bits, in I²S or left/right-aligned format.','LRCK = MCK / RATIO. The ratio must be a whole multiple of twice the sample width.','MCK is divided from 32 MHz, so common audio rates are only approximate.'],
    err:[[55,'RXPTRUPD and TXPTRUPD events asserted after STOP'],[170,'NRF_I2S->PSEL CONNECT fields are not readable'],[194,'STOP task does not switch off all resources'],[196,'PSEL acquires GPIOs regardless of ENABLE']] },
  { id:'pdm', fam:'connectivity', name:'PDM microphones', chip:'PDM', sum:'Reads one or two digital microphones and outputs 16-bit samples.', fig:'16 kHz', page:'pdm.html', regs:['PDM'],
    facts:['Two microphones can share one data line as left and right.','The clock is about 1.03 MHz at ratio 64, or 1.28 MHz at ratio 80.','Gain adjusts from −20 to +20 dB in 0.5 dB steps.','Discard about the first 50 samples after starting.'], err:[] },

  { id:'timer', fam:'timing', name:'Timer / counter', chip:'TIMER ×5', sum:'Fast timers for precise intervals, capture and counting events.', fig:'16 MHz', page:'timer.html', regs:['TIMER0'],
    facts:['Five instances of 8, 16, 24 or 32 bits.','TIMER0 to 2 have 4 compare registers. TIMER3 and 4 have 6.','The tick rate is 16 MHz / 2^PRESCALER, with a prescaler of 0 to 9.','At 1 MHz and below, the timer switches to a slower clock to save power.','If START and STOP arrive in the same 16 MHz cycle, STOP wins.'],
    err:[[78,'High current consumption when using timer STOP task only']] },
  { id:'rtc', fam:'timing', name:'Real-time counter', chip:'RTC ×3', sum:'Low-power timer that keeps running while the chip sleeps.', fig:'32.768 kHz', page:'rtc.html', regs:['RTC0'],
    facts:['Three 24-bit counters. RTC0 has 3 compare registers. RTC1 and 2 have 4.','Runs from LFCLK, which your firmware has to start.','At prescaler 0 it ticks every 30.5 µs and overflows after 512 s.','At the largest prescaler it ticks every 125 ms and overflows after about 582 hours.'],
    err:[[20,'Register values are invalid']] },
  { id:'wdt', fam:'timing', name:'Watchdog', chip:'WDT', sum:'Resets the chip if your firmware stops responding.', fig:'8 reload keys', page:'wdt.html', regs:['WDT'],
    facts:['Timeout = (CRV + 1) / 32768 seconds, up to 36 hours.','Reload by writing 0x6E524635 to every enabled reload register.','Once started, its configuration is locked until the next reset.','CONFIG decides if it pauses during sleep or while a debugger halts the CPU.'], err:[] },
  { id:'pwm', fam:'timing', name:'Pulse width modulation', chip:'PWM ×4', sum:'Dims LEDs, drives motors and plays sequences from RAM.', fig:'16 outputs', page:'pwm.html', regs:['PWM0'],
    facts:['Four instances with four channels each. The channels of one instance share a period.','A 15-bit counter runs edge-aligned (up) or centre-aligned (up and down).','Duty cycles are read from RAM by EasyDMA, in two sequences that can loop.','Bit 15 of each value sets the polarity. Bits 0 to 14 hold the duty.','In WaveForm mode the period is also read from RAM, which leaves three channels.'],
    err:[[183,'False SEQEND[0] and SEQEND[1] events']] },
  { id:'qdec', fam:'timing', name:'Quadrature decoder', chip:'QDEC', sum:'Reads rotary encoders and mouse wheels.', fig:'128 µs to 131 ms', page:'qdec.html', regs:['QDEC'],
    facts:['Samples two phases, A and B, and adds up the movement in hardware.','Counts double transitions separately, which shows that sampling is too slow.','Optional debounce filters, and an LED output for optical encoders.'], err:[] },

  { id:'saadc', fam:'analog', name:'Analog-to-digital converter', chip:'SAADC', sum:'Measures voltages on eight analog pins or on the supply.', fig:'12-bit, 200 ksps', page:'saadc.html', regs:['SAADC'],
    facts:['8, 10 or 12 bits, or 14 bits with oversampling.','Eight single-ended or four differential channels on AIN0 to AIN7. It can also measure VDD and VDDH/5.','With the 0.6 V reference and gain 1/6, full scale is 3.6 V.','The acquisition time must suit the source: 3 µs for up to 10 kΩ, 40 µs for up to 800 kΩ.','Calibrate the offset before use, and again after a 10 °C change.','Typical effective resolution is 9 bits (12-bit differential, gain 1, 200 ksps).'],
    err:[[212,'Events are not generated when switching from scan mode to no-scan mode with burst enabled'],[237,'TASKS_CALIBRATEOFFSET shall only be used before TASKS_START or after EVENTS_END'],[241,'Static 400 µA current after SAADC is disabled'],[252,'Unexpected behavior when TASKS_CALIBRATEOFFSET is used during sampling'],[266,'Gain error exceeds specified value when using VDD as reference'],[276,'Static 400 µA current after SAADC is disabled in scan mode']] },
  { id:'comp', fam:'analog', name:'Comparator', chip:'COMP', sum:'Compares an analog pin with another pin or an adjustable reference.', fig:'0.1 µs', page:'comp.html', regs:['COMP'],
    facts:['Three speeds: about 0.1 µs, 0.2 µs or 0.6 µs delay. Faster uses more power.','Single-ended mode uses a 64-level ladder from 1.2 V, 1.8 V, 2.4 V, VDD or a pin.','Differential mode compares two pins, with optional 30 mV hysteresis.'],
    err:[[275,'Static 300 µA current after COMP has been enabled']] },
  { id:'lpcomp', fam:'analog', name:'Low-power comparator', chip:'LPCOMP', sum:'A slower comparator that can wake the chip from System OFF.', fig:'0.9 µA OFF', page:'lpcomp.html', regs:['LPCOMP'],
    facts:['Compares with a 15-level fraction of VDD, or with AIN0 or AIN1.','System OFF with LPCOMP wake-up draws 0.9 µA.','Optional 35 mV hysteresis. Start-up takes about 140 µs.','Shares its ID with COMP, so use one or the other.'], err:[] },
  { id:'temp', fam:'analog', name:'Temperature sensor', chip:'TEMP', sum:'Measures the temperature of the die.', fig:'0.25 °C steps', page:'temp.html', regs:['TEMP'],
    facts:['Range is −40 to 105 °C.','Accuracy is ±5 °C, or ±7 °C in the extended range.','One conversion takes 36 µs. HFXO must run to reach the stated accuracy.','It reads the die, so it is warmer than the room when the chip is busy.'],
    err:[[66,'Linearity specification not met with default settings']] },

  { id:'radio', fam:'radio', name:'2.4 GHz radio', chip:'RADIO', sum:'Bluetooth LE, IEEE 802.15.4 (Thread and Zigbee) and Nordic proprietary modes.', fig:'+8 dBm', page:'radio.html', regs:['RADIO'],
    facts:['Bluetooth LE at 125 kbps, 500 kbps, 1 Mbps and 2 Mbps. IEEE 802.15.4 at 250 kbps.','Sensitivity is −96 dBm at 1 Mbps and −103 dBm at 125 kbps.','Transmit power runs from −20 to +8 dBm in 4 dB steps.','Channel frequency is 2400 + FREQUENCY MHz, from 0 to 100.','Direction finding (AoA and AoD) can switch antennas on up to 8 pins.','HFXO must be running.'],
    err:[[225,'RSSI parameter adjustment'],[228,'No interrupt is generated for SYNC event'],[243,'T_IFS is inaccurate with Bluetooth Long Range'],[245,'CRC is wrong when data whitening is enabled and address field is included in CRC calculation'],[248,'Reading DTX in MODECNF0 gives incorrect value'],[258,'PHYEND event is delayed for some AoA and AoD configurations'],[267,'Incorrect value for ED_RSSISCALE'],[279,'Bluetooth Coded CI field RFU value is not handled automatically']] }
];

/* Signals: name -> what it does. GPIO entries are built below. */
window.SPECIAL = {
  'VDD':['power','Supply, 1.7 to 3.6 V. In high voltage mode it is an output of REG0.'],
  'VDDH':['power','High voltage supply, 2.5 to 5.5 V. Tie it to VDD in normal voltage mode.'],
  'VBUS':['power usb','5 V from the USB connector (4.35 to 5.5 V). Feeds the USB 3.3 V regulator.'],
  'VSS':['power','Ground.'],
  'VSS_PA':['power rf','Ground for the radio.'],
  'DCC':['power','DC/DC converter output. Needs the external LC filter if you enable the converter.'],
  'DEC1':['power','1.1 V regulator decoupling.'],
  'DEC3':['power','Supply decoupling.'],
  'DEC4':['power','1.3 V regulator decoupling. Must be connected to DEC6.'],
  'DEC5':['power','1.3 V decoupling on build codes Axx and earlier. Not connected on Bxx and later.'],
  'DEC6':['power','1.3 V regulator decoupling. Must be connected to DEC4.'],
  'DECUSB':['power usb','USB 3.3 V regulator decoupling.'],
  'D-':['usb','USB data −. Not 5 V tolerant.'],
  'D+':['usb','USB data +. Not 5 V tolerant.'],
  'ANT':['rf','Single-ended antenna connection. The balun is on the chip.'],
  'XC1':['clock','32 MHz crystal.'],
  'XC2':['clock','32 MHz crystal.'],
  'SWDIO':['debug','Serial wire debug data.'],
  'SWDCLK':['debug','Serial wire debug clock.'],
  'NC':['nc','No connection.']
};
/* Extra functions of GPIOs: [filter key, label] */
window.GPIO_FN = {
  'P0.00':[['clock','XL1, 32.768 kHz crystal']], 'P0.01':[['clock','XL2, 32.768 kHz crystal']],
  'P0.02':[['analog','AIN0']], 'P0.03':[['analog','AIN1']], 'P0.04':[['analog','AIN2']], 'P0.05':[['analog','AIN3']],
  'P0.28':[['analog','AIN4']], 'P0.29':[['analog','AIN5']], 'P0.30':[['analog','AIN6']], 'P0.31':[['analog','AIN7']],
  'P0.09':[['nfc','NFC1, antenna']], 'P0.10':[['nfc','NFC2, antenna']],
  'P0.18':[['reset','nRESET, if set in UICR']],
  'P0.07':[['debug','TRACECLK']], 'P1.00':[['debug','TRACEDATA0 or SWO']], 'P0.12':[['debug','TRACEDATA1']],
  'P0.11':[['debug','TRACEDATA2']], 'P1.09':[['debug','TRACEDATA3']]
};
/* pad:signal lists, cross-checked against the KiCad nRF52833 symbols for QI and QD */
const pads = s => s.trim().split(/\s+/).map(x => x.split('='));
window.PACKAGES = {
  aqfn: { name:'aQFN73', code:'QI', size:'7 × 7 mm', sck:['P0.27','P1.08','P0.04','P1.09'],
    lf:'P0.02 P0.03 P0.09 P0.10 P0.19 P0.23 P0.25 P0.28 P0.29 P0.30 P0.31 P1.01 P1.02 P1.03 P1.04 P1.05 P1.06 P1.07'.split(' '),
    pads: pads(`A8=P0.31 A10=P0.29 A12=P0.02 A14=P0.19 A16=P1.05 A18=NC A20=P0.25 A22=VDD A23=XC2 B1=VDD B3=DCC B5=DEC4 B7=VSS B9=P0.30 B11=P0.28 B13=P0.03 B15=P1.03 B17=P0.23 B19=NC B24=XC1
      C1=DEC1 D2=P0.00 D23=DEC3 E24=DEC6 F2=P0.01 F23=VSS_PA G1=P0.26 H2=P0.27 H23=ANT J1=P0.04 J24=P0.10 K2=P0.05 L1=P0.06 L24=P0.09 M2=P0.07 N1=P0.08 N24=DEC5 P2=P1.08 P23=P1.07 R1=P1.09 R24=P1.06 T2=P0.11 T23=NC U1=P0.12 U24=P1.04 V23=NC W1=VDD W24=P1.02 Y2=VDDH Y23=P1.01 AA24=SWDCLK AB2=NC
      AC5=DECUSB AC9=P0.14 AC11=P0.16 AC13=P0.18 AC15=NC AC17=P0.21 AC19=NC AC21=NC AC24=SWDIO AD2=VBUS AD4=D- AD6=D+ AD8=P0.13 AD10=P0.15 AD12=P0.17 AD14=VDD AD16=P0.20 AD18=P0.22 AD20=P0.24 AD22=P1.00 AD23=VDD EP=VSS`) },
  qfn: { name:'QFN40', code:'QD', size:'5 × 5 mm', sck:['P1.09','P0.04','P0.31'],
    lf:'P0.09 P0.10 P0.03 P0.02 P0.28 P0.29 P0.30'.split(' '),
    pads: pads(`1=DEC1 2=P0.00 3=P0.01 4=P0.04 5=P0.05 6=P1.09 7=P0.11 8=VDD 9=VDDH 10=VBUS 11=DECUSB 12=D- 13=D+ 14=P0.15 15=P0.17 16=P0.18 17=P0.20 18=VDD 19=SWDIO 20=SWDCLK 21=DEC5 22=P0.09 23=P0.10 24=ANT 25=VSS_PA 26=DEC6 27=DEC3 28=XC1 29=XC2 30=VDD 31=P0.03 32=P0.02 33=P0.28 34=P0.29 35=P0.30 36=P0.31 37=VSS 38=DEC4 39=DCC 40=VDD EP=VSS`) },
  wlcsp: { name:'WLCSP', code:'CJ', size:'3.2 × 3.2 mm', sck:['P0.27','P1.08','P0.04','P1.09'],
    lf:'P0.25 P0.03 P0.29 P1.03 P0.30 P0.31 P1.05 P0.19 P0.02 P0.28 P0.23 P0.10 P1.06 P0.09 P1.01 P1.07 P1.04 P0.24 P1.02'.split(' '),
    grid:[9,'ABCDEFGHJ'], pads: pads(`A1=XC1 A2=XC2 A3=P0.25 A4=P0.03 A5=P0.29 A6=DEC4 A7=VSS A8=DCC A9=VDD B3=VDD B4=P1.03 B5=P0.30 B6=P0.31 B7=P0.01 B8=P0.00 B9=DEC1 C1=VSS_PA C2=DEC6 C4=P1.05 C5=P0.19 C6=P0.02 C7=P0.28 C8=P0.27 C9=P0.26 D3=VSS D4=VSS D5=VSS D6=VSS D7=P0.23 D8=P0.04 D9=P0.05
      E1=ANT E2=P0.10 E3=P1.06 E4=VSS E5=VSS E6=VSS E7=P0.08 E8=P0.07 E9=P0.06 F1=DEC5 F2=P0.09 F3=P1.01 F4=VSS F5=VSS F6=VSS F7=P0.13 F8=P1.09 F9=P1.08 G1=P1.07 G2=P1.04 G3=P0.24 G4=P0.21 G5=P0.20 G6=P0.16 G8=P0.11 G9=VDD H1=P1.02 H2=SWDCLK H3=P1.00 H4=P0.18 H5=P0.15 H6=P0.12 H7=D- H8=VBUS H9=VDDH J1=VDD J2=SWDIO J3=P0.22 J4=VDD J5=P0.17 J6=P0.14 J7=D+ J8=DECUSB J9=VSS`) }
};

/* Hardware gotchas. pins / block link into the page; url is the source. */
window.GOTCHAS = [
  { id:'nfc-pins', kind:'pin', t:'P0.09 and P0.10 are not GPIO until you say so', b:'After an erase, UICR.NFCPINS makes these two pins NFC antenna connections, and GPIO writes to them do nothing. Clear the PROTECT bit in UICR and reset to use them as normal pins. Even then, keep both at the same level in sleep, because current leaks between them (up to 10 µA).', pins:['P0.09','P0.10'], block:'uicr', page:'nfc.html' },
  { id:'reset-pin', kind:'pin', t:'The reset pin does nothing on an erased chip', b:'P0.18 works as nRESET only after both UICR.PSELRESET registers hold the same pin setting and the chip has reset. Until then it is an ordinary GPIO, so a reset button on a new board has no effect.', pins:['P0.18'], block:'uicr', page:'uicr.html' },
  { id:'low-frequency', kind:'pin', t:'The pins near the radio are for slow signals only', b:'Up to 19 GPIOs, depending on the package, are marked for standard drive and signals of about 10 kHz or less. Fast edges there disturb the radio. Keep SPI, PWM and UART off them. Use the “Slow only” filter on the pin map to see them.', pins:['P0.02','P0.03','P0.28','P0.29'], block:'gpio', page:'pin.html' },
  { id:'fast-spi', kind:'pin', t:'8 Mbps SPI wants a specific clock pin', b:'When SPIM0, 1 or 2 runs at 8 Mbps, Nordic recommends SCK on P0.27, P1.08, P0.04 or P1.09. On the QFN40 the list is P1.09, P0.04 and P0.31.', pins:['P0.27','P1.08','P0.04','P1.09'], block:'spim', page:'pin.html' },
  { id:'crystal-pins', kind:'pin', t:'A 32.768 kHz crystal costs you two pins', b:'P0.00 and P0.01 double as the crystal connections, XL1 and XL2. If your board fits the crystal, treat both as taken.', pins:['P0.00','P0.01'], block:'clock', page:'pin.html' },
  { id:'swo-pin', kind:'pin', t:'Trace output takes P1.00', b:'SWO shares P1.00 with TRACEDATA0. Parallel trace also takes P0.07, P0.11, P0.12 and P1.09. Keep them free if you plan to trace.', pins:['P1.00','P0.07','P0.11','P0.12','P1.09'], block:'debug', page:'dif.html' },
  { id:'not-5v', kind:'chip', t:'I/O pins are not 5 V tolerant', b:'The absolute maximum on a pin is VDD + 0.3 V, and never above 3.9 V. The 5.5 V limit applies to the VDDH and VBUS supply pins only. Use a level shifter for 5 V parts.', block:'gpio', page:'abs_max_ratings.html' },
  { id:'regout0', kind:'chip', t:'Powered through VDDH, I/O starts at 1.8 V', b:'In high voltage mode the I/O level follows UICR.REGOUT0, and the erased default is 1.8 V. LEDs stay dark and 3.3 V parts misread signals until you write REGOUT0 and reset.', block:'uicr', page:'uicr.html' },
  { id:'dcdc', kind:'chip', t:'Never enable DC/DC without its inductor', b:'The converter needs an external LC filter on DCC. If you set DCDCEN without one, the chip stops operating and debug access is blocked too.', block:'power', page:'power.html' },
  { id:'hfxo', kind:'chip', t:'Radio, USB and NFC need the crystal started', b:'After reset the chip runs on its internal oscillator. Trigger HFCLKSTART and wait for the crystal before using the radio or USB, or before activating NFC. A SoftDevice or an RTOS radio stack normally does this for you.', block:'clock', page:'clock.html' },
  { id:'dma-flash', kind:'chip', t:'EasyDMA cannot read constants from flash', b:'A const string or lookup table usually lives in flash. Pass its address to UARTE, SPIM, TWIM or PWM and the transfer can fault or corrupt RAM. Copy it to a RAM buffer first.', block:'easydma', page:'easydma.html' },
  { id:'shared-id', kind:'chip', t:'SPI and I²C instances share hardware', b:'SPIM0, SPIS0, TWIM0 and TWIS0 sit at the same address, and only one can run at a time. The same goes for instance 1, for COMP with LPCOMP, and for AAR with CCM. Pick different instance numbers when you need both.', block:'twim', page:'peripheral_interface.html' },
  { id:'approtect', kind:'chip', t:'New chips lock the debugger by default', b:'From build code Bxx on, access port protection is active after a power-on, pin or brownout reset unless both UICR and firmware disable it. If your debugger is refused, ERASEALL recovers the chip but wipes it.', block:'approtect', page:'dif.html' },
  { id:'event-clear', kind:'chip', t:'An interrupt can fire twice', b:'Clearing an event register takes up to four CPU cycles. If the handler returns sooner, the same interrupt runs again. Read the event register back after you clear it.', block:'cpu', page:'peripheral_interface.html' },
  { id:'rtc-compare', kind:'chip', t:'An RTC alarm set too close never fires', b:'If the counter is at N, a compare value of N or N + 1 may be missed. Set alarms at least two ticks ahead.', block:'rtc', page:'rtc.html' },
  { id:'flash-stall', kind:'chip', t:'Flash writes and erases take real time', b:'A page erase takes 87.5 ms. Plan it around radio events, or split it with partial erase. Flash also wears: count on 10,000 cycles per page.', block:'flash', page:'nvmc.html' },
  { id:'wdt-forever', kind:'chip', t:'A started watchdog cannot be reconfigured', b:'After START the timeout, reload and sleep settings are locked until the next reset. A bootloader that follows a warm start has to keep feeding it.', block:'wdt', page:'wdt.html' },
  { id:'sleep-leaks', kind:'chip', t:'Sleep current too high? Check the errata', b:'Revision 2 has known extra currents after sleep or after peripherals were used: 400 µA from SAADC, 300 µA from COMP and 300 µA from GPIO sense, for example. Each has a workaround in Nordic’s errata list.', block:'saadc', url:window.ERR + 'err_833_new.html', src:'Revision 2 errata' }
];

window.REGIONS = [
  { a:0x00000000, e:0x0007FFFF, n:'Flash', s:'512 kB', d:'Your program and constants. The vector table sits at address 0.', k:1, block:'flash' },
  { a:0x00800000, e:0x0081FFFF, n:'Code RAM', s:'128 kB', d:'The same physical RAM, seen by the instruction bus.', block:'ram' },
  { a:0x10000000, e:0x10000FFF, n:'FICR', s:'4 kB', d:'Factory information. Read-only.', block:'ficr' },
  { a:0x10001000, e:0x10001FFF, n:'UICR', s:'4 kB', d:'User configuration. Survives power-off.', block:'uicr' },
  { a:0x20000000, e:0x2001FFFF, n:'Data RAM', s:'128 kB', d:'Variables, heap, stacks and all EasyDMA buffers.', k:1, block:'ram' },
  { a:0x40000000, e:0x4003FFFF, n:'APB peripherals', s:'4 kB each', d:'Address = 0x40000000 + ID × 0x1000. The ID is also the interrupt number.', k:1 },
  { a:0x50000000, e:0x50000FFF, n:'GPIO ports', s:'on AHB', d:'P0 at 0x50000000 and P1 at 0x50000300.', k:1, block:'gpio' },
  { a:0xE0000000, e:0xE00FFFFF, n:'Arm private peripherals', s:'1 MB', d:'NVIC, SysTick, SCB, debug and trace. Described in Arm’s documentation.', block:'cpu' }
];

/* µA, typical, 3 V */
window.CURRENTS = [
  { id:'tx8', n:'Radio sending at +8 dBm', v:15500, d:'BLE 1 Mbps, DC/DC on', act:1 },
  { id:'cputx', n:'CPU busy and radio sending at 0 dBm', v:8500, d:'BLE 1 Mbps, DC/DC on', act:1 },
  { id:'tx0', n:'Radio sending at 0 dBm', v:6000, d:'BLE 1 Mbps, DC/DC on', act:1 },
  { id:'rx', n:'Radio receiving', v:6000, d:'BLE 1 Mbps, DC/DC on', act:1 },
  { id:'cpu', n:'CPU running from flash', v:3300, d:'CoreMark at 64 MHz, HFXO, DC/DC on', act:1 },
  { id:'cpuram', n:'CPU running from RAM', v:2400, d:'CoreMark at 64 MHz, HFXO, DC/DC on', act:1 },
  { id:'gpiote', n:'System ON, waiting for a GPIOTE input event', v:7.4, d:'All RAM kept' },
  { id:'rtc', n:'System ON, RTC running, all RAM kept', v:2.6, d:'LFRC clock. The usual sleep state between events' },
  { id:'port', n:'System ON, waiting for a PORT event', v:1.8, d:'All RAM kept' },
  { id:'rtcoff', n:'System ON, RTC running, no RAM kept', v:1.5, d:'LFRC clock' },
  { id:'offram', n:'System OFF, all RAM kept', v:1.3, d:'Wakes on reset' },
  { id:'lp', n:'System OFF, LPCOMP on', v:0.9, d:'Wakes when an analog level crosses' },
  { id:'off', n:'System OFF', v:0.6, d:'Wakes on reset. No RAM kept' }
];

window.RATINGS = [
  { t:'Recommended operating conditions', page:'recommended_op_conditions.html', h:['Parameter','Min','Nominal','Max'], r:[
    ['VDD supply','1.7 V','3.0 V','3.6 V'],['VDD during power-on reset','1.75 V','',''],['VDDH supply','2.5 V','3.7 V','5.5 V'],['VBUS supply','4.35 V','5.0 V','5.5 V'],
    ['VDD rise time, 0 to 1.7 V','','','60 ms'],['VDDH rise time, 0 to 3.7 V','','','100 ms'],['Operating temperature','−40 °C','25 °C','85 °C'],['Extended operating temperature','85 °C','','105 °C'],['Junction temperature','','','110 °C']] },
  { t:'Absolute maximum ratings', page:'abs_max_ratings.html', h:['Parameter','Min','Max'], r:[
    ['VDD','−0.3 V','3.9 V'],['VDDH','−0.3 V','5.8 V'],['VBUS','−0.3 V','5.8 V'],['I/O pin, VDD up to 3.6 V','−0.3 V','VDD + 0.3 V'],['I/O pin, VDD above 3.6 V','−0.3 V','3.9 V'],['NFC antenna pin current','','80 mA'],['Storage temperature','−40 °C','125 °C'],['ESD, human body model','','4 kV'],['ESD, charged device (aQFN73, WLCSP)','','750 V'],['ESD, charged device (QFN40)','','1 kV']] },
  { t:'GPIO levels and drive', page:'gpio.html', h:['Parameter','Min','Typical','Max'], r:[
    ['Input high voltage','0.7 × VDD','','VDD'],['Input low voltage','VSS','','0.3 × VDD'],['Standard drive current, VDD ≥ 1.7 V','1 mA','2 mA','4 mA'],['High drive, sinking, VDD ≥ 2.7 V','6 mA','10 mA','15 mA'],['High drive, sourcing, VDD ≥ 2.7 V','6 mA','9 mA','14 mA'],['High drive, VDD ≥ 1.7 V','3 mA','',''],['Pull-up and pull-down','11 kΩ','13 kΩ','16 kΩ'],['Pad capacitance','','3 pF',''],['NFC pad capacitance','','4 pF','']] },
  { t:'Clock accuracy and start-up', page:'clock.html', h:['Parameter','Typical','Max'], r:[
    ['HFINT tolerance','±1.5 %','±8 %'],['HFXO tolerance for BLE, packets over 200 bytes','','±30 ppm'],['HFXO tolerance for BLE, packets up to 200 bytes','','±40 ppm'],['HFXO standby current, 2.5 × 2.0 mm crystal','65 µA',''],['HFXO power-up time, 2.5 × 2.0 mm crystal','60 µs',''],['LFXO tolerance for BLE','','±500 ppm'],['LFXO run current','0.23 µA',''],['LFXO start-up time','0.25 s',''],['LFRC tolerance, uncalibrated','','±5 %'],['LFRC tolerance, calibrated','','±500 ppm'],['LFRC run current','0.7 µA','']] }
];
