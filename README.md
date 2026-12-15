# Boof-e Koor · بوف کور

A lonely painter makes the same picture every night. One night he sees it through a hole in his wall, alive. By morning the hole was never there.

A short 2D adventure for the browser, with light puzzles about a lamp and its shadows. In English and Persian. Based on the novella by Sadegh Hedayat.

**In development.** The whole story can be played, from the prologue to both endings.

## Content note

The game contains murder, death, drug use, illness and hatred toward women. It is meant for mature players.

## Controls

| Action | Mouse | Touch | Keyboard |
|---|---|---|---|
| Walk | Click the ground | Tap the ground | A and D, or arrows |
| Look or use | Click an object | Tap an object | Tab to choose, Enter to use |
| Move the lamp | Drag it | Drag it | Arrows while it is selected |
| Draw | Drag along the line | Drag along the line | Hold Enter |
| Continue text | Click | Tap | Space or Enter |
| Show usable objects | Hold H | Press with two fingers | Hold H |
| Menu | Corner mark | Corner mark | Esc |

## Run, test and build

Needs Node 22 or newer.

```sh
npm install
npm run dev      # play at the address it prints
npm run check    # types, linter, tests and production build
npm run preview  # play the production build
```

`dist/` works from any folder and loads nothing from the network.

## Credits

- Based on the novella *Boof-e Koor* (*The Blind Owl*) by Sadegh Hedayat.
- Fonts: [EB Garamond](public/fonts/EBGaramond-OFL.txt) and [Amiri](public/fonts/Amiri-OFL.txt), both under the SIL Open Font License 1.1.
- A Playgrain game.
