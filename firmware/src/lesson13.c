#include <stdbool.h>
#include "nrf.h"

// Lesson 13: press A on one micro:bit, and the LED toggles on the other.
// Flash the same program to both boards.
static volatile uint8_t packet[1];

static bool pressed(void) { return !(NRF_P0->IN & (1UL << 14)); }

static void radio_off(void)
{
    NRF_RADIO->TASKS_DISABLE = 1;
    while (NRF_RADIO->STATE != 0) {}      // 0 = disabled
}

static void listen(void)
{
    NRF_RADIO->EVENTS_DISABLED = 0;
    NRF_RADIO->TASKS_RXEN = 1;            // READY starts RX, END disables
}

static void send(uint8_t value)
{
    radio_off();
    packet[0] = value;
    __DMB();
    NRF_RADIO->EVENTS_DISABLED = 0;
    NRF_RADIO->TASKS_TXEN = 1;
    while (!NRF_RADIO->EVENTS_DISABLED) {}
}

int main(void)
{
    NRF_P0->PIN_CNF[14] = 0;              // button A
    NRF_P0->OUTCLR = 1UL << 31;
    NRF_P0->DIRSET = (1UL << 15) | (1UL << 31);

    NRF_CLOCK->EVENTS_HFCLKSTARTED = 0;   // the radio needs the crystal
    NRF_CLOCK->TASKS_HFCLKSTART = 1;
    while (!NRF_CLOCK->EVENTS_HFCLKSTARTED) {}

    NRF_RADIO->MODE        = 0;           // Nordic proprietary, 1 Mbps
    NRF_RADIO->FREQUENCY   = 50;          // 2450 MHz
    NRF_RADIO->TXPOWER     = 0;           // 0 dBm
    NRF_RADIO->BASE0       = 0x4C4E5246;  // 4-byte base address
    NRF_RADIO->PREFIX0     = 0x33;        // 1-byte prefix
    NRF_RADIO->TXADDRESS   = 0;
    NRF_RADIO->RXADDRESSES = 1;
    NRF_RADIO->PCNF0       = 0;           // fixed length, no header
    NRF_RADIO->PCNF1       = 1UL | (1UL << 8) | (4UL << 16); // 1 byte, 4-byte base
    NRF_RADIO->CRCCNF      = 2;           // 16-bit CRC
    NRF_RADIO->CRCPOLY     = 0x11021;
    NRF_RADIO->CRCINIT     = 0xFFFF;
    NRF_RADIO->PACKETPTR   = (uint32_t)packet;
    NRF_RADIO->SHORTS      = (1UL << 0) | (1UL << 1); // READY->START, END->DISABLE

    listen();
    while (1) {
        if (NRF_RADIO->EVENTS_DISABLED) { // a packet has ended
            __DMB();
            if (NRF_RADIO->CRCSTATUS && packet[0] == 'A') NRF_P0->OUT ^= 1UL << 15;
            listen();
        }
        if (pressed()) {
            send('A');
            listen();
            for (volatile int i = 0; i < 1000000; i++) {} // simple debounce
            while (pressed()) {}
        }
    }
}
