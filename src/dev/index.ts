import { SCENE_H, SCENE_W, WALL_BASE_Y } from '../config';
import { THROATS, type ThroatName } from '../audio/laugh';
import type { SceneId } from '../engine/types';
import type { World } from '../engine/world';
import { project, solveLamp } from '../light/projection';
import type { Renderer } from '../render';
import { sceneOrder } from '../scenes';
import { bounds } from '../shapes/geometry';
import { things } from '../shapes/figures';
import type { Sound } from '../audio';
import type { Ui } from '../ui';

/** Development panel (backquote or F2). This file is not part of the production build. */
export function startDev(game: { world: World; ui: Ui; renderer: Renderer; sound: Sound; enter: (id: SceneId) => void }): void {
  const { world, ui } = game;
  Object.assign(window, { koor: game });
  let outlines = false;

  const panel = document.createElement('div');
  panel.style.cssText =
    'position:fixed;left:8px;top:8px;z-index:9;padding:8px;font:12px/1.6 ui-monospace,monospace;background:#0b0a10e6;border:1px solid #55525c;display:none;direction:ltr;text-align:left';
  const info = document.createElement('pre');
  const button = (label: string, act: () => void): void => {
    const b = document.createElement('button');
    b.textContent = `[${label}] `;
    b.onclick = () => {
      act();
      b.blur();
    };
    panel.append(b);
  };
  for (const id of sceneOrder) {
    button(id, () => game.enter(id));
  }
  for (const name of Object.keys(THROATS) as ThroatName[]) {
    button(`laugh: ${name}`, () => {
      game.sound.start();
      game.sound.throat = name;
      game.sound.play('laugh');
    });
  }
  button('outlines', () => (outlines = !outlines));
  button('solve', () => world.solve());
  button('idle +60s', () => (world.idle += 60));
  panel.append(info);
  document.body.append(panel);

  addEventListener('keydown', (e) => {
    if (e.code !== 'Backquote' && e.code !== 'F2') return;
    e.preventDefault();
    panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
  });

  const overlay = document.createElement('canvas');
  overlay.width = SCENE_W;
  overlay.height = SCENE_H;
  overlay.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  ui.stage.append(overlay);
  const g = overlay.getContext('2d')!;

  const tick = (): void => {
    requestAnimationFrame(tick);
    g.clearRect(0, 0, SCENE_W, SCENE_H);
    if (panel.style.display === 'none') return;
    const stain = world.scene.stains[0];
    const lines = [
      `scene ${world.scene.id}  view ${world.view}  idle ${world.idle.toFixed(0)}`,
      `lamp x ${world.lamp.x.toFixed(0)}  depth ${world.lamp.depth.toFixed(2)}`,
      `flags ${Object.keys(world.story.flags).filter((f) => world.story.flags[f as never]).join(' ')}`,
    ];
    if (stain) {
      const object = world.props[stain.prop];
      const now = project(world.lamp, object);
      const goal = solveLamp(object, stain);
      lines.push(
        `shadow x ${now.x.toFixed(0)} size ${now.scale.toFixed(2)}  stain x ${stain.x} size ${stain.scale}`,
        `solved at x ${goal.x.toFixed(0)} depth ${goal.depth.toFixed(2)}  closeness ${world.stains[stain.id].closeness.toFixed(2)}`,
      );
    }
    info.textContent = lines.join('\n');
    if (!outlines) return;
    g.font = '16px monospace';
    g.strokeStyle = g.fillStyle = '#E9E2D0';
    for (const h of world.hotspots()) {
      g.strokeRect(h.x - h.w / 2, h.y - h.h / 2, h.w, h.h);
      g.fillText(h.id, h.x - h.w / 2 + 4, h.y - h.h / 2 + 16);
    }
    if (stain) {
      const b = bounds(things.stool);
      g.setLineDash([6, 6]);
      g.strokeRect(stain.x + b.left * stain.scale, WALL_BASE_Y + b.top * stain.scale, (b.right - b.left) * stain.scale, -b.top * stain.scale);
      g.setLineDash([]);
    }
  };
  tick();
}
