import { COLORS, SCENE_H, SCENE_W } from '../config';
import type { World } from '../engine/world';
import { ANSWERS, CARDS, EyesPuzzle, LAMP_AT, ROUNDS, mayDraw, openness } from '../puzzles/eyes';
import { faint, glow, mix, waver, type Ctx } from './tools';
import { pathOf } from './tools';
import { things } from '../shapes/figures';

const { dark, wall, fog: mist, paper, flower } = COLORS;

/** Three parts make her eyes: the outline, the line above it, and where they look. */
export interface EyeLook {
  shape: number;
  brow: number;
  gaze: number;
}
export const HER: EyeLook = { shape: ANSWERS[0], brow: ANSWERS[1], gaze: ANSWERS[2] };


interface EyeStyle {
  /** How many of the three parts are drawn. */
  parts: number;
  /** Draw this part alone (0 to 2). */
  only?: number;
  open: number;
  /** Ink on paper, or looking out of the dark. */
  alive: boolean;
  ink: number;
}

/** Both eyes around a middle point. `s` is the scale. */
export function drawEyes(g: Ctx, cx: number, cy: number, s: number, look: EyeLook, style: EyeStyle): void {
  for (const side of [-1, 1] as const) {
    g.save();
    g.translate(cx + side * 108 * s, cy);
    drawEye(g, side, s, look, style);
    g.restore();
  }
}

