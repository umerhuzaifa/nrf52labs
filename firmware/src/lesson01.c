#include "nrf.h"

// Lesson 1: read the chip's identity, then switch on the centre LED.
int main(void)
{
    if (NRF_FICR->INFO.PART == 0x52833) {
        NRF_P0->OUTSET = 1UL << 15;   // row 3 high
        NRF_P0->OUTCLR = 1UL << 31;   // column 3 low
        NRF_P0->DIRSET = (1UL << 15) | (1UL << 31);
    }
    while (1) { __WFE(); }
}
