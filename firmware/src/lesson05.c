#include "nrf.h"

// Lesson 5: button A toggles the LED from an interrupt.
void GPIOTE_IRQHandler(void)
{
    NRF_GPIOTE->EVENTS_IN[0] = 0;
    (void)NRF_GPIOTE->EVENTS_IN[0];       // let the clear take effect
    NRF_P0->OUT ^= 1UL << 15;
}

int main(void)
{
    NRF_P0->PIN_CNF[14] = 0;              // button A, input
    NRF_P0->OUTCLR = 1UL << 31;
    NRF_P0->DIRSET = (1UL << 15) | (1UL << 31);

    // Channel 0: event mode (1), pin 14, falling edge (2)
    NRF_GPIOTE->CONFIG[0] = 1UL | (14UL << 8) | (2UL << 16);
    NRF_GPIOTE->EVENTS_IN[0] = 0;
    NRF_GPIOTE->INTENSET = 1UL << 0;
    NVIC_SetPriority(GPIOTE_IRQn, 3);
    NVIC_EnableIRQ(GPIOTE_IRQn);

    while (1) { __WFI(); }                // sleep between presses
}
