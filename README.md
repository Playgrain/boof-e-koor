# Boof-e Koor · بوف کور

A lonely painter makes the same picture every night. One night he sees it through a hole in his wall, alive. By morning the hole was never there.

**[Play it in the browser](https://playgrain.github.io/boof-e-koor/)**

A short, quiet, frightening 2D adventure for the browser, with light puzzles about a lamp and its shadows. Prologue, nine chapters and an ending, in English and Persian. Based on the novella by Sadegh Hedayat.

No combat, no chases, no score. Nothing can be lost and no puzzle can be failed for good. Best played in the dark, with sound.

## Content note

The game contains murder, death, drug use, illness and hatred toward women. It is meant for mature players. Violence is never shown.

## Controls

| Action | Mouse | Touch | Keyboard |
|---|---|---|---|
| Walk | Click the ground | Tap the ground | A and D, or arrows |
| Look or use | Click an object | Tap an object | Tab to choose, Enter to use |
| Move the lamp and other things | Drag | Drag | Arrows while it is selected |
| Draw | Drag along the line | Drag along the line | Hold Enter |
| Continue text | Click | Tap | Space or Enter |
| Show usable objects | Hold H | Press with two fingers | Hold H |
| Menu | Corner mark | Corner mark | Esc |

After three minutes without progress, the menu offers a hint. The settings have text size and speed, stronger contrast, reduced motion, sound captions, always showing usable things, and the darkness of the screen. The game saves by itself at the start of each chapter, in the browser.

## Run, test and build

Needs Node 22 or newer.

```sh
npm install
npm run dev      # play at the address it prints
npm run check    # types, linter, tests and production build
npm run preview  # play the production build
```

These need Google Chrome:

```sh
npm run check:build                                      # the production build, in a subfolder, on a phone-sized screen
npm run play -- en mouse http://localhost:5173/          # the whole game with real input (en or fa; mouse, keys or touch)
npm run screens -- http://localhost:5173/                # every menu, on a desktop and a phone
```

`play` and `screens` need `npm run dev` in another terminal. Screenshots go to `shots/`.

## Publish

`dist/` works from any folder and loads nothing from the network.

The game is on GitHub Pages. A push does not change it: to publish a new version, open Actions, "Publish to GitHub Pages", "Run workflow".

## How it is made

TypeScript, Canvas 2D and the Web Audio API, without a game engine or runtime dependencies. Every picture is drawn and every sound is synthesized by code. The design is in [docs/DESIGN.md](docs/DESIGN.md), and the architecture in [CLAUDE.md](CLAUDE.md).

## Credits

- Based on the novella *Boof-e Koor* (*The Blind Owl*) by Sadegh Hedayat. All text was written for this game.
- Fonts: [EB Garamond](public/fonts/EBGaramond-OFL.txt) and [Amiri](public/fonts/Amiri-OFL.txt), both under the SIL Open Font License 1.1.
- A Playgrain game.

## License

All rights reserved. See [LICENSE](LICENSE). The fonts keep their own licenses.
