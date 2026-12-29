# nrf52labs

Learn the nRF52833, the chip inside the micro:bit V2. This site joins an interactive datasheet with 13 hands-on lessons. It also has datasheets for the nRF52832 and the nRF52840.

![The nrf52labs front page](.github/images/home.png)

## What is inside

**Interactive datasheets.** One for each of three chips, with a switch between them. Each has a clickable diagram of the chip, pin maps for every package, a page for each hardware block with its known errata, a register decoder, a list of common traps, the memory map, a battery estimate and the ratings. The nRF52833 also has a micro:bit V2 page.

| | nRF52832 | nRF52833 | nRF52840 |
|---|---|---|---|
| Flash and RAM | 512 kB, 64 kB | 512 kB, 128 kB | 1 MB, 256 kB |
| GPIO pins | 32 | 42 | 48 |
| Packages | 2 | 3 | 3 |
| Hardware blocks | 38 | 39 | 41 |
| Registers | 711 | 840 | 875 |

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
             chips.js, chip832.js and chip840.js hold what differs on each chip
             code.js and the registers*.js files are generated
  css/       one style sheet per part, plus site.css for the frame
firmware/    the 13 lesson programs and their Makefile
tools/       scripts that generate code.js and the register files
test/        browser test and local server
```

## Change something

- **Lesson text and questions:** edit `docs/js/course.js`.
- **Lesson programs:** edit `firmware/src/`, then run `python3 tools/build_code.py` so that the site shows the new code.
- **Registers:** `tools/build_registers.py` explains how to rebuild them from Nordic's SVD files.
- **Datasheet facts:** `docs/js/data.js` holds the nRF52833. The other two chips start from it, and `chip832.js` and `chip840.js` replace what differs.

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
