/* The nRF52833 as wired on the BBC micro:bit V2.
   Source: micro:bit V2.2.1 schematic and bill of materials (Micro:bit Educational Foundation, CC BY-SA 4.0),
   cross-checked with the pin map on tech.microbit.org and Zephyr's bbc_microbit_v2 board file. */
window.MB_SRC = { hw:'https://github.com/microbit-foundation/microbit-v2-hardware', map:'https://tech.microbit.org/hardware/schematic/', edge:'https://tech.microbit.org/hardware/edgeconnector/', i2c:'https://tech.microbit.org/hardware/i2c/' };

/* GPIO -> what it is wired to on this board */
window.MB_PINS = {
  'P0.00':'Speaker', 'P0.01':'Edge P14, SPI MISO', 'P0.02':'Edge P0, ring', 'P0.03':'Edge P1, ring', 'P0.04':'Edge P2, ring', 'P0.05':'Microphone output',
  'P0.06':'Serial out to USB', 'P0.08':'Internal I²C SCL', 'P0.09':'Edge P9', 'P0.10':'Edge P8', 'P0.11':'LED column 2, edge P7', 'P0.12':'Edge P12, reserved',
  'P0.13':'Edge P15, SPI MOSI', 'P0.14':'Button A, edge P5', 'P0.15':'LED row 3', 'P0.16':'Internal I²C SDA', 'P0.17':'Edge P13, SPI SCK', 'P0.19':'LED row 5',
  'P0.20':'Microphone power and its LED', 'P0.21':'LED row 1', 'P0.22':'LED row 2', 'P0.23':'Button B, edge P11', 'P0.24':'LED row 4', 'P0.25':'Internal I²C interrupt',
  'P0.26':'Edge P19, external I²C SCL', 'P0.28':'LED column 1, edge P4', 'P0.30':'LED column 5, edge P10', 'P0.31':'LED column 3, edge P3',
  'P1.00':'Edge P20, external I²C SDA', 'P1.02':'Edge P16', 'P1.04':'Touch logo', 'P1.05':'LED column 4, edge P6', 'P1.08':'Serial in from USB'
};
window.MB_ROWS = ['P0.21','P0.22','P0.15','P0.24','P0.19'];
window.MB_COLS = ['P0.28','P0.11','P0.31','P1.05','P0.30'];

/* Edge connector, left to right on the front. use: free | care | taken */
window.MB_EDGE = [
  ['P3','P0.31','taken','LED column 3. Free only with the display off.'],
  ['P0','P0.02','free','Large ring. Has a 10 MΩ pull-up for touch.'],
  ['P4','P0.28','taken','LED column 1. Free only with the display off.'],
  ['P5','P0.14','taken','Button A. Has a 10 kΩ pull-up.'],
  ['P6','P1.05','taken','LED column 4. Free only with the display off.'],
  ['P7','P0.11','taken','LED column 2. Free only with the display off.'],
  ['P1','P0.03','free','Large ring. Has a 10 MΩ pull-up for touch.'],
  ['P8','P0.10','care','Free, once NFC is turned off in UICR.'],
  ['P9','P0.09','care','Free, once NFC is turned off in UICR.'],
  ['P10','P0.30','taken','LED column 5. Free only with the display off.'],
  ['P11','P0.23','taken','Button B. Has a 10 kΩ pull-up.'],
  ['P12','P0.12','taken','Reserved for accessibility accessories.'],
  ['P2','P0.04','free','Large ring. Has a 10 MΩ pull-up for touch.'],
  ['P13','P0.17','free','Usual SPI clock.'],
  ['P14','P0.01','free','Usual SPI MISO.'],
  ['P15','P0.13','free','Usual SPI MOSI.'],
  ['P16','P1.02','free','General use.'],
  ['3V'], ['P19','P0.26','care','External I²C SCL. Has a 4.7 kΩ pull-up.'],
  ['P20','P1.00','care','External I²C SDA. Has a 4.7 kΩ pull-up.'], ['GND']
];

