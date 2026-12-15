import { COLORS } from '../config';
import { random, type Shape } from '../shapes/geometry';

export type Ctx = CanvasRenderingContext2D;

const rgb = (hex: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];

/** The color between two others, as hex, so mixes can be mixed again. */
export function mix(a: string, b: string, t: number): string {
  const [x, y] = [rgb(a), rgb(b)];
  const k = Math.min(1, Math.max(0, t));
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('')}`;
}
export const faint = (color: string, alpha: number): string => `rgba(${rgb(color).join(',')},${alpha})`;

const paths = new WeakMap<Shape, Path2D>();
export function pathOf(shape: Shape): Path2D {
  let path = paths.get(shape);
  if (!path) {
    path = new Path2D();
    for (const points of shape) {
      points.forEach(([x, y], i) => (i ? path!.lineTo(x, y) : path!.moveTo(x, y)));
      path.closePath();
    }
    paths.set(shape, path);
  }
  return path;
}

function sheet(w: number, h: number, paint: (g: Ctx) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext('2d')!);
  return canvas;
}

/** Fine paper grain: dark and light specks on nothing. */
export function makeGrain(size = 512): HTMLCanvasElement {
  return sheet(size, size, (g) => {
    const image = g.createImageData(size, size);
    const next = random(11);
    for (let i = 0; i < image.data.length; i += 4) {
      const v = next();
      const [r, gr, b] = rgb(v > 0.5 ? COLORS.paper : COLORS.dark);
      image.data.set([r, gr, b, Math.abs(v - 0.5) ** 2 * 120], i);
    }
    g.putImageData(image, 0, 0);
  });
}

/** Old plaster: large soft patches, scratches and two long cracks. */
export function makePlaster(w: number, h: number): HTMLCanvasElement {
  return sheet(w, h, (g) => {
    const next = random(23);
    for (let i = 0; i < 260; i++) {
      const [x, y, r] = [next() * w, next() * h, 30 + next() * 150];
      const color = next() > 0.45 ? COLORS.dark : COLORS.fog;
      const light = g.createRadialGradient(x, y, 0, x, y, r);
      light.addColorStop(0, faint(color, 0.05 + next() * 0.06));
      light.addColorStop(1, faint(color, 0));
      g.fillStyle = light;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    g.lineCap = 'round';
    for (let i = 0; i < 130; i++) {
      const [x, y, a] = [next() * w, next() * h, next() * Math.PI];
      const length = 4 + next() * 26;
      g.strokeStyle = faint(next() > 0.5 ? COLORS.dark : COLORS.paper, 0.03 + next() * 0.06);
      g.lineWidth = 0.5 + next();
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * length, y + Math.sin(a) * length);
      g.stroke();
    }
    for (const [startX, lean] of [[0.36, 0.5], [0.93, -0.7]]) {
      let [x, y] = [startX * w, 0];
      g.strokeStyle = faint(COLORS.dark, 0.5);
      while (y < h * 0.5) {
        g.lineWidth = 0.6 + next() * 1.2;
        g.beginPath();
        g.moveTo(x, y);
        x += (next() - 0.5) * 26 + lean * 6;
        y += 6 + next() * 20;
        g.lineTo(x, y);
        g.stroke();
      }
    }
  });
}

/** Slow uneven movement between -1 and 1. */
export const waver = (t: number, seed = 0): number =>
  (Math.sin(t * 1.7 + seed) + Math.sin(t * 2.9 + seed * 2.3) + Math.sin(t * 7.3 + seed * 5.1) * 0.5) / 2.5;

export function glow(g: Ctx, x: number, y: number, r: number, color: string, alpha: number): void {
  const light = g.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, faint(color, alpha));
  light.addColorStop(0.4, faint(color, alpha * 0.35));
  light.addColorStop(1, faint(color, 0));
  g.fillStyle = light;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Long flat bands that drift sideways. */
export function fog(g: Ctx, x: number, y: number, w: number, h: number, t: number, alpha: number, color: string = COLORS.fog): void {
  for (let i = 0; i < 7; i++) {
    const width = w * (0.5 + (i % 3) * 0.2);
    const travel = w + width;
    const cx = x - width / 2 + ((((i * 0.37 * travel + t * (7 + i * 2.5)) % travel) + travel) % travel);
    const cy = y + h * ((i * 0.618) % 1);
    g.save();
    g.translate(cx, cy);
    g.scale(width / 2, h * 0.28);
    glow(g, 0, 0, 1, color, alpha);
    g.restore();
  }
}
