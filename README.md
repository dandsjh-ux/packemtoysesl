# Packem Toys: Night Shift

A first-person horror game that teaches words for textures and touch.
The player is a security guard in an abandoned toy factory. Seven doors stand between the player and morning. Each door opens for one word: how something feels.

## Play

Play online: https://dandsjh-ux.github.io/packemtoysesl/

To run it on your own computer it needs a small web server, because browsers do not load the game files from a double-clicked page:

    python tools/serve.py

Then open http://localhost:8811.

| | Computer | Touchscreen |
|---|---|---|
| Walk | W A S D or arrow keys | Left thumb |
| Run | Hold Shift | Push the left thumb all the way |
| Look | Mouse | Right thumb |
| Touch, open, read | E or click | Tap the thing, or the round button |
| Notebook | N | Notebook button |
| Pause | P | Pause button |

## The seven doors

| Door | Room | Hidden object | Answer | Other words in the room |
|---|---|---|---|---|
| 1 | Boiler Room | Bare bricks | ROUGH | smooth, flaky, scalding |
| 2 | Teddy Bear Room | Bear's stuffing | FLUFFY | silky, coarse, lumpy |
| 3 | Machine Room | Drive chain | GREASY | ridged, icy, gritty |
| 4 | Brush and Paint Shop | Hanging broom | BRISTLY | spongy, rubbery, crumbly |
| 5 | Doll Repair Room | Broken mirror | JAGGED | velvety, wiry, leathery |
| 6 | Colour Mixing Room | Liquid in tank three (blood) | VISCOUS | sticky, powdery, runny |
| 7 | Present Room | Hand in the box | CLAMMY | slimy, bumpy, prickly |

Students must find and touch the object before the door accepts a word. Touching is silent: the description appears in the middle of the screen for students to read, with the touch word below it. It stays until they press E, click or tap. Every room has a touch chart on a wall, and the notebook keeps every word they have felt.

Help grows with each wrong answer: first a pointer to the chart, then the first letter, then the meaning. A close word (for example "hard" for bricks) gets its own message. Every third wrong answer brings a scare.

Spoken lines have English and Chinese subtitles. **Chinese subtitles: On / Off** is on the start card and the pause screen. The Chinese is in `ZH` in `js/data.js`.

## The toy maze

Behind door seven is the Toy Floor, a maze of 15 by 16 squares. All the toys wake up and slowly walk after the player. Green arrows on the floor point to the exit, which leads back to the Welcome Hall and the end of the story.

If a toy catches the player, the toys hug the player, the screen goes dark, and the player can try the maze again. Each new try has more arrows and slower toys. The maze has no dead ends, and the toys are always slower than a walking player while they are near.

At the end there is a shift report with a short writing task, which counts the touch words used.

## For the teacher

- **Scares: Gentle** makes the scares quieter, and the toys keep further away. **Flashing lights: Reduced** removes the flicker. Both are on the start card and the pause screen.
- The start card warns about loud noises, darkness, flashing lights and the blood in room 6.
- The game saves at each door in that browser, so a student can continue.
- On a slow computer, choose Pause, then Picture: Low.
- To jump to a room, add `?skip=4` (1 to 7) to the address. `?skip=8` starts in the maze.

## Files

- `js/data.js`: all words, clues, meanings and spoken lines
- `js/game.js`: story, scares, doors. `js/rooms.js` and `js/hall.js`: the rooms. `js/maze.js`: the maze, the chase and the hug. `js/toys.js`: the toys
- `audio/`, `tex/`: sounds and textures, made by the scripts in `tools/`
- `tools/gen-audio.mjs` makes the voices again with Fish Audio S3 Pro through OpenRouter. It reads `OPENROUTER_API_KEY` from the environment

## Credits

3D engine: three.js (MIT licence). Fonts: Barlow, and for the children's names Gochi Hand, Gaegu, Reenie Beanie, Covered By Your Grace, Indie Flower, Just Me Again Down Here, Swanky and Moo Moo, Nanum Pen Script and Loved by the King (all SIL Open Font Licence). Voices: Fish Audio S3 Pro. Models, textures and sound effects are made by the code in this folder.
