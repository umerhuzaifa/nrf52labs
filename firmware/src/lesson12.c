#include "nrf.h"

// Lesson 12: sleep, and flash an LED for 5 ms once a second.
#define TICKS_5MS 164                     // 164 / 32768 s

void RTC0_IRQHandler(void)
{
    if (NRF_RTC0->EVENTS_COMPARE[0]) {    // start of the second
        NRF_RTC0->EVENTS_COMPARE[0] = 0;
        NRF_RTC0->CC[0] = (NRF_RTC0->CC[0] + 32768) & 0xFFFFFF;
        NRF_P0->OUTSET = 1UL << 15;
    }
    if (NRF_RTC0->EVENTS_COMPARE[1]) {    // 5 ms later
        NRF_RTC0->EVENTS_COMPARE[1] = 0;
        NRF_RTC0->CC[1] = (NRF_RTC0->CC[1] + 32768) & 0xFFFFFF;
        NRF_P0->OUTCLR = 1UL << 15;
    }
    (void)NRF_RTC0->EVENTS_COMPARE[1];
}

int main(void)
{
    NRF_P0->OUTCLR = 1UL << 31;
    NRF_P0->DIRSET = (1UL << 15) | (1UL << 31);

    NRF_CLOCK->LFCLKSRC = 0;              // LFRC: the board has no 32 kHz crystal
    NRF_CLOCK->EVENTS_LFCLKSTARTED = 0;
    NRF_CLOCK->TASKS_LFCLKSTART = 1;
    while (!NRF_CLOCK->EVENTS_LFCLKSTARTED) {}

    NRF_RTC0->PRESCALER = 0;              // 32768 ticks per second
    NRF_RTC0->CC[0] = 32768;
    NRF_RTC0->CC[1] = 32768 + TICKS_5MS;
    NRF_RTC0->INTENSET = (1UL << 16) | (1UL << 17);
    NVIC_EnableIRQ(RTC0_IRQn);
    NRF_RTC0->TASKS_START = 1;

    while (1) { __WFI(); }                // System ON sleep
}
