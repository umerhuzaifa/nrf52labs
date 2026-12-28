#include "nrf.h"

// Lesson 11: blink with no CPU at all. TIMER -> PPI -> GPIOTE.
int main(void)
{
    NRF_P0->OUTSET = 1UL << 15;           // row 3 on
    NRF_P0->DIRSET = 1UL << 15;

    // GPIOTE channel 0: task mode (3), pin 31 (column 3), toggle (3), start high
    NRF_GPIOTE->CONFIG[0] = 3UL | (31UL << 8) | (3UL << 16) | (1UL << 20);

    NRF_TIMER1->BITMODE   = 3;
    NRF_TIMER1->PRESCALER = 4;
    NRF_TIMER1->CC[0]     = 500000;       // 500 ms
    NRF_TIMER1->SHORTS    = 1UL << 0;

    NRF_PPI->CH[0].EEP = (uint32_t)&NRF_TIMER1->EVENTS_COMPARE[0];
    NRF_PPI->CH[0].TEP = (uint32_t)&NRF_GPIOTE->TASKS_OUT[0];
    NRF_PPI->CHENSET   = 1UL << 0;

    NRF_TIMER1->TASKS_START = 1;
    while (1) { __WFI(); }                // no interrupt is enabled
}
