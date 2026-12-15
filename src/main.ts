import { HINTS, SCENE_H, SCENE_W } from './config';
import { Sound } from './audio';
import { World } from './engine/world';
import { Input } from './input';
import { Renderer } from './render';
import { Ui, type Settings } from './ui';

const settings: Settings = {
  language: navigator.language.startsWith('fa') ? 'fa' : 'en',
  volume: 0.8,
  captions: false,
  calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
};

const sound = new Sound();
const ui = new Ui(settings, () => sound.setVolume(settings.volume));
const world = new World((event) => {
  if (event.type === 'sound') {
    sound.play(event.name);
    if (event.caption) ui.caption(event.caption);
  } else if (event.type === 'ambience') {
    sound.ambience(event.name);
    if (event.caption) ui.caption(event.caption);
  } else if (event.type === 'title') title();
});
const renderer = new Renderer(document.getElementById('scene') as HTMLCanvasElement);
const input = new Input(world, ui, toggleMenu);

// The world always holds a scene. The title borrows its room and leaves the people out.
world.load('prologue');

function title(): void {
  sound.ambience(null);
  ui.mark.hidden = true;
  ui.showTitle(() => {
    sound.start();
    sound.play('phraseC');
    ui.showNote(() => {
      ui.close();
      ui.mark.hidden = false;
      world.load('prologue');
    });
  });
}

function toggleMenu(): void {
  if (ui.open === 'menu') {
    ui.close();
    sound.pause(false);
  } else if (ui.open === null) {
    input.release();
    sound.pause(true);
    ui.showMenu({
      resume: toggleMenu,
      leave: () => {
        sound.pause(false);
        title();
      },
      hint: writtenHint(),
    });
  }
}

function writtenHint(): Parameters<Ui['showMenu']>[0]['hint'] {
  if (world.idle < HINTS.writtenAfter) return null;
  return world.trace ? 'hint.draw' : (world.hint()?.text ?? null);
}

function resize(): void {
  const unit = Math.min(innerWidth / SCENE_W, innerHeight / SCENE_H);
  document.documentElement.style.setProperty('--u', `${unit}px`);
  renderer.resize(unit * SCENE_W);
}
addEventListener('resize', resize);
resize();

let last = performance.now();
let ink = { stroke: -1, progress: 0 };
function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const paused = ui.open !== null;
  input.update(dt);
  if (paused) {
    // The flame and the fog never stop.
    if (ui.open === 'title') world.time += dt;
  } else {
    world.update(dt);
  }
  const trace = world.trace;
  const speed = trace && trace.stroke === ink.stroke && dt > 0 ? Math.max(0, trace.progress - ink.progress) / dt : 0;
  ink = { stroke: trace?.stroke ?? -1, progress: trace?.progress ?? 0 };
  sound.scratch(paused ? 0 : speed);
  sound.match(paused ? 0 : world.stains.steps.closeness);
  ui.showLine(paused ? null : world.line, dt);
  ui.update(dt);
  renderer.draw(world, { title: ui.open === 'title', calm: settings.calm, contrast: false, glows: input.glows });
  requestAnimationFrame(frame);
}

document.addEventListener('visibilitychange', () => sound.pause(document.hidden || ui.open === 'menu'));

if (import.meta.env.DEV) {
  void import('./dev').then(({ startDev }) => startDev({ world, ui, renderer, sound }));
}

// Both scripts are on the title. Start even if a font cannot be loaded.
const fonts = [document.fonts.load('20px "Boof Latin"', 'B'), document.fonts.load('20px "Boof Persian"', 'ب')];
void Promise.allSettled(fonts).then(() => {
  title();
  requestAnimationFrame(frame);
});
