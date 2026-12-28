#include "nrf.h"

// Lesson 2: blink the LED in row 2, column 4.
#define ROW2 22                       // P0.22
#define COL4 5                        // P1.05, on the other port

static void wait(uint32_t n) { while (n--) { __NOP(); } }

int main(void)
{
    NRF_P1->OUTCLR = 1UL << COL4;     // column low
    NRF_P0->DIRSET = 1UL << ROW2;
    NRF_P1->DIRSET = 1UL << COL4;
    while (1) {
        NRF_P0->OUTSET = 1UL << ROW2; // on
        wait(8000000);
        NRF_P0->OUTCLR = 1UL << ROW2; // off
        wait(8000000);
    }
}
