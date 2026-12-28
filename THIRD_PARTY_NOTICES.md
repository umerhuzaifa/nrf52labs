# Third-party notices

The MIT licence in `LICENSE` covers this project's own code and text. These parts come from others and keep their own terms.

## Register descriptions

`docs/js/registers.js` is derived from `nrf52833.svd` in Nordic Semiconductor's [nrfx](https://github.com/NordicSemiconductor/nrfx) v2.11.0. It is licensed under BSD-3-Clause, copyright (c) 2010 - 2023 Nordic Semiconductor ASA. The full licence text is at the top of that file.

## micro:bit V2 wiring

`docs/js/microbit.js`, and the board notes in `docs/js/pinout.js`, are based on the [micro:bit V2.2.1 schematic and bill of materials](https://github.com/microbit-foundation/microbit-v2-hardware) by the Micro:bit Educational Foundation, licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The data was selected, rearranged and described in new words. That data is available under CC BY-SA 4.0.

## Chip facts

Facts about the nRF52833 are summarised from Nordic's [Product Specification](https://docs.nordicsemi.com/r/bundle/ps_nrf52833/page/keyfeatures_html5.html), errata and product pages. The site links to the source of each chapter. Nordic's documents are not included here.

## Downloaded when you build

`firmware/Makefile` downloads Nordic's MDK files from nrfx v2.11.0 and Arm's CMSIS 5.9.0 headers (Apache-2.0). They are not stored in this repository.

## Fonts

The site loads Barlow, Barlow Semi Condensed and B612 Mono from Google Fonts. All three are under the SIL Open Font License.

## Names

nRF52833 and Nordic Semiconductor are names of Nordic Semiconductor ASA. micro:bit is a name of the Micro:bit Educational Foundation. This is an unofficial study aid and is not affiliated with either of them.
