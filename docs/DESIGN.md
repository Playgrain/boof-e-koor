# Build "Boof-e Koor", a browser game by Playgrain

You are the lead developer, narrative designer and puzzle designer on this project. Build a short, minimal, frightening 2D adventure game based on Sadegh Hedayat's novella *Boof-e Koor* (*The Blind Owl*, بوف کور). I will playtest it and steer by describing how it feels, so keep it running and easy to change at all times.

## 1. Where to work

- You are running in a parent folder that holds one subfolder per repository. Create a new subfolder named `boof-e-koor` and do all work inside it. Do not read or change sibling folders.
- If `boof-e-koor` already exists and is not empty, stop and ask me before touching it.
- Run `git init` inside `boof-e-koor` with `main` as the default branch. Never make the parent folder a repository.
- Commit locally after each working step, with short, clear messages.
- The repo will live at `https://github.com/Playgrain/boof-e-koor`. Do not create the remote, push or deploy until I ask.

## 2. The game in brief

- **Pitch:** A lonely painter makes the same picture every night. One night he sees it through a hole in his wall, alive. By morning the hole was never there.
- **Genre:** 2D side-view adventure with light puzzles. No combat, no chases, no score.
- **Platform:** modern desktop and mobile browsers, single player, fully offline after loading.
- **Length:** 45 to 60 minutes, in a prologue, 9 short chapters and an ending.
- **Feeling:** dread, loneliness and the sense that you have been here before.

### Design pillars

When a decision is unclear, choose what serves these, in this order:

1. **Less.** Remove before adding. One room, one lamp, one sound, one color. If a screen works without an element, delete the element.
2. **Dread, not shock.** Fear comes from silence, repetition and small wrong details. No jump scares.
3. **Everything returns.** Rooms, objects, gestures and sentences come back slightly changed. Noticing this is the heart of the game.
4. **Never explain.** The book does not say what is real. The game must not either.

## 3. The book

Use this section as the source for the story. Do not rely on memory for other plot details. If you want to add something from the book that is not here, ask me.

### Part one

- A nameless painter lives alone outside the old city of Rey. He decorates pen cases, always with the same scene: a stooped old man under a cypress, and a girl in black across a stream, offering him a flower.
- An old man arrives and says he is the painter's uncle. While reaching for an old flask of wine, the painter looks through a small opening high in the wall and sees his own picture, alive. Afterwards the opening is gone, as if it had never existed.
- He searches for the girl in vain. One misty night she is at his door. She lies down on his bed, and he discovers that she is dead.
- He tries all night to draw her eyes. Near dawn they open for a moment, and he captures them.
- He dismembers the body and puts it in a suitcase. An old man with a hearse takes him to a burial place. While digging, the old man finds an ancient glazed jar and gives it to him.
- At home he sees that the jar bears the same face and eyes as his own drawing. He smokes opium and sinks into another life.

### Part two

- He is now a sick man in a small room in the city, writing to the shadow on his wall, which looks like an owl. He sees the world through two windows. His old nanny cares for him.
- Outside are a butcher and an old seller of odds and ends, whose goods lie on a cloth.
- His wife, who is also his cousin, keeps away from him. He is consumed by desire, jealousy and hatred, and believes she has many lovers, the old seller among them.
- He hears a story about his parents. His mother was a temple dancer in India, loved by twin brothers. The two were shut in a dark room with a serpent. One came out, aged and out of his mind, and nobody could be sure which brother he was.
- He remembers the river Suren, a cypress and a girl from his childhood.
- Disguised as the old man, he goes to his wife's room with a bone-handled knife, and she dies. In the mirror he sees that he has become the old seller.
- He wakes in the first room at dawn. The jar is gone, and an old man is hurrying away with something under his arm. He feels the weight of a dead body on his chest.

### What holds it together

- The old men are all one old man: uncle, hearse driver, seller, and finally the narrator. The girl, the wife and the mother also blur into one another.
- A dry, terrible laugh follows every old man.
- The cycle has no clear start or end. Critics disagree on what it means, so leave it open.

### Rules for adapting it

- **Use no text from any translation.** Modern translations are protected by copyright. Write every line fresh, in an original and restrained voice. Do not imitate or closely paraphrase known sentences from the book.
- Do not copy images, music or scenes from film adaptations or book covers.
- Credit it as "Based on the novella by Sadegh Hedayat". Do not suggest approval by his family, a foundation or a publisher.
- Never mention or use the author's own life or death in the game.

