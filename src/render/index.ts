import { COLORS, MAX_DPR, SCENE_H, SCENE_W, WALL_BASE_Y } from '../config';
import type { World } from '../engine/world';
import { drawCase, drawOpening } from './picture';
import { drawRoom } from './room';
import { faint, makeGrain, makePlaster, type Ctx } from './tools';

export interface Look {
  title: boolean;
  calm: boolean;
  contrast: boolean;
  glows: Map<string, number>;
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
    if (world.view === 'case' && !look.title) drawCase(g, world);
    else if (world.view === 'opening' && !look.title) drawOpening(g, world, look.calm);
    else drawRoom(g, world, this.plaster, look);
    g.fillStyle = this.pattern;
    g.fillRect(0, 0, SCENE_W, SCENE_H);
    const black = look.title ? 0 : world.fade;
    if (black > 0) {
      g.fillStyle = faint(COLORS.dark, black);
      g.fillRect(0, 0, SCENE_W, SCENE_H);
    }
  }
}
