#include "nrf.h"

// Lesson 7: play a scale on the speaker with PWM.
static uint16_t duty;                     // EasyDMA reads this, so RAM only

static void tone(uint32_t hz)
{
    uint32_t top = 1000000 / hz;          // counter runs at 1 MHz
    duty = top / 2;                       // 50 % duty
    NRF_PWM0->COUNTERTOP = top;
    NRF_PWM0->TASKS_SEQSTART[0] = 1;
}

static void wait_ms(uint32_t ms)
{
    NRF_TIMER1->CC[0] = ms * 1000;
    NRF_TIMER1->EVENTS_COMPARE[0] = 0;
    NRF_TIMER1->TASKS_CLEAR = 1;
    NRF_TIMER1->TASKS_START = 1;
    while (!NRF_TIMER1->EVENTS_COMPARE[0]) {}
}

int main(void)
{
    static const uint16_t scale[] = {262, 294, 330, 349, 392, 440, 494, 523};

    NRF_TIMER1->BITMODE = 3;
    NRF_TIMER1->PRESCALER = 4;

    NRF_P0->DIRSET = 1UL << 0;            // speaker on P0.00
    NRF_PWM0->PSEL.OUT[0] = 0;
    NRF_PWM0->ENABLE = 1;
    NRF_PWM0->PRESCALER = 4;              // 16 MHz / 16 = 1 MHz
    NRF_PWM0->SEQ[0].PTR = (uint32_t)&duty;
    NRF_PWM0->SEQ[0].CNT = 1;

    for (int i = 0; i < 8; i++) {
        tone(scale[i]);
        wait_ms(300);
    }
    NRF_PWM0->TASKS_STOP = 1;
    while (1) { __WFE(); }
}