## 4. How to handle the dark material

The book contains murder, the cutting up of a body, opium and a narrator who hates women. Keep its darkness without making it a spectacle.

- **Violence happens in the dark.** When it comes, the lamp goes out, there is one sound, and time has passed. Never show or describe wounds, body parts or the act itself. The player never presses a button to hurt someone.
- **The suitcase says enough.** It is closed and very heavy.
- **Opium is smoke** that dissolves one scene into another. It is never a choice, a reward or an instruction. Show no method of use.
- **The narrator is unreliable, and the game knows it.** He accuses his wife, but what the player sees never confirms it. She is seen as a person: tired, frightened, singing to herself. Use no slurs for her.
- The girl, the wife and the mother are clearly adults. The childhood memory is innocent and contains no romance. Show no nudity or sexual content.
- Include no suicide, self-harm or instructions about poison. The wine flask is an object with a history and nobody drinks from it on screen.
- Treat Iran and India as real places with respect. Avoid "exotic East" decoration.
- Before starting, show one quiet content note: murder, death, drug use, illness and hatred toward women, for mature players.

## 5. The two rules of the world

The whole game rests on a lamp, and on two rules that the player learns without being told.

### Rule one: shadows that fit become true

- In some rooms the player can move an oil lamp. Moving it left or right slides the shadows along the wall. Moving it nearer to or farther from an object makes its shadow larger or smaller.
- Some walls hold a faint stain. When a shadow matches the stain in position and size, the two join and that thing becomes real.
- Use simple projection. With depth measured from the viewer toward the wall, and the lamp nearer to the viewer than the object:

```text
scale    = (wallDepth - lampDepth) / (objectDepth - lampDepth)
shadowX  = lampX + (objectX - lampX) * scale
```

- Accept a match within about 4% of position and size, then ease the shadow into place. As the player gets closer, a low tone becomes clearer.

### Rule two: shadows do not lie

- The painter's shadow is an owl. The girl casts no shadow at all.
- Every old man also casts the owl's shadow. Never point this out. A careful player will notice with the uncle, and others will only understand at the end.

## 6. Chapters

Part two reuses the rooms of part one with changes, which supports the theme and keeps the project small.

### Prologue: The Pen Case

The painter sits at his table. The player draws the picture by tracing four simple strokes: cypress, stream, old man, girl. The case is put on a pile of identical ones. Then another empty case appears. After the third, the strokes draw themselves.

### Part one

1. **The Uncle.** A knock. A stooped old man sits down and says almost nothing. The painter wants to offer wine, but the flask is on a high shelf. **Puzzle:** match the shadow of a stool to a tall stain on the wall, making steps. At the top, beside the flask, is a small opening. Through it the picture is alive. The old man in it laughs. When the player looks away and back, there is only wall. The uncle has gone.
2. **The Search.** Fog, a road, a cypress, a stream, then the same road again. **Puzzle:** each loop shows three cypresses, and one has a shadow falling toward the light. Walking past that one leads onward. A wrong choice only repeats the road, slightly changed. After the third loop, the painter's own house appears. Someone is sitting at the door.
3. **The Guest.** She walks in as if she knew the house, and lies down. The lamp burns low. She is cold. **Puzzle:** he must draw her eyes, but they are closed whenever the lamp is lit. The player puts out the lamp and sees them open in the dark for a moment, then lights it and chooses the right strokes from memory, in three rounds. A wrong stroke fades and can be tried again. Then the lamp goes out by itself. When it returns, the bed is empty and there is a suitcase by the door.
4. **The Hearse.** An old man is already waiting outside. The ride is long and silent, past pale houses with black windows. **Puzzle:** at the burial ground, hold the lamp so that the shadows of the cypress, a broken wall and the painter meet at one point. That is the place. Digging uncovers a jar. The old man refuses money and laughs. Ink on the painter's hands does not wash off in the stream, it spreads.
5. **The Jar.** At home, under the dust, there is a face. **Puzzle:** turn the jar and lay the drawing over it until the lines agree. They agree perfectly, though the jar is centuries old. Smoke fills the room until only the two pairs of eyes remain.

### Part two

