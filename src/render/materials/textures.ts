/**
 * Surface textures, painted here at start-up. Original work: no downloaded images.
 * The same seed gives the same texture on every run.
 */
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

type G = CanvasRenderingContext2D;

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SIZE = 512;
const cache = new Map<string, CanvasTexture>();

function make(name: string, paint: (g: G, random: () => number) => void): CanvasTexture {
  const found = cache.get(name);
  if (found) return found;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext('2d');
  if (g) paint(g, seeded(name.length * 977 + 13));
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  cache.set(name, texture);
  return texture;
}

/** Greys near white, so that a material colour sets the actual shade. */
const grey = (v: number, alpha = 1) => `rgba(${v},${v},${v},${alpha})`;

function fill(g: G, style: string) {
  g.fillStyle = style;
  g.fillRect(0, 0, SIZE, SIZE);
}

function speckle(g: G, random: () => number, count: number, size: number, low: number, high: number) {
  for (let i = 0; i < count; i++) {
    g.fillStyle = grey(Math.round(low + random() * (high - low)), 0.7);
    const s = size * (0.5 + random());
    g.fillRect(random() * SIZE, random() * SIZE, s, s);
  }
}

/** Soft patches, wrapped at the edges so the tile repeats without seams. */
function blotches(g: G, random: () => number, count: number, radius: number, alpha: number) {
  for (let i = 0; i < count; i++) {
    const x = random() * SIZE;
    const y = random() * SIZE;
    const r = radius * (0.4 + random());
    const shade = random() < 0.5 ? 0 : 255;
    for (const dx of [-SIZE, 0, SIZE]) {
      for (const dy of [-SIZE, 0, SIZE]) {
        const gradient = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        gradient.addColorStop(0, grey(shade, alpha));
        gradient.addColorStop(1, grey(shade, 0));
        g.fillStyle = gradient;
        g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
      }
    }
  }
}

/** Rows of stones with joints, offset like real paving. */
function courses(g: G, random: () => number, columns: number, rows: number, joint: number, spread: number) {
  const w = SIZE / columns;
  const h = SIZE / rows;
  fill(g, grey(150));
  for (let row = 0; row < rows; row++) {
    const shift = row % 2 === 0 ? 0 : w / 2;
    for (let column = -1; column <= columns; column++) {
      // Stones that cross the edge get the same shade on both sides.
      const same = seeded(row * 131 + ((column + columns) % columns))();
      g.fillStyle = grey(Math.round(228 - spread / 2 + same * spread));
      g.fillRect(column * w + shift + joint, row * h + joint, w - joint * 2, h - joint * 2);
    }
  }
  speckle(g, random, 9000, 1.6, 120, 255);
}

export const textures = {
  asphalt: () =>
    make('asphalt', (g, random) => {
      fill(g, grey(212));
      speckle(g, random, 26000, 2.2, 140, 255);
      speckle(g, random, 9000, 1.6, 60, 150);
      blotches(g, random, 26, 90, 0.07);
    }),
  /** Large granite slabs, as on many Berlin pavements. */
  slabs: () => make('slabs', (g, random) => courses(g, random, 3, 4, 2.5, 34)),
  /** Small setts. */
  setts: () => make('setts', (g, random) => courses(g, random, 10, 20, 2, 52)),
  /** Small irregular stones. */
  mosaic: () => make('mosaic', (g, random) => courses(g, random, 24, 24, 2, 70)),
  /** Clinker brick. */
  brick: () => make('brick', (g, random) => courses(g, random, 8, 22, 2, 60)),
  granite: () =>
    make('granite', (g, random) => {
      fill(g, grey(225));
      speckle(g, random, 16000, 3, 130, 255);
      g.fillStyle = grey(110);
      for (let x = 0; x < SIZE; x += SIZE / 2) g.fillRect(x, 0, 3, SIZE);
    }),
  plaster: () =>
    make('plaster', (g, random) => {
      fill(g, grey(236));
      speckle(g, random, 20000, 2, 200, 255);
      blotches(g, random, 40, 110, 0.05);
      // faint streaks where rain runs down
      for (let i = 0; i < 60; i++) {
        g.fillStyle = grey(120, 0.04);
        g.fillRect(random() * SIZE, random() * SIZE, 2 + random() * 5, 40 + random() * 140);
      }
    }),
  roof: () => make('roof', (g, random) => courses(g, random, 14, 16, 1.5, 60)),
  worn: () =>
    make('worn', (g, random) => {
      fill(g, grey(246));
      speckle(g, random, 7000, 2.4, 170, 255);
      blotches(g, random, 30, 60, 0.08);
    }),
  grain: () =>
    make('grain', (g, random) => {
      fill(g, grey(224));
      speckle(g, random, 30000, 2, 170, 255);
    }),
};
