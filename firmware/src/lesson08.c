#include "nrf.h"

// Lesson 8: a sound level meter on the middle row of LEDs.
#define N 256
static int16_t buf[N];                    // EasyDMA writes here

static int loudness(void)
{
    int lo = 32767, hi = -32768;
    for (int i = 0; i < N; i++) {
        NRF_SAADC->RESULT.PTR = (uint32_t)&buf[i];
        NRF_SAADC->RESULT.MAXCNT = 1;
        NRF_SAADC->EVENTS_STARTED = 0;
        NRF_SAADC->EVENTS_END = 0;
        NRF_SAADC->TASKS_START = 1;
        while (!NRF_SAADC->EVENTS_STARTED) {}
        NRF_SAADC->TASKS_SAMPLE = 1;
        while (!NRF_SAADC->EVENTS_END) {}
        __DMB();                          // the DMA result is now in RAM
        int v = *(volatile int16_t *)&buf[i];
        if (v < lo) lo = v;
        if (v > hi) hi = v;
    }
    return hi - lo;
}

int main(void)
{
    NRF_P0->OUTSET = 1UL << 20;           // microphone and its LED on
    NRF_P0->PIN_CNF[20] = 0x303;          // output, high drive

    NRF_SAADC->ENABLE = 1;
    NRF_SAADC->RESOLUTION = 2;            // 12 bits
    NRF_SAADC->CH[0].PSELP = 4;           // AIN3 = P0.05
    NRF_SAADC->CH[0].CONFIG = 0x00020700; // gain 4, 0.6 V reference, 10 us

    const uint32_t cols0 = (1UL<<28)|(1UL<<11)|(1UL<<31)|(1UL<<30);
    NRF_P0->OUTSET = cols0 | (1UL << 15); // row 3 on, columns off
    NRF_P1->OUTSET = 1UL << 5;
    NRF_P0->DIRSET = cols0 | (1UL << 15);
    NRF_P1->DIRSET = 1UL << 5;

    while (1) {
        int bars = loudness() / 400;      // adjust to taste
        if (bars > 0) NRF_P0->OUTCLR = 1UL << 28; else NRF_P0->OUTSET = 1UL << 28;
        if (bars > 1) NRF_P0->OUTCLR = 1UL << 11; else NRF_P0->OUTSET = 1UL << 11;
        if (bars > 2) NRF_P0->OUTCLR = 1UL << 31; else NRF_P0->OUTSET = 1UL << 31;
        if (bars > 3) NRF_P1->OUTCLR = 1UL << 5;  else NRF_P1->OUTSET = 1UL << 5;
        if (bars > 4) NRF_P0->OUTCLR = 1UL << 30; else NRF_P0->OUTSET = 1UL << 30;
    }
}