6. **Two Windows.** The same room, smaller, in daylight that gives no warmth. The painter is ill in bed. The nanny comes and goes. One window shows the butcher's shop, and the other shows the old seller with his cloth. **Puzzle:** things are missing from the room, and they are lying on the seller's cloth: the stool, the flask, the drawing, a bone-handled knife and the jar. Looking from one window to the other changes the goods. Putting the story in order, by choosing them as they appeared in part one, makes the seller look up for the first time.
7. **The Twins.** The nanny tells the story of his mother as a shadow play on the wall, with paper figures of a dancer, two brothers and a serpent. **Puzzle:** move the two brothers until they cast a single shadow. The light goes out. One figure returns. The player is asked which one it was, and either answer gets the same reply.
8. **The River.** A walk out of the city to the Suren, bright, silent and almost beautiful. **Puzzle:** the landscape is the pen-case picture with its parts out of place. Walk around and arrange it by changing the point of view until cypress, stream, old man and girl line up. When they do, the player is standing where the old man should be.
9. **The Other Door.** Behind a door the wife is singing quietly. The narrator's words are ugly, but what is seen through the gap is only a tired woman by a lamp. **Puzzle:** the painter puts on a cloak, then a scarf, and bends his back, until his shadow fits the stain on the door. It is the owl, and it has been the owl all along. From now on he walks like the old man. The only action left is a new one: **laugh**. It is the same laugh the player has heard all game. The door opens. The lamp goes out.

### Ending: The Mirror

One lamp, one mirror. The player moves the lamp nearer, and the old man's face appears where the painter's should be. Then dawn, in the first room. The jar is gone. From the window, an old man hurries into the fog with something under his arm. The painter sits down. On the table lies an empty pen case.

The player may draw the picture again, which returns to the title, or put the pen down and blow out the lamp, which gives a few seconds of complete silence and a single owl's call. Both are endings and neither is called good or bad. This choice is our addition to the book.

On a second playthrough, change a few small things without comment, such as a different number of finished pen cases or the nanny calling the painter "uncle" once.

## 7. Controls

| Action | Mouse | Touch | Keyboard |
|---|---|---|---|
| Walk | Click the ground | Tap the ground | A and D, or arrows |
| Look or use | Click an object | Tap an object | Tab to choose, Enter to use |
| Move the lamp | Drag it | Drag it | Arrows while it is selected |
| Continue text | Click | Tap | Space or Enter |
| Menu | Corner mark | Corner mark | Esc |

- There is no inventory screen. The painter carries one object at a time, visibly in his hand.
- Show usable objects by a very slight change in light when the pointer is near. Holding H, or pressing with two fingers, shows all of them.
- Walking is slow but never annoying. Clicking a distant object again makes the scene fade directly to it.
- Nothing can be lost, no puzzle can be failed for good, and the player cannot die.
- After 90 seconds without progress, the owl shadow on the wall turns its head toward what matters. After 3 minutes, the menu also offers a written hint.

## 8. Look

| Use | Color |
|---|---|
| Darkness and figures | `#0B0A10` |
| Mid tones, walls and fog | `#2A2830` and `#55525C` |
| Paper, lamplight and text | `#E9E2D0` |
| The flower and the eyes only | `#5B5BD6` |

- Use only these colors and tones between them. The blue-violet belongs to the flower and the eyes. If it appears anywhere else, it is a mistake.
- All art is drawn with code: flat silhouettes, large empty areas and a few precise details. Use a subtle paper grain and slightly uneven edges, like an ink print.
- Faces are not drawn. The only face in the game is on the jar, and it is mostly eyes. The mirror shows posture, scarf and shadow instead of facial features.
- The flower is a morning glory (*niloofar*).
- Blood is never red and never shown as blood. It appears as ink that does not wash off.
- Let the composition carry the fear: figures too small for the room, doors slightly too narrow, windows too high.
- Animate very little. Characters move in a few held poses, like paper puppets. The fog and the lamp flame are the only things that always move.
- Change one detail when the player is not looking: one more pen case, a door now ajar, a shadow a moment late.

## 9. Sound

Sound carries half of the fear, so treat it as equal to the picture.

- Generate all sound with the Web Audio API. Use no audio files. Start audio only after the first player input.
- Silence is the normal state. Each scene has at most one background sound, such as wind, the lamp, distant water or a fly.
- Music is rare: single plucked or bowed notes with long gaps, in a Persian mode such as Dashti or Homayoun, including its quarter tones. Do not write full melodies.
- The **laugh** is the most important sound: dry, short, hollow and not quite human. Build it from filtered noise and a rough low tone. Hold it back, and use it no more than about 8 times in the game.
- Use no voices. Text appears in silence.
- Never use sudden loud sounds. Keep the maximum volume limited.