/* Parts you can select on the board */
window.MB_PARTS = {
  btna:{ n:'Button A', pins:['P0.14'], blocks:['gpio','gpiote'], b:'Pulls P0.14 low when pressed. The board has a 10 kΩ pull-up, so no internal pull is needed.',
    c:`NRF_P0->PIN_CNF[14] = 0x00000000;   // input, buffer connected
if (!(NRF_P0->IN & (1UL << 14))) {
    // button A is pressed
}` },
  btnb:{ n:'Button B', pins:['P0.23'], blocks:['gpio','gpiote'], b:'Pulls P0.23 low when pressed. The board has a 10 kΩ pull-up, so no internal pull is needed.',
    c:`NRF_P0->PIN_CNF[23] = 0x00000000;   // input, buffer connected
if (!(NRF_P0->IN & (1UL << 23))) {
    // button B is pressed
}` },
  logo:{ n:'Touch logo', pins:['P1.04'], blocks:['gpio','timer'], b:'A gold pad with a 10 MΩ pull-up. The code below reads a finger that also touches GND. Touch without GND (capacitive) means timing how fast the pin rises, for which TIMER is a good fit.',
    c:`NRF_P1->PIN_CNF[4] = 0x00000000;    // input, no internal pull
if (!(NRF_P1->IN & (1UL << 4))) {
    // a finger bridges the logo and GND
}` },
  speaker:{ n:'Speaker', pins:['P0.00'], blocks:['pwm','timer'], b:'A magnetic speaker behind a transistor. Drive P0.00 with a square wave from PWM. This plays 440 Hz until you trigger TASKS_STOP.',
    c:`static uint16_t duty = 1136;         // half of COUNTERTOP, must be in RAM
NRF_P0->DIRSET = 1UL << 0;
NRF_PWM0->PSEL.OUT[0] = 0;           // P0.00
NRF_PWM0->ENABLE = 1;
NRF_PWM0->PRESCALER = 4;             // 16 MHz / 16 = 1 MHz
NRF_PWM0->COUNTERTOP = 2273;         // 1 MHz / 440 Hz
NRF_PWM0->SEQ[0].PTR = (uint32_t)&duty;
NRF_PWM0->SEQ[0].CNT = 1;
NRF_PWM0->TASKS_SEQSTART[0] = 1;` },
  mic:{ n:'Microphone', pins:['P0.20','P0.05'], blocks:['saadc','gpio'], b:'P0.20 powers the microphone and its red LED, so the LED always shows when it is on. The signal arrives on P0.05 (AIN3), centred near 0.1 V. That is why the code uses a gain of 4, which covers 0 to 0.15 V. Let the supply settle before you sample.',
    c:`static volatile int16_t sample;      // must be in RAM
NRF_P0->OUTSET = 1UL << 20;          // microphone on
NRF_P0->PIN_CNF[20] = 0x00000303;    // output, high drive
NRF_SAADC->ENABLE = 1;
NRF_SAADC->RESOLUTION = 2;           // 12 bits
NRF_SAADC->CH[0].PSELP = 4;          // AIN3
NRF_SAADC->CH[0].CONFIG = 0x00020700; // gain 4, 0.6 V reference, 10 us
NRF_SAADC->RESULT.PTR = (uint32_t)&sample;
NRF_SAADC->RESULT.MAXCNT = 1;
NRF_SAADC->EVENTS_STARTED = 0;
NRF_SAADC->EVENTS_END = 0;
NRF_SAADC->TASKS_START = 1;
while (!NRF_SAADC->EVENTS_STARTED) {}
NRF_SAADC->TASKS_SAMPLE = 1;
while (!NRF_SAADC->EVENTS_END) {}    // sample is ready` },
  motion:{ n:'Motion sensor', pins:['P0.08','P0.16','P0.25'], blocks:['twim','gpiote'], b:'An LSM303AGR on the internal I²C bus: accelerometer at 0x19, magnetometer at 0x1E. Some boards carry an FXOS8700CQ at 0x1F instead. The code reads the accelerometer’s ID, which should be 0x33.',
    c:`static uint8_t reg = 0x0F, id;       // WHO_AM_I_A, both in RAM
NRF_P0->PIN_CNF[8]  = 0x00000700;    // SCL: input, H0D1 drive
NRF_P0->PIN_CNF[16] = 0x00000700;    // SDA: input, H0D1 drive
NRF_TWIM0->PSEL.SCL = 8;
NRF_TWIM0->PSEL.SDA = 16;
NRF_TWIM0->FREQUENCY = 0x01980000;   // 100 kbps
NRF_TWIM0->ENABLE = 6;
NRF_TWIM0->ADDRESS = 0x19;
NRF_TWIM0->TXD.PTR = (uint32_t)&reg;
NRF_TWIM0->TXD.MAXCNT = 1;
NRF_TWIM0->RXD.PTR = (uint32_t)&id;
NRF_TWIM0->RXD.MAXCNT = 1;
NRF_TWIM0->SHORTS = (1UL << 7) | (1UL << 12); // write, then read, then stop
NRF_TWIM0->EVENTS_STOPPED = 0;
NRF_TWIM0->TASKS_STARTTX = 1;
while (!NRF_TWIM0->EVENTS_STOPPED && !NRF_TWIM0->EVENTS_ERROR) {}`,
    note:'The bus has strong 1 kΩ pull-ups, so the code uses high drive for the low level (H0D1).' },
  usb:{ n:'USB serial', pins:['P0.06','P1.08'], blocks:['uarte'], b:'A second chip, the interface MCU, owns the USB connector. It passes serial data between your computer and these two pins, and it also programs the nRF52833.',
    c:`static char msg[] = "hello\\r\\n";      // in RAM, not const
NRF_P0->OUTSET = 1UL << 6;           // idle level is high
NRF_P0->DIRSET = 1UL << 6;
NRF_UARTE0->PSEL.TXD = 6;            // P0.06
NRF_UARTE0->BAUDRATE = 0x01D60000;   // 115200
NRF_UARTE0->ENABLE = 8;
NRF_UARTE0->TXD.PTR = (uint32_t)msg;
NRF_UARTE0->TXD.MAXCNT = sizeof msg - 1;
NRF_UARTE0->EVENTS_ENDTX = 0;
NRF_UARTE0->TASKS_STARTTX = 1;
while (!NRF_UARTE0->EVENTS_ENDTX) {}`,
    note:'To receive, set PSEL.RXD = 40, which is P1.08 (port bit 32 plus pin 8).' },
  radio:{ n:'Antenna and crystal', pins:[], blocks:['radio','clock'], b:'The antenna is printed on the board. The 32 MHz crystal the radio needs is fitted, so start HFXO before you use the radio.',
    c:`NRF_CLOCK->EVENTS_HFCLKSTARTED = 0;
NRF_CLOCK->TASKS_HFCLKSTART = 1;
while (!NRF_CLOCK->EVENTS_HFCLKSTARTED) {}` }
};

