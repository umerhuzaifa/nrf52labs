#include <stdbool.h>
#include "nrf.h"

// Lesson 10: read the accelerometer. The lit column follows the tilt.
#define ACC 0x19
static uint8_t tx[2], rx[2];

static bool xfer(uint32_t ntx, uint32_t nrx)
{
    NRF_TWIM0->ADDRESS = ACC;
    NRF_TWIM0->TXD.PTR = (uint32_t)tx;  NRF_TWIM0->TXD.MAXCNT = ntx;
    NRF_TWIM0->RXD.PTR = (uint32_t)rx;  NRF_TWIM0->RXD.MAXCNT = nrx;
    // write only: LASTTX -> STOP.  write then read: LASTTX -> STARTRX, LASTRX -> STOP
    NRF_TWIM0->SHORTS = nrx ? (1UL << 7) | (1UL << 12) : (1UL << 9);
    NRF_TWIM0->EVENTS_STOPPED = 0;
    NRF_TWIM0->EVENTS_ERROR = 0;
    __DMB();
    NRF_TWIM0->TASKS_STARTTX = 1;
    while (!NRF_TWIM0->EVENTS_STOPPED) {
        if (NRF_TWIM0->EVENTS_ERROR) {    // no answer: stop the bus
            NRF_TWIM0->EVENTS_ERROR = 0;
            NRF_TWIM0->TASKS_STOP = 1;
            while (!NRF_TWIM0->EVENTS_STOPPED) {}
            return false;
        }
    }
    __DMB();
    return true;
}

int main(void)
{
    NRF_P0->PIN_CNF[8]  = 0x700;          // SCL: input, H0D1 drive
    NRF_P0->PIN_CNF[16] = 0x700;          // SDA: input, H0D1 drive
    NRF_TWIM0->PSEL.SCL = 8;
    NRF_TWIM0->PSEL.SDA = 16;
    NRF_TWIM0->FREQUENCY = 0x01980000;    // 100 kbps
    NRF_TWIM0->ENABLE = 6;

    const uint32_t cols0 = (1UL<<28)|(1UL<<11)|(1UL<<31)|(1UL<<30);
    NRF_P0->OUTSET = cols0 | (1UL << 15);
    NRF_P1->OUTSET = 1UL << 5;
    NRF_P0->DIRSET = cols0 | (1UL << 15);
    NRF_P1->DIRSET = 1UL << 5;

    tx[0] = 0x20; tx[1] = 0x57;           // CTRL_REG1_A: 100 Hz, X Y Z on
    xfer(2, 0);

    while (1) {
        tx[0] = 0x28 | 0x80;              // OUT_X_L_A, auto-increment
        if (!xfer(1, 2)) continue;
        int16_t x = (int16_t)(((volatile uint8_t *)rx)[0] | (((volatile uint8_t *)rx)[1] << 8));
        int c = 2 + x / 6000;             // about 16000 = 1 g
        if (c < 0) c = 0;
        if (c > 4) c = 4;
        NRF_P0->OUTSET = cols0;
        NRF_P1->OUTSET = 1UL << 5;
        static const uint8_t pin[5] = {28, 11, 31, 5, 30};
        if (c == 3) NRF_P1->OUTCLR = 1UL << pin[c];
        else        NRF_P0->OUTCLR = 1UL << pin[c];
        for (volatile int i = 0; i < 40000; i++) {}
    }
}