## 10. Words

- The narrator speaks to his shadow, in short lines at the bottom of the screen. Most scenes need fewer than 60 words, and the whole game fewer than 1,500.
- The voice is calm, precise and tired. It states strange things as plain facts. Avoid poetic decoration, exclamation marks and explanations of feelings.
- Repeat a few original sentences in different chapters, where their meaning has changed.
- Examples of the tone, written for this game:
  - "My uncle came today. I do not have an uncle."
  - "The wall is dry. There has never been a window here."
  - "I have drawn this tree many times. I have never seen it."
- **Languages:** English and Persian from the beginning. Keep all text in one file per language, so more can be added later. Write the Persian as natural literary Persian, not as a word-for-word translation, and tell me that it needs review by a native speaker.
- Support right-to-left layout properly. Do not mirror the scenes themselves.
- Bundle one open-license font for each script, with its license file, and load nothing from the network.

## 11. Screens

- **Title:** the empty wall, the lamp, and the owl's shadow. The title is shown in Persian and Latin letters: بوف کور and Boof-e Koor. Options: "Begin" or "Continue", "Chapters" once reached, and "Settings".
- **Settings:** language, volume, text size, text speed, stronger contrast, reduced motion, and always showing usable objects.
- **In game:** no permanent interface except one small mark in a corner for the menu.
- **Credits:** the book and author, font licenses, and the Playgrain icon with "A Playgrain game". The icon appears only here, small and in grayscale above the name on the title screen, and as the favicon, because its bright colors would break the mood elsewhere.
- Save automatically at the start of each scene in `localStorage`, with a version number. Wrap all access in try/catch, and keep the game fully playable if storage is missing or corrupt.

## 12. Technology

- TypeScript in strict mode, Vite, and the Canvas 2D API. Use no game engine, no UI framework and no runtime dependencies. Vitest and a linter are fine as development tools.
- Draw scenes on canvas, and place text, menus and focusable controls as HTML over it, so they stay sharp and accessible.
- Use a scene area of 1600 x 900 units that fits any screen, with darkness filling the rest. On portrait phones, ask the player to rotate. Support high-density displays, capped at 2x.
- Describe scenes as data: objects, positions, depths, stains, lines and triggers. A small scene runner plays them. Add special code only where a puzzle really needs it.
- Keep story state in one plain object with named flags. Loading a chapter must rebuild the correct state.
- Keep puzzle logic separate from drawing, so it can be tested without a browser.
- Set Vite's `base` to `'./'` so the build works from any subfolder, including GitHub Pages.

Suggested layout, which you may improve if you have a good reason:

```text
boof-e-koor/
  CLAUDE.md
  README.md
  index.html
  package.json
  public/icon.svg
  public/fonts/
  src/
    main.ts
    config.ts       tunable numbers: tolerances, timings, colors
    engine/         scene runner, state, save, transitions
    light/          lamp, projection, shadows, matching
    scenes/         one folder per chapter: data and special logic
    render/         silhouettes, grain, fog, flame
    audio/
    input/
    ui/             text, title, settings, hints, credits
    text/           en.ts, fa.ts
  tests/
```

### Playgrain icon

Save this exact SVG as `public/icon.svg`.

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" role="img" aria-label="Playgrain">
  <rect width="1000" height="1000" fill="#2A1E5C"/>
  <g stroke-width="30" stroke-linejoin="round">
    <path fill="#FFF3DC" stroke="#FFF3DC" d="M500 435C395 350 385 225 500 85C615 225 605 350 500 435Z"/>
    <path fill="#FFC23D" stroke="#FFC23D" transform="rotate(90 500 500)" d="M500 435C395 350 385 225 500 85C615 225 605 350 500 435Z"/>
    <path fill="#FFF3DC" stroke="#FFF3DC" transform="rotate(180 500 500)" d="M500 435C395 350 385 225 500 85C615 225 605 350 500 435Z"/>
    <path fill="#FFF3DC" stroke="#FFF3DC" transform="rotate(270 500 500)" d="M500 435C395 350 385 225 500 85C615 225 605 350 500 435Z"/>
  </g>
