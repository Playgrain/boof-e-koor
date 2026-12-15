import { COLORS, SCENE_H, SCENE_W } from '../config';
import type { World } from '../engine/world';
import { JAR, JarPuzzle } from '../puzzles/jar';
import { outline, type Shape } from '../shapes/geometry';
import { HER, drawEye, drawEyes } from './eyes';
import { drawFlower } from './picture';
import { faint, fog, glow, mix, pathOf, waver, type Ctx } from './tools';

const { dark, wall, fog: mist, paper } = COLORS;
const SIZE = 0.92;

const body: Shape = [
  outline([[-110, 372, 1], [-190, 290], [-238, 120], [-232, -40], [-190, -150], [-118, -222], [-92, -262], [-116, -306, 1], [116, -306, 1], [92, -262], [118, -222], [190, -150], [232, -40], [238, 120], [190, 290], [110, 372, 1]], 131, 1.6),
];

/** Something at an angle on the round jar. `draw` gets its place and how narrow it looks. */
function around(turn: number, angle: number, draw: (x: number, narrow: number) => void): void {
  const a = turn + angle;
  if (Math.cos(a) > 0.04) draw(Math.sin(a) * JAR.radius, Math.cos(a));
}

export function drawJar(g: Ctx, world: World, calm: boolean): void {
  const puzzle = world.puzzle instanceof JarPuzzle ? world.puzzle : null;
  const t = calm ? 0 : world.time;
  const turn = puzzle?.turn ?? 2.5;
  const flicker = 1 + waver(t) * 0.035;
  g.fillStyle = dark;
  g.fillRect(0, 0, SCENE_W, SCENE_H);
  glow(g, 560, 560, 1000, mist, 0.62 * flicker);

  g.save();
  g.translate(JAR.x, JAR.y);
  const path = pathOf(body);
  const clay = g.createLinearGradient(-240, 0, 240, 0);
  clay.addColorStop(0, mix(wall, paper, 0.3 * flicker));
  clay.addColorStop(0.3, mix(mist, paper, 0.42 * flicker));
  clay.addColorStop(1, mix(dark, wall, 0.55));
  g.fillStyle = clay;
  g.fill(path);
  g.clip(path);
  // The glaze has cracked, and the cracks turn with the jar.
  g.strokeStyle = faint(dark, 0.34);
  g.lineWidth = 1.2;
  for (let i = 0; i < 26; i++) {
    around(turn, i * 0.2417, (x, narrow) => {
      const top = -200 + ((i * 97) % 420);
      g.beginPath();
      g.moveTo(x, top);
      g.lineTo(x + 16 * narrow, top + 34);
      g.lineTo(x - 5 * narrow, top + 72);
      g.lineTo(x + 12 * narrow, top + 108);
      g.stroke();
    });
  }
  for (const y of [-176, 236]) {
    g.lineWidth = 5;
    g.strokeStyle = faint(dark, 0.55);
    g.beginPath();
    g.moveTo(-250, y - 12);
    g.quadraticCurveTo(0, y + 20, 250, y - 12);
    g.stroke();
  }
  // Morning glories around a face that is mostly eyes.
  for (let i = 0; i < 7; i++) {
    const a = 1.22 + i * 0.64;
    around(turn, a, (x, narrow) => {
      g.save();
      g.translate(x, i % 2 ? 60 : -70);
      g.scale(narrow, 1);
      drawFlower(g, 0, 0, 17);
      g.restore();
    });
  }
  around(turn, 0, (x, narrow) => {
    g.save();
    g.translate(x, 18);
    g.scale(narrow, 1);
    g.strokeStyle = faint(dark, 0.62);
    g.lineWidth = 4;
    g.beginPath();
    // A veil, and a chin. There is no mouth.
    g.moveTo(-158, 178);
    g.bezierCurveTo(-232, 40, -186, -150, 0, -158);
    g.bezierCurveTo(186, -150, 232, 40, 158, 178);
    g.moveTo(-150, 20);
    g.bezierCurveTo(-138, 112, -62, 168, 0, 176);
    g.bezierCurveTo(62, 168, 138, 112, 150, 20);
    g.moveTo(0, -158);
    g.bezierCurveTo(-30, -112, -112, -92, -160, -40);
    g.moveTo(0, -158);
    g.bezierCurveTo(30, -112, 112, -92, 160, -40);
    g.stroke();
    g.restore();
  });
  for (const side of [-1, 1] as const) {
    around(turn, side * Math.asin((108 * SIZE) / JAR.radius), (x, narrow) => {
      const front = Math.cos(Math.asin((108 * SIZE) / JAR.radius));
      g.save();
      g.translate(x, 0);
      g.scale(Math.min(1.1, narrow / front), 1);
      drawEye(g, side, SIZE, HER, { parts: 3, open: 1, alive: false, ink: 0.82 });
      g.restore();
    });
  }
  g.restore();

  // The drawing, thin enough to see through
  const sheet = puzzle?.sheet ?? { x: 1290, y: 600 };
  const over = Math.min(1, (puzzle?.settled ?? 0) / 2.4);
  g.save();
  g.translate(sheet.x, sheet.y);
  g.fillStyle = mix(wall, paper, 0.9);
  g.globalAlpha = 0.5 - over * 0.28;
  g.fillRect(-230, -108, 460, 216);
  g.globalAlpha = 1;
  drawEyes(g, 0, 0, SIZE, HER, { parts: 3, open: 1, alive: false, ink: 0.8 });
  g.restore();
}

/** Smoke, until only the two pairs of eyes remain. */
export function drawSmoke(g: Ctx, world: World, calm: boolean): void {
  const age = world.viewAge;
  const t = calm ? age * 0.3 : age;
  g.fillStyle = dark;
  g.fillRect(0, 0, SCENE_W, SCENE_H);
  const full = Math.min(1, age / 15);
  const thick = Math.sin(Math.min(1, age / 19) * Math.PI) * 0.75 + 0.12;
  for (let i = 0; i < 26; i++) {
    const rise = (i * 0.137 + t * (0.016 + (i % 5) * 0.004)) % 1;
    const x = 800 + Math.sin(i * 2.4 + t * 0.12) * (170 + rise * 720);
    const y = 980 - rise * 1150;
    g.save();
    g.translate(x, y);
    g.scale(1.5, 0.75);
    glow(g, 0, 0, 170 + rise * 260, i % 3 ? mist : paper, thick * (i % 3 ? 0.42 : 0.12) * Math.sin(rise * Math.PI));
    g.restore();
  }
  fog(g, 0, 100, SCENE_W, 720, t * 2, 0.3 * thick, mist);
  // One pair on the paper, one pair on the jar. They blink together.
  const blink = age % 6.5 > 6.3 ? 0.12 : 1;
  drawEyes(g, 800, 300, 1.15, HER, { parts: 3, open: blink, alive: true, ink: 0.35 + full * 0.65 });
  drawEyes(g, 800, 590, 1.15, HER, { parts: 3, open: blink, alive: true, ink: 0.35 + full * 0.65 });
}
