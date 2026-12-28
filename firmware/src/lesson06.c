#include "nrf.h"

// Lesson 6: show a heart by scanning one row every 2 ms.
static const uint8_t rows[5] = {21, 22, 15, 24, 19};
static const uint8_t heart[5] = {     // bit 4 = left column
    0x0A, 0x1F, 0x1F, 0x0E, 0x04
};
#define ROWS  ((1UL<<21)|(1UL<<22)|(1UL<<15)|(1UL<<24)|(1UL<<19))
#define COLS0 ((1UL<<28)|(1UL<<11)|(1UL<<31)|(1UL<<30))  // columns 1, 2, 3, 5
#define COL4  (1UL<<5)                                   // P1.05

void TIMER1_IRQHandler(void)
{
    static uint32_t r;
    NRF_TIMER1->EVENTS_COMPARE[0] = 0;

    NRF_P0->OUTCLR = ROWS;                // all rows off
    NRF_P0->OUTSET = COLS0;               // all columns off
    NRF_P1->OUTSET = COL4;

    r = (r + 1) % 5;
    uint8_t p = heart[r];
    if (p & 0x10) NRF_P0->OUTCLR = 1UL << 28;
    if (p & 0x08) NRF_P0->OUTCLR = 1UL << 11;
    if (p & 0x04) NRF_P0->OUTCLR = 1UL << 31;
    if (p & 0x02) NRF_P1->OUTCLR = COL4;
    if (p & 0x01) NRF_P0->OUTCLR = 1UL << 30;
    NRF_P0->OUTSET = 1UL << rows[r];      // this row on
}

int main(void)
{
    NRF_P0->DIRSET = ROWS | COLS0;
    NRF_P1->DIRSET = COL4;

    NRF_TIMER1->BITMODE   = 3;
    NRF_TIMER1->PRESCALER = 4;            // 1 MHz
    NRF_TIMER1->CC[0]     = 2000;         // 2 ms per row, 100 frames/s
    NRF_TIMER1->SHORTS    = 1UL << 0;
    NRF_TIMER1->INTENSET  = 1UL << 16;    // compare 0 interrupt
    NVIC_EnableIRQ(TIMER1_IRQn);
    NRF_TIMER1->TASKS_START = 1;

    while (1) { __WFI(); }
}
