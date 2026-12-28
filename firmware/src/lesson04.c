#include "nrf.h"

// Lesson 4: blink every 250 ms, timed by hardware.
int main(void)
{
    NRF_P0->OUTCLR = 1UL << 31;
    NRF_P0->DIRSET = (1UL << 15) | (1UL << 31);

    NRF_TIMER1->BITMODE   = 3;            // 32 bits
    NRF_TIMER1->PRESCALER = 4;            // 16 MHz / 2^4 = 1 MHz
    NRF_TIMER1->CC[0]     = 250000;       // 250 ms
    NRF_TIMER1->SHORTS    = 1UL << 0;     // clear on compare 0
    NRF_TIMER1->TASKS_START = 1;

    while (1) {
        while (!NRF_TIMER1->EVENTS_COMPARE[0]) {}
        NRF_TIMER1->EVENTS_COMPARE[0] = 0;
        NRF_P0->OUT ^= 1UL << 15;         // toggle the LED
    }
}