</svg>
```

## 13. Accessibility

- The whole game works by keyboard, with a visible focus mark that fits the style.
- No puzzle depends on color or sound alone. Give the lamp's matching tone a visual equal, such as the stain becoming sharper.
- Important sounds have optional captions, such as "a dry laugh, behind the wall".
- Reduced motion calms the fog, flame and smoke. Turn it on by default when the system asks for it.
- Text can be enlarged and has strong contrast. Text never disappears before the player continues.

## 14. Build in milestones

Finish each milestone completely, then stop. Tell me how to run it, what to try and what you would like feedback on. Wait for my reply before starting the next one.

1. **One frightening room:** project setup, the painter's room, walking, the lamp with real shadows, the owl shadow, the prologue and Chapter 1, including the laugh. Use near-final look and sound, because the mood is what we are testing.
2. **The night:** Chapters 2 and 3, saving, and the text system in both languages.
3. **The burial:** Chapters 4 and 5, completing part one.
4. **The other life:** Chapters 6 and 7.
5. **The circle closes:** Chapters 8 and 9, and the ending.
6. **Polish:** title, settings, hints, chapter select, second-playthrough changes, touch, accessibility, and a pass that removes everything unnecessary.
7. **Release:** README, production build check, and a GitHub Actions workflow for GitHub Pages that runs only when I trigger it manually.

## 15. Quality checks

Before calling any milestone done:

- The type check, linter, tests and production build all pass.
- Test shadow projection and matching, that each puzzle has a reachable solution, story flags, loading every chapter directly, corrupt saved data, and that both languages contain the same text keys.
- Run an automated playthrough of all finished chapters, from start to end, to prove that nothing can get stuck.
- If you have browser tools, play it yourself, look at screenshots of every scene in both languages and check the console for errors. If you don't, tell me exactly what you could not verify.
- Look at each screenshot and ask: what can be removed?
- Never say something works if you did not check it.

Add a development-only panel, toggled with the backquote key or F2: jump to any chapter, show object outlines and stains, show lamp values and solve the current puzzle. Keep it out of the production build.

## 16. How to work with me

- Make sensible decisions about small details yourself and mention them briefly. Ask only when a choice would be hard to reverse, would change the design pillars or would change the story.
- When I describe a feeling, such as "this room isn't scary" or "the fog is boring", translate it into specific changes, make them and tell me what you changed.
- If a puzzle or rule here turns out not to work, say so and suggest a better one. Don't follow it silently, and don't change it silently either.
- Do not add combat, chases, collectibles, achievements, online features, ads, analytics or network requests.
- Prefer simple, readable code over clever abstractions.
- Write a `CLAUDE.md` with the commands, the architecture, the design pillars, the content rules from section 4 and the conventions, and keep it current. Save this full brief as `docs/DESIGN.md`, and update it when we change the design.
- Write a `README.md` with the pitch, controls, content note, credits, and how to run, test and build. Ask me which license I want before adding one.

Start now with milestone 1. First give me a plan of no more than 10 lines, then build it without waiting for approval.


## Changes and additions

Decisions made while building, newest milestone last. The brief above is otherwise unchanged.

### Milestone 1

- **The ink needs him less and less.** The first pen case is drawn by hand, in the second the ink runs ahead, the third only needs a touch, the fourth draws itself. In every case the old man sits a little nearer to the stream. No text mentions it.
- **The pile grows by four** although three cases were painted, and by one more while he looks through the opening.
- **The uncle's shadow outlasts him.** He is gone when the painter looks back, but the owl stays on the wall until the painter has climbed down.
- **The stool has three treads**, so that its shadow can honestly be a staircase.
- **Size may be off by 5%** instead of 4%, because 4% was under four pixels of lamp movement on a laptop. Position is stricter, at 3.5% of the scene width. The shadow must rest on the stain for a third of a second, so sweeping past does not solve it.
- **Brought forward from milestone 6:** a minimal title and menu, the owl's glance and written hints, because the room could not be tested fairly without them. Saving follows in milestone 2.
- **The room has no window yet.** The ending needs one ("From the window, an old man hurries into the fog"). To decide before milestone 5: a window that was always there, or the open door.

### Milestone 2

- **The laugh was rebuilt** after the first playtest, where it did not frighten. It is now a model of an old throat, dry and close. The picture and the water stop for a second and a half before it, he faces us while he laughs, and the last two breaths come from the painter's side of the wall. Three versions (`near`, `deep`, `whisper`) can be heard from the development panel. `near` is used until the user chooses.
- **Darkness can be calibrated.** "Move the light until you can only just see the owl" is shown once before the first game and stays in the settings.
- **A draft teaches the lamp.** After the painter fails to reach the flask, the flame is pushed toward the stool and the shadow swings toward the stain and back. Once, with one plain sentence.
- **The road:** the tree is chosen by walking past it. Leaving at the edge of the picture counts as a wrong choice. The wrong shadow is under another tree after every walk, so it cannot be found by counting.
- **Her eyes** are drawn in three parts: the outline, the brow, and where they look. In the first two rounds they look past the player, in the last one at the player. They open again every few seconds in the dark, so nothing can be missed for good.
- Finished chapters continue into the next one, and "Continue" returns to the start of the last chapter reached.

### Milestone 3

- **The burial puzzle follows real light.** Shadows from one lamp always spread apart, so three of them can only end at the same point if the things stand in one line with the lamp. The painter, the ruin and the cypress do, and their shadows have different lengths. There is exactly one place for the lamp, far away at the front on the left.
- **The knife with the bone handle** now lies on the table at the end of chapter 3, named once. Chapter 6 asks for the things of part one in order, and without this the knife would never have been seen.
- **The jar's face has no mouth.** With one it looked friendly.
- The ink is washed four times. The last time it fills the picture, which is the way home.
- When he comes home, only four pen cases are left on the table.
- The old man laughs once during the ride and once at the grave. Three laughs are used so far.

### Milestone 4

- **The second room is the first one, smaller.** Nearer side walls, a lower ceiling and two windows that are too high to look out of. It answers part of the question about the window: only the second room has any.
- **The goods change only when he looks away.** A wrong choice leaves a gap on the cloth until the next look. In the other window one more bundle hangs at the butcher's after every look.
- **The drawing** of her eyes hangs between the two windows once the things are back.
- **The brother who comes out** is cut as a bent old man, and his shadow is the owl. No text mentions it.
- **The nanny** stands straight and casts her own shadow. She is the only one in part two who does. Her "uncle" for the second playthrough is written, and waits for the flag `again`.
- The old man laughs once in each chapter. Five laughs are used so far.

### Milestone 5

- **The river is the picture, seen from inside.** The player walks in the landscape itself. Cypress, stream and girl stand at different distances, so they only form the picture from one place, and the old man is the part that is missing. Whoever makes it right is standing where he sits. Then the land closes until it is as large as a pen case.
- **The disguise** can be tried in any order, but the back only bends once the cloak and the scarf are on. The shadow was the owl before he touched them.
- **Through the gap** there is a tired woman alone with a lamp, and a chair against the inside of the door. He takes the chair as proof against her. No text corrects him. Unlike the girl of part one, whose outline she shares, she has a shadow.
- **The player never presses anything to hurt her.** The last action is the word "Laugh". Then the door opens, the lamp goes out, something small falls, and time has passed.
- **The window question is settled: the open door.** The first room still has no window, as the game has insisted since chapter 1. He sees the old man leave through the door.
- **Dawn has no chapter card**, because it is the same night. It is saved like a chapter.
- Seven laughs are used: the picture, the ride, the grave, the street, the play, the other door and the mirror. The last two are his own.

### Milestone 6

- **Title:** "Continue" returns to the start of the last chapter. "Chapters" lists everything reached in any playthrough. After an ending there is nothing to continue, only "Begin" and "Chapters".
- **Settings** now has text size, text speed, stronger contrast and always showing usable things. Stronger contrast opens the middle tones the same way as the darkness setting, so figures stay dark and the colors stay in the palette. It is on by default if the system asks for more contrast.
- **Second playthrough:** nine pen cases instead of seven, the door stands slightly open in the prologue, there are already footprints on the road, and the nanny says "uncle" once. Nothing mentions it.
- **One tap too many** after a line no longer makes the painter walk away. On the road it counted as a wrong choice.
- **Removal pass:** two unused lines of text were deleted. No unused code was found.

### Milestone 7

- **Publishing is manual.** The workflow runs all checks, builds and publishes, and only starts by hand. First published on 2026-12-16, when the user also made the repository public.
- **License:** all rights reserved, chosen by the user. The fonts keep their own licenses.
- **Laugh:** `deep`, chosen by the user after hearing all three.
- **Still open:** a native review of the Persian.

### After milestone 7

- **The title has a way back** to the Playgrain homepage, because the homepage can be a Home Screen app, which has no browser back button.
