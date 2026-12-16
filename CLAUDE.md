# Boof-e Koor

A short, frightening 2D browser game by Playgrain, based on Sadegh Hedayat's novella. The full brief, with later decisions at its end, is `docs/DESIGN.md`. Read it before changing story, puzzles or mood, and update it when the design changes.

Status: all 7 milestones are built. Open: the user has not played milestones 3 to 7 yet, and the Persian needs a native review. The laugh is `deep`, chosen by the user. License: all rights reserved.

## Commands

- `npm run dev`: start the game. Backquote or F2 opens the development panel.
- `npm run check`: types, linter, tests and production build. Must pass before a milestone is done.
- `npm run play -- en mouse http://localhost:5173/`: real playthrough in Chrome with screenshots in `shots/` (`en` or `fa`, `mouse`, `keys` or `touch`). Needs the dev server.
- `npm run screens -- http://localhost:5173/`: opens every menu on a desktop and a phone in both languages and fails if something is cut off. Needs the dev server.
- `npm run check:build`: serve `dist/` from a subfolder and test it on a phone-sized touch screen. Build first.

Other Playgrain games may be running on nearby ports. Do not stop servers you did not start.

## Architecture

- `src/engine/world.ts`: the whole game without drawing or sound. It knows time, the story and player actions, so tests can play it in Node.
- `src/scenes/`: scenes are data: actors, props, stains, hotspots, hints, and triggers that run lists of steps (`engine/actions.ts`). The first trigger whose conditions hold is used, so order matters. `room.ts` holds the room shared by several chapters, `picture.ts` the picture that returns everywhere.
- `src/light/` and `src/puzzles/`: pure puzzle logic. `tests/player.ts` knows how to finish every chapter: extend it with each new one.
- A puzzle that needs more than hotspots and the room lamp is a class in `src/puzzles/` that extends `Puzzle`: it offers handles to press or drag, and the input layer makes them work with mouse, touch and keys. Start it from a scene with `puzzle('name')`.
- `src/shapes/`: silhouettes as points. `src/render/`: draws a world, never changes it.
- `src/audio/voices.ts`: every sound, made from noise and simple waves, on any audio context.
- `src/input/`: usable things are real HTML buttons over the canvas, so Tab, Enter and touch work.
- `src/ui/`: lines, captions, title, note, menu. `src/text/`: one file per language with the same keys.
- `world.again`: true once an ending has been seen. Scenes test the flag `again` for the small changes of a second playthrough. Never comment on them in text.
- `src/config.ts`: tolerances, timings, colors.
- `src/dev/`: loaded only when `import.meta.env.DEV` is true.

## Design pillars, in order

1. **Less.** Remove before adding.
2. **Dread, not shock.** Silence, repetition, small wrong details. No jump scares, no sudden loud sounds.
3. **Everything returns**, slightly changed.
4. **Never explain.** The game does not say what is real.

World rules: shadows that fit become true. Shadows do not lie: the painter and every old man cast an owl, the girl casts nothing. Never point this out, in text, hints or captions.

## Content rules

- Violence happens in the dark: the lamp goes out, one sound, time has passed. Never show or describe wounds, body parts or the act. The player never presses a button to hurt someone.
- The suitcase is closed and heavy. That is enough.
- Opium is only smoke between scenes. Never a choice, a reward or an instruction.
- The narrator is unreliable. What the player sees never confirms what he says about his wife. She is a person. No slurs.
- The girl, the wife and the mother are clearly adults. The childhood memory is innocent. No nudity or sexual content.
- No suicide, self-harm or poison instructions. Nobody drinks the wine on screen.
- Iran and India are real places. No "exotic East" decoration.
- Write every line fresh. No text from any translation, no images or music from films or covers. Story facts come only from section 3 of the brief. Never mention the author's own life or death.

## Conventions

- Only the palette in `config.ts` and tones between its colors. Blue-violet is for the flower and the eyes only.
- Lines are short, calm and plain. No exclamation marks. Every key exists in both languages. The Persian still needs a native review.
- At most one background sound per scene, and at most 8 laughs in the whole game (7 used).
- No runtime dependencies, no network requests, no audio or image files except the icon.
- Push to `main` (public repository, GitHub account `anvari1313`) after each milestone. `.github/workflows/pages.yml` publishes to https://playgrain.github.io/boof-e-koor/ and only runs when started by hand. Never start it unless asked.
