import { COLORS, MAX_DPR, SCENE_H, SCENE_W, WALL_BASE_Y } from '../config';
import type { World } from '../engine/world';
import { drawBurial, drawRide, drawWash } from './burial';
import { drawCorridor, drawGap } from './corridor';
import { drawEyesView } from './eyes';
import { drawJar, drawSmoke } from './jar';
import { drawLeaving, drawMirror } from './mirror';
import { drawCase, drawOpening } from './picture';
import { drawPlay } from './play';
import { drawRiver } from './river';
import { drawRoad } from './road';
import { drawGlows, drawRoom } from './room';
import { drawWindow } from './window';
import { owl } from '../shapes/figures';
import { faint, makeGrain, mix, pathOf, makePlaster, type Ctx } from './tools';

export interface Look {
  title: boolean;
  calm: boolean;
  contrast: boolean;
  glows: Map<string, number>;
  /** -1 to 1, from the settings. */
  light: number;
  /** Only the owl, at the edge of what can be seen. */
  calibrate: boolean;
}

export class Renderer {
  readonly g: Ctx;
  private readonly grain = makeGrain();
  private readonly plaster = makePlaster(SCENE_W, WALL_BASE_Y);
  private pattern: CanvasPattern;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.g = canvas.getContext('2d', { alpha: false })!;
    this.pattern = this.g.createPattern(this.grain, 'repeat')!;
  }

  resize(cssWidth: number): void {
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    this.canvas.width = Math.round(cssWidth * dpr);
    this.canvas.height = Math.round((cssWidth * dpr * SCENE_H) / SCENE_W);
  }

  draw(world: World, look: Look): void {
    const g = this.g;
    const k = this.canvas.width / SCENE_W;
    g.setTransform(k, 0, 0, k, 0, 0);
    if (look.calibrate) this.drawCalibration();
    else if (world.view === 'case' && !look.title) drawCase(g, world);
    else if (world.view === 'opening' && !look.title) drawOpening(g, world, look.calm);
    else if (world.view === 'eyes' && !look.title) drawEyesView(g, world, look.calm);
    else if (world.view === 'ride' && !look.title) drawRide(g, world, look.calm);
    else if (world.view === 'wash' && !look.title) drawWash(g, world, look.calm);
    else if (world.view === 'jar' && !look.title) drawJar(g, world, look.calm);
    else if (world.view === 'smoke' && !look.title) drawSmoke(g, world, look.calm);
    else if (world.view === 'window' && !look.title) drawWindow(g, world, look.calm);
    else if (world.view === 'play' && !look.title) drawPlay(g, world, look.calm);
    else if (world.view === 'river' && !look.title) drawRiver(g, world, look.calm);
    else if (world.view === 'gap' && !look.title) drawGap(g, world, look.calm);
    else if (world.view === 'mirror' && !look.title) drawMirror(g, world, look.calm);
    else if (world.view === 'leaving' && !look.title) drawLeaving(g, world, look.calm);
    else if (world.view === 'empty' && !look.title) drawCase(g, world, true);
    else if (world.scene.place === 'corridor' && !look.title) {
      drawCorridor(g, world, this.plaster, look.calm);
      drawGlows(g, world, look.glows);
    } else if (world.scene.place === 'burial' && !look.title) {
      drawBurial(g, world, look.calm);
      drawGlows(g, world, look.glows);
    } else if (world.scene.place === 'road' && !look.title) {
      drawRoad(g, world, look.calm);
      drawGlows(g, world, look.glows);
    } else drawRoom(g, world, this.plaster, look);
    g.fillStyle = this.pattern;
    g.fillRect(0, 0, SCENE_W, SCENE_H);
    const black = look.title || look.calibrate ? 0 : world.fade;
    if (black > 0) {
      g.fillStyle = faint(COLORS.dark, black);
      g.fillRect(0, 0, SCENE_W, SCENE_H);
    }
    this.lift(look.light);
  }

  /** Lays the picture over itself. This opens the dark tones and leaves the bright ones alone, or the reverse. */
  private lift(light: number): void {
    if (Math.abs(light) < 0.02) return;
    const g = this.g;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = light > 0 ? 'screen' : 'multiply';
    g.globalAlpha = light > 0 ? light : -light * 0.6;
    g.drawImage(this.canvas, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }

  /** The color of plain darkness after lift(), for the bars beside the scene. */
  static darkness(light: number): string {
    const dark = [1, 3, 5].map((i) => parseInt(COLORS.dark.slice(i, i + 2), 16) / 255);
    const a = light > 0 ? light : -light * 0.6;
    const lifted = dark.map((v) => v + ((light > 0 ? 1 - (1 - v) ** 2 : v * v) - v) * a);
    return `rgb(${lifted.map((v) => Math.round(v * 255)).join(' ')})`;
  }

  private drawCalibration(): void {
    const g = this.g;
    g.fillStyle = COLORS.dark;
    g.fillRect(0, 0, SCENE_W, SCENE_H);
    g.save();
    g.translate(800, 600);
    g.scale(2, 2);
    g.fillStyle = mix(COLORS.dark, COLORS.wall, 0.34);
    g.fill(pathOf(owl(200)));
    g.restore();
  }
}
