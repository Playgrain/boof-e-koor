import './style.css';
import { TEXT_SPEEDS } from '../config';
import type { Settings } from '../engine/save';
import { languages, type Language, type TextKey } from '../text';

const find = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

/** Everything that is text: lines, captions, the title, the content note and the menu. */
export class Ui {
  readonly stage = find('stage');
  readonly mark = find<HTMLButtonElement>('mark');
  readonly screen = find('screen');
  private readonly words = find('words');
  private readonly lineBox = find('line');
  private readonly captionBox = find('caption');
  private readonly speech = find('speech');
  private shown: TextKey | null = null;
  private age = 0;
  private captionLeft = 0;
  /** Which full screen is open, if any. */
  open: 'title' | 'note' | 'menu' | 'light' | 'chapters' | 'credits' | null = null;
  private rebuild: (() => void) | null = null;
  private openedAt = -999;
  private played = false;

  constructor(readonly settings: Settings, private readonly changed: () => void) {
    this.applyLanguage();
  }

  text(key: TextKey): string {
    return languages[this.settings.language].text[key];
  }

  private applyLanguage(): void {
    document.documentElement.lang = this.settings.language;
    document.documentElement.dir = languages[this.settings.language].dir;
    this.mark.setAttribute('aria-label', this.text('menu.open'));
    find('rotate').textContent = this.text('rotate');
    this.shown = null;
  }

  private switchLanguage(): void {
    this.settings.language = this.settings.language === 'en' ? 'fa' : 'en';
    this.applyLanguage();
    this.changed();
    this.rebuild?.();
  }

  // Lines

  showLine(line: { key: TextKey; card: boolean } | null, dt: number): void {
    if (!line) {
      this.words.hidden = true;
      this.shown = null;
      return;
    }
    if (this.shown !== line.key) {
      this.shown = line.key;
      this.age = 0;
      this.words.hidden = false;
      this.words.className = line.card ? 'card' : '';
      this.speech.textContent = this.text(line.key);
    }
    this.age += dt;
    const text = this.text(line.key);
    const count = this.complete ? text.length : Math.floor(this.age * this.speed);
    if (line.card) {
      this.lineBox.textContent = text;
      this.lineBox.style.opacity = String(Math.min(1, this.age / 1.2));
    } else {
      // Whole words only. Persian letters change shape when a word is cut.
      const end = count >= text.length ? text.length : text.lastIndexOf(' ', count) + 1;
      this.lineBox.style.opacity = '1';
      const rest = document.createElement('i');
      rest.textContent = text.slice(end);
      this.lineBox.replaceChildren(text.slice(0, end), rest);
    }
    this.words.classList.toggle('ready', this.complete);
  }

  private get speed(): number {
    return TEXT_SPEEDS[this.settings.speed];
  }

  private get complete(): boolean {
    return !!this.shown && this.age * this.speed >= this.text(this.shown).length;
  }

  /** True when the line was already fully visible, so the story may go on. */
  continueLine(): boolean {
    if (this.complete) {
      // The same sentence may follow itself. It must then appear again.
      this.shown = null;
      return true;
    }
    this.age = 999;
    return false;
  }

  caption(key: TextKey): void {
    if (!this.settings.captions) return;
    this.captionBox.textContent = this.text(key);
    this.captionBox.classList.add('on');
    this.captionLeft = 4;
  }

  update(dt: number): void {
    if (this.captionLeft > 0 && (this.captionLeft -= dt) <= 0) this.captionBox.classList.remove('on');
  }

  // Full screens

