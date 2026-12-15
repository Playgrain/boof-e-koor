export type Pt = [number, number];
/** A third value of 1 marks a sharp corner. Other points are rounded. */
export type Knot = [number, number, 1?];
/** One or more closed outlines. The origin is the middle of the base and y grows downward. */
export type Shape = Pt[][];

/** Small repeatable random numbers, so every edge is uneven in the same way each time. */
export function random(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function curve(knots: Knot[], closed: boolean, step: number): Pt[] {
  const n = knots.length;
  const at = (i: number): Knot => (closed ? knots[(i + n) % n] : knots[Math.min(n - 1, Math.max(0, i))]);
  const out: Pt[] = [];
  const segments = closed ? n : n - 1;
  for (let i = 0; i < segments; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const length = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const count = Math.max(1, Math.ceil(length / step));
    const tangent = (a: Knot, b: Knot, corner: boolean): Pt =>
      corner ? [p2[0] - p1[0], p2[1] - p1[1]] : [(b[0] - a[0]) / 2, (b[1] - a[1]) / 2];
    const m1 = tangent(p0, p2, p1[2] === 1);
    const m2 = tangent(p1, p3, p2[2] === 1);
    for (let k = 0; k < count; k++) {
      const t = k / count;
      const t2 = t * t;
      const t3 = t2 * t;
      const mix = (j: 0 | 1): number =>
        (2 * t3 - 3 * t2 + 1) * p1[j] + (t3 - 2 * t2 + t) * m1[j] + (-2 * t3 + 3 * t2) * p2[j] + (t3 - t2) * m2[j];
      out.push([mix(0), mix(1)]);
    }
  }
  if (!closed) out.push([knots[n - 1][0], knots[n - 1][1]]);
  return out;
}

function clockwise(points: Pt[]): Pt[] {
  let area = 0;
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length];
    area += p[0] * q[1] - q[0] * p[1];
  });
  return area < 0 ? points.reverse() : points;
}

/** A closed outline with the slightly uneven edge of an ink print. */
export function outline(knots: Knot[], seed = 1, rough = 0.7): Pt[] {
  const next = random(seed);
  let drift = 0;
  const points = curve(knots, true, 5).map(([x, y]): Pt => {
    drift = drift * 0.6 + (next() - 0.5) * rough * 1.6;
    return [x + drift, y + (next() - 0.5) * rough];
  });
  // One winding for everything, so overlapping shapes can be filled as one.
  return clockwise(points);
}

export function line(knots: Knot[]): Pt[] {
  return curve(knots, false, 6);
}

export function ellipse(cx: number, cy: number, rx: number, ry: number, seed = 1, rough = 0.5): Pt[] {
  const knots: Knot[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    knots.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return outline(knots, seed, rough);
}

export function box(x: number, y: number, w: number, h: number, seed = 1, rough = 0.6): Pt[] {
  return outline([[x, y, 1], [x + w, y, 1], [x + w, y + h, 1], [x, y + h, 1]], seed, rough);
}

export function bounds(shape: Shape): { left: number; right: number; top: number; bottom: number } {
  const b = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
  for (const [x, y] of shape.flat()) {
    b.left = Math.min(b.left, x);
    b.right = Math.max(b.right, x);
    b.top = Math.min(b.top, y);
    b.bottom = Math.max(b.bottom, y);
  }
  return b;
}

export function moved(points: Pt[], dx: number, dy: number, scale = 1): Pt[] {
  return points.map(([x, y]) => [x * scale + dx, y * scale + dy]);
}
