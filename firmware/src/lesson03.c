#include <stdbool.h>
#include "nrf.h"

// Lesson 3: light the centre LED while button A is held.
#define BTN_A 14

static bool pressed(void) { return !(NRF_P0->IN & (1UL << BTN_A)); }

int main(void)
{
    // Input, buffer connected (bit 1 = 0). The board already has a pull-up.
    NRF_P0->PIN_CNF[BTN_A] = 0;
    NRF_P0->OUTCLR = 1UL << 31;
    NRF_P0->DIRSET = (1UL << 15) | (1UL << 31);
    while (1) {
        if (pressed()) NRF_P0->OUTSET = 1UL << 15;
        else           NRF_P0->OUTCLR = 1UL << 15;
    }
}