  private button(key: TextKey, act: () => void, lang?: string): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = this.text(key);
    b.dataset.key = key;
    if (lang) b.lang = lang;
    // A press that was meant for the last line must not choose something here.
    b.onclick = () => {
      if (performance.now() - this.openedAt > 450) act();
    };
    return b;
  }

  private element(tag: string, className: string, text: string): HTMLElement {
    const e = document.createElement(tag);
    e.className = className;
    e.textContent = text;
    return e;
  }

  private show(kind: NonNullable<Ui['open']>, build: () => (HTMLElement | null)[], focus: TextKey): void {
    const draw = (): void => {
      // Redrawing keeps the focus where it was. A new screen starts at its first choice.
      const active = this.screen.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.key : focus;
      const chosen = (key?: string): HTMLElement | null => this.screen.querySelector<HTMLElement>(`[data-key="${key}"]`);
      this.screen.className = kind;
      this.screen.hidden = false;
      this.screen.replaceChildren(...build().filter((e) => e !== null));
      (chosen(active) ?? chosen(focus))?.focus({ preventScroll: true });
    };
    if (this.open === null && this.played) this.openedAt = performance.now();
    this.open = kind;
    this.rebuild = draw;
    draw();
  }

  close(): void {
    this.played = true;
    this.open = null;
    this.rebuild = null;
    this.screen.hidden = true;
    this.screen.replaceChildren();
  }

  showTitle(act: { go: (() => void) | null; begin: () => void; chapters: (() => void) | null; settings: () => void }): void {
    this.show('title', () => {
      const low = this.element('div', 'low', '');
      if (act.go) low.append(this.button('title.continue', act.go));
      low.append(
        this.button('title.begin', act.begin),
        ...(act.chapters ? [this.button('title.chapters', act.chapters)] : []),
        this.button('menu.settings', act.settings),
        this.button('title.language', () => this.switchLanguage(), this.otherLanguage),
      );
      const maker = this.element('p', 'maker', 'Playgrain');
      const icon = document.createElement('img');
      icon.src = `${import.meta.env.BASE_URL}icon.svg`;
      icon.alt = '';
      maker.prepend(icon);
      maker.dir = 'ltr';
      // The Playgrain homepage is one folder up.
      const home = this.button('title.home', () => location.assign('../'));
      home.classList.add('home');
      return [maker, this.element('h1', '', this.text('title.main')), this.element('p', 'other', this.text('title.other')), low, home];
    }, act.go ? 'title.continue' : 'title.begin');
  }

  showNote(go: () => void): void {
    this.show('note', () => [
      this.element('p', '', this.text('note.body')),
      this.element('p', 'quiet', this.text('note.how')),
      this.element('p', 'quiet', this.text('credits.based')),
      this.button('note.continue', go),
    ], 'note.continue');
  }

  showChapters(list: { key: TextKey; go: () => void }[], back: () => void): void {
    this.show('chapters', () => {
      const box = this.element('div', 'list', '');
      box.append(...list.map((c) => this.button(c.key, c.go)));
      return [box, this.button('menu.back', back)];
    }, list[list.length - 1].key);
  }

  /** The bright colors of the icon appear only here; the title screen shows it in grayscale. */
  showCredits(back: () => void): void {
    this.show('credits', () => {
      const icon = document.createElement('img');
      icon.src = `${import.meta.env.BASE_URL}icon.svg`;
      icon.alt = '';
      return [
        this.element('p', '', this.text('credits.based')),
        this.element('p', 'quiet', this.text('credits.fonts')),
        icon,
        this.element('p', '', this.text('credits.studio')),
        this.button('menu.back', back),
      ];
    }, 'menu.back');
  }

  private slider(key: TextKey, name: 'volume' | 'light', min: number): HTMLElement {
    const input = document.createElement('input');
    input.type = 'range';
    input.min = String(min);
    input.max = '1';
    input.step = '0.05';
    input.value = String(this.settings[name]);
    input.dataset.key = key;
    input.oninput = () => {
      this.settings[name] = Number(input.value);
      this.changed();
    };
    const label = document.createElement('label');
    label.append(this.text(key), input);
    return label;
  }

  /** The player fits the darkness to their own screen and room. */
  showLight(done: () => void): void {
    this.show('light', () => [
      this.element('p', '', this.text('light.body')),
      this.slider('light.slider', 'light', -1),
      this.button('light.done', done),
    ], 'light.slider');
  }

  showMenu(options: { resume: () => void; leave: (() => void) | null; hint: TextKey | null; light: () => void; credits: (() => void) | null }): void {
    let hintShown = false;
    this.show('menu', () => {
      const { settings } = this;
      const change = (act: () => void) => (): void => {
        act();
        this.changed();
        this.rebuild?.();
      };
      const toggle = (key: TextKey, name: 'captions' | 'calm' | 'contrast' | 'reveal'): HTMLElement => {
        const b = this.button(key, change(() => (settings[name] = !settings[name])));
        b.setAttribute('aria-pressed', String(settings[name]));
        b.textContent += ` · ${this.text(settings[name] ? 'menu.on' : 'menu.off')}`;
        return b;
      };
      const steps = (key: TextKey, name: 'size' | 'speed', names: TextKey[]): HTMLElement => {
        const b = this.button(key, change(() => (settings[name] = (settings[name] + 1) % names.length)));
        b.textContent += ` · ${this.text(names[settings[name]])}`;
        return b;
      };
      const hint = !options.hint ? null : hintShown
        ? this.element('p', 'hint', this.text(options.hint))
        : this.button('menu.hint', () => {
            hintShown = true;
            this.rebuild?.();
          });
      const box = this.element('div', 'list', '');
      box.append(
        this.slider('menu.volume', 'volume', 0),
        this.button('menu.light', options.light),
        steps('menu.size', 'size', ['menu.size0', 'menu.size1', 'menu.size2']),
        steps('menu.speed', 'speed', ['menu.speed0', 'menu.speed1', 'menu.speed2']),
        toggle('menu.contrast', 'contrast'),
        toggle('menu.motion', 'calm'),
        toggle('menu.reveal', 'reveal'),
        toggle('menu.captions', 'captions'),
        this.button('menu.language', () => this.switchLanguage(), this.otherLanguage),
        ...(options.credits ? [this.button('title.credits', options.credits)] : []),
      );
      return [
        this.button(options.leave ? 'menu.resume' : 'menu.back', options.resume),
        hint,
        box,
        options.leave && this.button('menu.title', options.leave),
      ];
    }, options.leave ? 'menu.resume' : 'menu.back');
  }

  private get otherLanguage(): Language {
    return this.settings.language === 'en' ? 'fa' : 'en';
  }
}
