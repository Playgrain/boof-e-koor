import './style.css';
import { TEXT_SPEED } from '../config';
import { languages, type Language, type TextKey } from '../text';

export interface Settings {
  language: Language;
  volume: number;
  captions: boolean;
  calm: boolean;
}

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
  open: 'title' | 'note' | 'menu' | null = null;
  private rebuild: (() => void) | null = null;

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
    const count = this.complete ? text.length : Math.floor(this.age * TEXT_SPEED);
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

  private get complete(): boolean {
    return !!this.shown && this.age * TEXT_SPEED >= this.text(this.shown).length;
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
    b.onclick = act;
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
    this.open = kind;
    this.rebuild = draw;
    draw();
  }

  close(): void {
    this.open = null;
    this.rebuild = null;
    this.screen.hidden = true;
    this.screen.replaceChildren();
  }

  showTitle(begin: () => void): void {
    this.show('title', () => {
      const low = this.element('div', 'low', '');
      low.append(this.button('title.begin', begin), this.button('title.language', () => this.switchLanguage(), this.otherLanguage));
      return [this.element('h1', '', this.text('title.main')), this.element('p', 'other', this.text('title.other')), low];
    }, 'title.begin');
  }

  showNote(go: () => void): void {
    this.show('note', () => [
      this.element('p', '', this.text('note.body')),
      this.element('p', 'quiet', this.text('note.how')),
      this.element('p', 'quiet', this.text('credits.based')),
      this.button('note.continue', go),
    ], 'note.continue');
  }

  showMenu(options: { resume: () => void; leave: () => void; hint: TextKey | null }): void {
    let hintShown = false;
    this.show('menu', () => {
      const { settings } = this;
      const toggle = (key: 'menu.captions' | 'menu.motion', name: 'captions' | 'calm'): HTMLElement => {
        const b = this.button(key, () => {
          settings[name] = !settings[name];
          this.changed();
          this.rebuild?.();
        });
        b.setAttribute('aria-pressed', String(settings[name]));
        b.textContent += ` · ${this.text(settings[name] ? 'menu.on' : 'menu.off')}`;
        return b;
      };
      const volume = document.createElement('input');
      volume.type = 'range';
      volume.min = '0';
      volume.max = '1';
      volume.step = '0.05';
      volume.value = String(settings.volume);
      volume.dataset.key = 'menu.volume';
      volume.oninput = () => {
        settings.volume = Number(volume.value);
        this.changed();
      };
      const label = document.createElement('label');
      label.append(this.text('menu.volume'), volume);
      const hint = !options.hint ? null : hintShown
        ? this.element('p', 'hint', this.text(options.hint))
        : this.button('menu.hint', () => {
            hintShown = true;
            this.rebuild?.();
          });
      return [
        this.button('menu.resume', options.resume),
        hint,
        label,
        toggle('menu.captions', 'captions'),
        toggle('menu.motion', 'calm'),
        this.button('menu.language', () => this.switchLanguage(), this.otherLanguage),
        this.button('menu.title', options.leave),
      ];
    }, 'menu.resume');
  }

  private get otherLanguage(): Language {
    return this.settings.language === 'en' ? 'fa' : 'en';
  }
}
