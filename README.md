# nrf52labs

Learn the nRF52833, the chip inside the micro:bit V2. This site joins an interactive datasheet with 13 hands-on lessons.

![The nrf52labs front page](.github/images/home.png)

## What is inside

**Interactive datasheet.** A clickable diagram of the chip, pin maps for three packages, 39 hardware blocks, and a decoder for 840 registers. It also has a list of common traps, the memory map, a battery estimate and a micro:bit V2 page.

**Pinout.** A labelled drawing of the micro:bit V2, a pin picker, a filter for special functions, and the pins to be careful with. Two more pages do the same for Nordic's nRF52 DK (nRF52832) and nRF52840 DK, and add starter code for those boards.

![The labelled micro:bit V2 pinout](.github/images/pinout.png)

**Lessons.** Each lesson has a diagram, a simulator with a challenge, a C program for the micro:bit V2, three questions and a score.

| | Lesson | | Lesson |
|---|---|---|---|
| 1 | Registers | 8 | Analog input |
| 2 | Light an LED | 9 | Serial messages |
| 3 | Read a button | 10 | Talk to a sensor over I²C |
| 4 | Timers | 11 | PPI: work without the CPU |
| 5 | Interrupts | 12 | Sleep and save power |
| 6 | Scan the LED matrix | 13 | Send a radio packet |
| 7 | PWM and sound | | |

![The simulator in the timers lesson](.github/images/lesson.png)

## Open the site

The site is plain HTML, CSS and JavaScript with no build step. Download the repository and open `docs/index.html` in a browser, or run a local server:

```sh
npm start        # then open http://localhost:8000
```

Scores are kept in your browser.

### Put it online with GitHub Pages

In the repository, go to **Settings > Pages**. Under **Build and deployment**, choose **Deploy from a branch**, then your default branch (`main` or `master`) and the `/docs` folder.

## Run the lessons on a micro:bit V2

You need the Arm GCC compiler, `make` and `curl`. On Ubuntu or Debian:

```sh
sudo apt install gcc-arm-none-eabi libnewlib-arm-none-eabi make curl
cd firmware
make LESSON=02   # or: make all
```

Plug in the board and copy `lesson02.hex` onto the MICROBIT drive. This replaces the program that is on the board. The first build downloads Nordic's register definitions and Arm's CMSIS headers.

The programs write straight to the registers and use no SDK. A micro:bit V1 has a different chip and cannot run them.

## Folders

```
docs/        the website
  js/        datasheet.js, pinout.js, dk.js, lessons.js and sims.js hold the pages and simulators
             data.js, microbit.js and course.js hold the content
             code.js and registers.js are generated
  css/       one style sheet per part, plus site.css for the frame
firmware/    the 13 lesson programs and their Makefile
tools/       scripts that generate code.js and registers.js
test/        browser test and local server
```

## Change something

- **Lesson text and questions:** edit `docs/js/course.js`.
- **Lesson programs:** edit `firmware/src/`, then run `python3 tools/build_code.py` so that the site shows the new code.
- **Registers:** `tools/build_registers.py` explains how to rebuild them from Nordic's SVD file.

Run the test before you commit. It opens every page and solves every lesson at three screen sizes.

```sh
npm ci
npx playwright install chromium
npm test
```

## Acknowledgements

This project was inspired by [ESP32 Labs](https://esp32labs.com), which teaches the ESP32 with an interactive datasheet and hands-on lessons. nrf52labs brings that idea to the nRF52833 and the micro:bit V2. It is a separate project and is not affiliated with ESP32 Labs.

## Licence

The project's own code and text are under the [MIT licence](LICENSE). The register descriptions and the micro:bit wiring data have their own licences, listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

This is an unofficial study aid. It is not affiliated with Nordic Semiconductor or the Micro:bit Educational Foundation. Check Nordic's specification before you commit a design.
