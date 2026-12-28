# Builds one lesson for the micro:bit V2 (nRF52833).  Usage: make LESSON=02, or make all
LESSON ?= 01
LESSONS = 01 02 03 04 05 06 07 08 09 10 11 12 13
CC      = arm-none-eabi-gcc
MDK     = https://raw.githubusercontent.com/NordicSemiconductor/nrfx/v2.11.0/mdk
CMSIS   = https://raw.githubusercontent.com/ARM-software/CMSIS_5/5.9.0/CMSIS/Core/Include
MDK_F   = nrf.h nrf52833.h nrf52833_bitfields.h nrf52833_peripherals.h nrf51_to_nrf52.h system_nrf52.c nrf52_to_nrf52833.h \
          nrf_peripherals.h nrf_mem.h compiler_abstraction.h system_nrf.h system_nrf52.h \
          system_nrf52833.h system_nrf52833.c system_nrf52_approtect.h nrf_erratas.h \
          nrf52_erratas.h gcc_startup_nrf52833.S nrf52833_xxaa.ld nrf_common.ld
CMSIS_F = core_cm4.h cmsis_version.h cmsis_compiler.h cmsis_gcc.h mpu_armv7.h
CFLAGS  = -mcpu=cortex-m4 -mthumb -mfloat-abi=hard -mfpu=fpv4-sp-d16 -O2 -g -Wall \
          -ffunction-sections -fdata-sections -DNRF52833_XXAA -Imdk

lesson$(LESSON).hex: src/lesson$(LESSON).c mdk/.done
	$(CC) $(CFLAGS) $< mdk/system_nrf52833.c mdk/gcc_startup_nrf52833.S \
	  -Lmdk -Tnrf52833_xxaa.ld --specs=nano.specs --specs=nosys.specs \
	  -Wl,--gc-sections -o lesson$(LESSON).elf
	arm-none-eabi-objcopy -O ihex lesson$(LESSON).elf $@
	arm-none-eabi-size lesson$(LESSON).elf

all:
	for n in $(LESSONS); do $(MAKE) LESSON=$$n || exit 1; done

clean:
	rm -f *.elf *.hex

.PHONY: all clean

mdk/.done:
	mkdir -p mdk
	cd mdk && for f in $(MDK_F); do curl -fsSO $(MDK)/$$f || exit 1; done
	cd mdk && for f in $(CMSIS_F); do curl -fsSO $(CMSIS)/$$f || exit 1; done
	touch $@
