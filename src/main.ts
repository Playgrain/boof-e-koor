import { HINTS, SCENE_H, SCENE_W, TEXT_SIZES } from './config';
import { Sound } from './audio';
import { browserStore, load, save, type Settings } from './engine/save';
import type { SceneId } from './engine/types';
import { World } from './engine/world';
import { Input } from './input';
import { Renderer } from './render';
import { sceneOrder } from './scenes';
import { Ui } from './ui';

const store = browserStore();
const saved = load(store);
const settings: Settings = {
  language: navigator.language.startsWith('fa') ? 'fa' : 'en',
  volume: 0.8,
  captions: false,
  calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
  light: 0,
  lightSet: false,
  size: 0,
  speed: 1,
  contrast: matchMedia('(prefers-contrast: more)').matches,
  reveal: false,
  ...saved.settings,
};
let { scene: reached, furthest, finished } = saved;
const remember = (): void => save(store, { scene: reached, furthest, finished, settings });

const sound = new Sound();
const ui = new Ui(settings, () => {
  applySettings();
  remember();
});
const world = new World((event) => {
  if (event.type === 'sound') {
    sound.play(event.name);
    if (event.caption) ui.caption(event.caption);
  } else if (event.type === 'ambience') {
    sound.ambience(event.name);
    if (event.caption) ui.caption(event.caption);
  } else if (event.type === 'scene') {
    if (!playing) return;
    reached = event.id;
    if (!furthest || sceneOrder.indexOf(event.id) > sceneOrder.indexOf(furthest)) furthest = event.id;
    remember();
  } else {
    // Both endings lead here. There is nothing left to continue, only to begin.
    world.again = finished = true;
    reached = null;
    remember();
    title();
  }
});
const renderer = new Renderer(document.getElementById('scene') as HTMLCanvasElement);
const input = new Input(world, ui, toggleMenu);

/** Stronger contrast opens the middle tones. The figures stay dark. */
const sceneLight = (): number => Math.min(1, settings.light + (settings.contrast && ui.open !== 'light' ? 0.5 : 0));

function applySettings(): void {
  sound.setVolume(settings.volume);
  const root = document.documentElement;
  root.style.setProperty('--night', Renderer.darkness(sceneLight()));
  root.style.setProperty('--text', String(TEXT_SIZES[settings.size]));
  root.classList.toggle('contrast', settings.contrast);
}
applySettings();
world.again = finished;

/** False while the title only borrows a scene as its background. */
let playing = false;
world.load('prologue');

function title(): void {
  playing = false;
  // The wall, the lamp and the owl, wherever the player comes from.
  world.load('prologue');
  sound.ambience(null);
  ui.mark.hidden = true;
  const begin = (id: SceneId): void => {
    sound.start();
    sound.play('phraseC');
    const start = (): void => {
      ui.close();
      ui.mark.hidden = false;
      playing = true;
      world.load(id);
    };
    const note = (): void => ui.showNote(start);
    if (settings.lightSet) note();
    else light(note);
  };
  const last = reached;
  ui.showTitle({
    go: last && last !== 'prologue' ? () => begin(last) : null,
    begin: () => begin('prologue'),
    chapters: furthest && furthest !== 'prologue' ? () => chapters(begin) : null,
    settings: () => menu(title, null),
  });
}

function chapters(begin: (id: SceneId) => void): void {
  // Dawn belongs to the night before it, so it has no name of its own.
  const open = sceneOrder.slice(0, sceneOrder.indexOf(furthest!) + 1).filter((id) => id !== 'dawn');
  ui.showChapters(open.map((id) => ({ key: `card.${id as Exclude<SceneId, 'dawn'>}` as const, go: () => begin(id) })), title);
}

function light(then: () => void): void {
  ui.showLight(() => {
    settings.lightSet = true;
    remember();
    then();
  });
}

function menu(resume: () => void, leave: (() => void) | null): void {
  ui.showMenu({ resume, leave, hint: leave && writtenHint(), light: () => light(() => menu(resume, leave)), credits: leave ? null : () => ui.showCredits(() => menu(resume, leave)) });
}

function toggleMenu(): void {
  if (ui.open !== null && !playing) {
    if (ui.open !== 'title') title();
  } else if (ui.open === 'menu' || ui.open === 'light') {
    ui.close();
    sound.pause(false);
  } else if (ui.open === null) {
    input.release();
    sound.pause(true);
    menu(toggleMenu, () => {
      sound.pause(false);
      title();
    });
  }
}

function writtenHint(): Parameters<Ui['showMenu']>[0]['hint'] {
  if (world.idle < HINTS.writtenAfter) return null;
  if (world.trace) return 'hint.draw';
  if (world.puzzling && world.puzzle) return world.puzzle.hint;
  return world.hint()?.text ?? null;
}

function resize(): void {
  const unit = Math.min(innerWidth / SCENE_W, innerHeight / SCENE_H);
  document.documentElement.style.setProperty('--u', `${unit}px`);
  renderer.resize(unit * SCENE_W);
}
addEventListener('resize', resize);
resize();

/** Automated playthroughs may run faster. Always 1 in the real game. */
const hurry = (): number => (import.meta.env.DEV ? ((window as { koor?: { speed?: number } }).koor?.speed ?? 1) : 1);

let last = performance.now();
let ink = { stroke: -1, progress: 0 };
function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const paused = ui.open !== null;
  input.update(dt);
  // The flame and the fog never stop, not even on the title.
  if (!paused) for (let i = 0; i < hurry(); i++) world.update(dt);
  else if (ui.open === 'title') world.time += dt;
  const trace = world.trace;
  const speed = trace && trace.stroke === ink.stroke && dt > 0 ? Math.max(0, trace.progress - ink.progress) / dt : 0;
  ink = { stroke: trace?.stroke ?? -1, progress: trace?.progress ?? 0 };
  sound.scratch(paused ? 0 : speed);
  sound.match(paused ? 0 : world.closeness);
  ui.showLine(paused ? null : world.line, dt);
  ui.update(dt);
  renderer.draw(world, {
    title: !playing,
    calm: settings.calm,
    contrast: settings.contrast,
    glows: input.glows,
    light: sceneLight(),
    calibrate: ui.open === 'light',
  });
  requestAnimationFrame(frame);
}

document.addEventListener('visibilitychange', () => sound.pause(document.hidden || (playing && ui.open !== null)));

if (import.meta.env.DEV) {
  const enter = (id: SceneId): void => {
    sound.start();
    ui.close();
    ui.mark.hidden = false;
    playing = true;
    world.load(id);
  };
  void import('./dev').then(({ startDev }) => startDev({ world, ui, renderer, sound, enter }));
}

// Both scripts are on the title. Start even if a font cannot be loaded.
const fonts = [document.fonts.load('20px "Boof Latin"', 'B'), document.fonts.load('20px "Boof Persian"', 'ب')];
void Promise.allSettled(fonts).then(() => {
  title();
  requestAnimationFrame(frame);
});
