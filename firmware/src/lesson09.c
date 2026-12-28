#include <string.h>
#include "nrf.h"

// Lesson 9: talk to your computer. Send 1 or 0 to switch the LED.
static char tx[64];                       // EasyDMA buffers live in RAM
static volatile char rx;

static void print(const char *s)
{
    size_t n = strlen(s);
    if (n > sizeof tx) n = sizeof tx;
    memcpy(tx, s, n);                     // copy out of flash first
    NRF_UARTE0->TXD.PTR = (uint32_t)tx;
    NRF_UARTE0->TXD.MAXCNT = n;
    NRF_UARTE0->EVENTS_ENDTX = 0;
    __DMB();
    NRF_UARTE0->TASKS_STARTTX = 1;
    while (!NRF_UARTE0->EVENTS_ENDTX) {}
}

int main(void)
{
    NRF_P0->OUTCLR = 1UL << 31;
    NRF_P0->DIRSET = (1UL << 15) | (1UL << 31);

    NRF_P0->OUTSET = 1UL << 6;            // TX idles high
    NRF_P0->DIRSET = 1UL << 6;
    NRF_P1->PIN_CNF[8] = 0;               // RX is an input
    NRF_UARTE0->PSEL.TXD = 6;             // P0.06
    NRF_UARTE0->PSEL.RXD = 32 + 8;        // P1.08
    NRF_UARTE0->BAUDRATE = 0x01D60000;    // 115200
    NRF_UARTE0->ENABLE = 8;

    print("Hello from the nRF52833\r\nSend 1 or 0\r\n");
    NRF_UARTE0->RXD.PTR = (uint32_t)&rx;
    NRF_UARTE0->RXD.MAXCNT = 1;
    while (1) {
        NRF_UARTE0->EVENTS_ENDRX = 0;
        NRF_UARTE0->TASKS_STARTRX = 1;
        while (!NRF_UARTE0->EVENTS_ENDRX) {}
        __DMB();
        if (rx == '1') { NRF_P0->OUTSET = 1UL << 15; print("on\r\n"); }
        if (rx == '0') { NRF_P0->OUTCLR = 1UL << 15; print("off\r\n"); }
    }
}