/** One eye around its own middle. The left one (-1) is the mirror of the right. */
export function drawEye(g: Ctx, side: -1 | 1, s: number, look: EyeLook, style: EyeStyle): void {
  g.save();
  g.scale(side * s, s);
  const outer = [17, -20, 0][look.shape];
  const arch = [40, 38, 58][look.shape];
  const up = arch * style.open;
  const path = new Path2D();
  path.moveTo(-70, 8);
  path.bezierCurveTo(-38, -up, 24, -up * 1.1 + outer * 0.5, 74, outer);
  path.bezierCurveTo(36, 30 * (0.4 + style.open * 0.6) + outer * 0.4, -30, 30 * (0.4 + style.open * 0.6), -70, 8);
  const gazeX = [0, -30, 30][look.gaze] * side;
  if (style.alive) {
    const white = g.createRadialGradient(0, 14, 4, 0, 4, 84);
    white.addColorStop(0, mix(dark, paper, 0.62));
    white.addColorStop(1, mix(dark, paper, 0.2));
    g.fillStyle = white;
    g.fill(path);
  }
  const has = (part: number): boolean => (style.only === undefined ? style.parts > part : style.only === part);
  if (has(2)) {
    g.save();
    g.clip(path);
    g.fillStyle = faint(flower, style.ink);
    g.beginPath();
    g.arc(gazeX + 2, -8 + outer * 0.15, 29, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = faint(dark, style.ink);
    g.beginPath();
    g.arc(gazeX + 2, -8 + outer * 0.15, style.alive ? 18 : 14, 0, Math.PI * 2);
    g.fill();
    // The lid lies over the upper part, in both the dark and the drawing.
    const lid = g.createLinearGradient(0, -up * 0.8, 0, 4);
    lid.addColorStop(0, faint(dark, style.alive ? 0.85 : 0.5 * style.ink));
    lid.addColorStop(1, faint(dark, 0));
    g.fillStyle = lid;
    g.fill(path);
    g.restore();
  }
  g.lineCap = 'round';
  g.strokeStyle = style.alive ? mix(dark, wall, 0.6) : faint(dark, style.ink);
  g.lineWidth = style.alive ? 5 : 4.6;
  if (has(0)) {
    g.stroke(path);
    // A heavier line above, where the lashes are.
    g.lineWidth *= 1.9;
    g.beginPath();
    g.moveTo(-62, 1);
    g.bezierCurveTo(-36, -up, 24, -up * 1.1 + outer * 0.5, 82, outer - 3);
    g.stroke();
  }
  if (has(1)) {
    // The brow: flat, drawn together, or raised.
    g.strokeStyle = style.alive ? mix(dark, paper, 0.36 * style.open) : faint(dark, style.ink);
    g.lineWidth = 5;
    g.beginPath();
    const [a, b, c] = [[-58, -56, -54], [-30, -60, -78], [-62, -104, -50]][look.brow];
    g.moveTo(-62, a);
    g.quadraticCurveTo(6, b, 82, c);
    g.stroke();
  }
  g.restore();
}

/** The sheet on his knees, or the dark with her in it. */
export function drawEyesView(g: Ctx, world: World, calm: boolean): void {
  const eyes = world.puzzle instanceof EyesPuzzle ? world.puzzle.state : null;
  const t = calm ? 0 : world.time;
  g.fillStyle = dark;
  g.fillRect(0, 0, SCENE_W, SCENE_H);
  const round = eyes?.round ?? (world.story.flags.cold ? lastRound : 0);
  lastRound = round;
  if (eyes && !eyes.lit) {
    const open = openness(eyes);
    if (open > 0) {
      // In the last round they have found him.
      const gaze = round < 2 ? 1 : HER.gaze;
      glow(g, 800, 390, 520, wall, 0.5 * open);
      drawEyes(g, 800, 390, 2.1, { ...HER, gaze }, { parts: 3, open, alive: true, ink: 1 });
    }
    g.save();
    g.translate(LAMP_AT.x, LAMP_AT.y + 20);
    g.scale(1.7, 1.7);
    g.fillStyle = mix(dark, wall, 0.75);
    g.fill(pathOf(things.lampBody));
    g.restore();
    return;
  }
  const light = (eyes ? Math.min(1, eyes.since * 2.4) : 1) * (1 + waver(t) * 0.035);
  glow(g, 1150, 620, 1150, mist, 0.75 * light);

  g.save();
  g.translate(790, 330);
  g.rotate(-0.012);
  g.fillStyle = faint(dark, 0.6);
  g.fillRect(-372, -212, 760, 440);
  const sheet = g.createRadialGradient(330, 220, 40, 120, 60, 820);
  sheet.addColorStop(0, mix(wall, paper, 0.97 * light));
  sheet.addColorStop(1, mix(wall, paper, 0.42 * light));
  g.fillStyle = sheet;
  g.fillRect(-380, -222, 760, 440);
  drawEyes(g, 0, 20, 1.65, HER, { parts: round, open: 1, alive: false, ink: 0.95 });
  if (eyes?.wrong) {
    g.save();
    drawOnly(g, 0, 20, 1.65, round, eyes.wrong.choice, eyes.wrong.left);
    g.restore();
  }
  g.restore();

  if (eyes && (mayDraw(eyes) || eyes.wrong) && round < ROUNDS) {
    CARDS.forEach((card, i) => {
      g.fillStyle = mix(wall, paper, (eyes.wrong ? 0.35 : 0.72) * light);
      g.fillRect(card.x - card.w / 2, card.y - card.h / 2, card.w, card.h);
      // What is already drawn stays faint, so each card shows a whole face of lines.
      if (round > 0) drawEyes(g, card.x, card.y + 14, 0.54, HER, { parts: round, open: 1, alive: false, ink: 0.25 });
      drawOnly(g, card.x, card.y + 14, 0.54, round, i, 0.95);
    });
  }
  glow(g, LAMP_AT.x, LAMP_AT.y - 60, 300, paper, 0.5 * light);
  g.save();
  g.translate(LAMP_AT.x, LAMP_AT.y + 20);
  g.scale(1.7, 1.7);
  g.fillStyle = dark;
  g.fill(pathOf(things.lampBody));
  g.fillStyle = paper;
  const sway = waver(t * 1.6, 2) * 2.2;
  g.beginPath();
  g.moveTo(0, -34);
  g.bezierCurveTo(-8, -40, -5, -48, sway, -60 * Math.min(1, 0.6 + light * 0.4));
  g.bezierCurveTo(5, -48, 8, -40, 0, -34);
  g.fill();
  g.restore();
}
let lastRound = 0;

/** One candidate stroke, without the others. */
function drawOnly(g: Ctx, x: number, y: number, s: number, round: number, choice: number, ink: number): void {
  const look: EyeLook = { ...HER, [(['shape', 'brow', 'gaze'] as const)[round]]: choice };
  drawEyes(g, x, y, s, look, { parts: 0, only: round, open: 1, alive: false, ink });
}