/* What the board does with each hardware block. [ids, note] */
window.MB_BLOCKS = {
  use:[['gpio','LEDs, buttons, touch pads and edge pins.'],['timer','Refreshes the LED matrix row by row.'],['pwm','Speaker tones and LED brightness.'],['saadc','Microphone, and analog input on edge P0, P1 and P2.'],['twim','Motion sensor on the internal bus. A second instance serves accessories on P19 and P20.'],['uarte','Serial link to your computer through the interface MCU.'],['spim','Accessories on P13, P14 and P15.'],['radio','Bluetooth LE and board-to-board radio.'],['gpiote','Reacts to buttons without polling.'],['temp','Die temperature. The board has no separate thermometer.'],['rtc','Wake-ups while asleep, from the internal LFRC clock.'],['nfct','Possible on P8 and P9, if you add an antenna.']],
  not:[['usbd','D+ and D− are not connected and VBUS is grounded.']]
};

window.MB_NOTES = [
  ['Leave the DC/DC converter off','The schematic says the board is not designed for it. An inductor is fitted only so that a chip can recover if firmware enables it by mistake. Expect the higher LDO currents shown on this page.','power'],
  ['There is no 32.768 kHz crystal','Its two pins drive the speaker (P0.00) and edge P14 (P0.01). Use LFRC, calibrated against HFXO, or LFSYNT as the low frequency clock.','clock'],
  ['The reset pin is not connected','P0.18 goes nowhere, so the PSELRESET setting has no use here. The reset button goes to the interface MCU.','uicr'],
  ['The serial names look swapped','The schematic names the lines from the interface MCU’s side. UART_INT_RX is your transmit pin (P0.06) and UART_INT_TX is your receive pin (P1.08).','uarte'],
  ['The sensor interrupt needs a pull-up','P0.25 is pulled low by the sensors and the interface MCU, and has no resistor on the board. Enable the internal pull-up.','gpio'],
  ['Pins are 3.3 V only','The regulator supplies 3.3 V. An accessory that outputs 5 V can damage the chip.','gpio']
];
/* µA, typical, 3 V, LDO regulator (DC/DC off) */
window.MB_CURRENTS = [['CPU and radio sending at 0 dBm',16700],['CPU and radio receiving',16200],['Radio sending at 0 dBm',11000],['Radio receiving',10500],['CPU running from flash',5600],['CPU running from RAM',4700]];
