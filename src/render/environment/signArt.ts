/** German road signs, drawn here from their descriptions; no external artwork. */
import { CanvasTexture, SRGBColorSpace } from 'three';
import type { SignCode } from '../../content/maps/district';

const SIZE = 256;
const C = SIZE / 2;
const RED = '#c1121c';
const BLUE = '#0a4f9e';
const YELLOW = '#f7b500';
const WHITE = '#f7f7f4';
const BLACK = '#111214';

type G = CanvasRenderingContext2D;

function polygon(g: G, points: [number, number][], fill: string) {
  g.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
  g.closePath();
  g.fillStyle = fill;
  g.fill();
}
function disc(g: G, radius: number, fill: string, x = C, y = C) {
  g.beginPath();
  g.arc(x, y, radius, 0, Math.PI * 2);
  g.fillStyle = fill;
  g.fill();
}
function text(g: G, value: string, y: number, px: number, color: string) {
  g.fillStyle = color;
  g.font = `bold ${px}px Arial, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(value, C, y);
}
const octagon = (r: number): [number, number][] =>
  Array.from({ length: 8 }, (_, i) => {
    const a = Math.PI / 8 + (i * Math.PI) / 4;
    return [C + r * Math.cos(a), C + r * Math.sin(a)];
  });
const diamond = (r: number): [number, number][] => [
  [C, C - r],
  [C + r, C],
  [C, C + r],
  [C - r, C],
];

function zonePlate(g: G) {
  g.fillStyle = WHITE;
  g.fillRect(28, 4, 200, 248);
  g.strokeStyle = BLACK;
  g.lineWidth = 4;
  g.strokeRect(34, 10, 188, 236);
  disc(g, 72, RED, C, 100);
  disc(g, 55, WHITE, C, 100);
  text(g, '30', 104, 72, BLACK);
  text(g, 'ZONE', 212, 52, BLACK);
}

const DRAW: Record<SignCode, (g: G) => void> = {
  '205': (g) => {
    polygon(g, [[4, 24], [252, 24], [C, 240]], RED);
    polygon(g, [[52, 52], [204, 52], [C, 184]], WHITE);
  },
  '206': (g) => {
    polygon(g, octagon(127), WHITE);
    polygon(g, octagon(118), RED);
    text(g, 'STOP', C + 4, 76, WHITE);
  },
  '215': (g) => {
    disc(g, 126, WHITE);
    disc(g, 118, BLUE);
    g.strokeStyle = WHITE;
    g.lineWidth = 22;
    // three arrows running anticlockwise
    for (let i = 0; i < 3; i++) {
      const start = -(i * Math.PI * 2) / 3;
      const end = start - 1.45;
      g.beginPath();
      g.arc(C, C, 66, start, end, true);
      g.stroke();
      const at = (a: number, r: number): [number, number] => [C + r * Math.cos(a), C + r * Math.sin(a)];
      polygon(g, [at(end - 0.42, 66), at(end + 0.02, 38), at(end + 0.02, 94)], WHITE);
    }
  },
  '274.1': zonePlate,
  '274.2': (g) => {
    zonePlate(g);
    g.globalCompositeOperation = 'saturation';
    g.fillStyle = '#808080';
    g.fillRect(28, 4, 200, 248);
    g.globalCompositeOperation = 'source-over';
    g.strokeStyle = BLACK;
    g.lineWidth = 6;
    for (let o = -28; o <= 28; o += 14) {
      g.beginPath();
      g.moveTo(52 + o, 230 + o);
      g.lineTo(204 + o, 26 + o);
      g.stroke();
    }
  },
  '306': (g) => {
    polygon(g, diamond(127), WHITE);
    polygon(g, diamond(116), BLACK);
    polygon(g, diamond(110), WHITE);
    polygon(g, diamond(82), YELLOW);
  },
  '350': (g) => {
    g.fillStyle = BLUE;
    g.fillRect(6, 6, 244, 244);
    polygon(g, [[C, 30], [236, 222], [20, 222]], WHITE);
    // a walking figure over the crossing stripes
    disc(g, 14, BLACK, 134, 92);
    g.strokeStyle = BLACK;
    g.lineWidth = 13;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(130, 112);
    g.lineTo(120, 152);
    g.lineTo(96, 188);
    g.moveTo(120, 152);
    g.lineTo(146, 190);
    g.moveTo(100, 140);
    g.lineTo(130, 118);
    g.lineTo(158, 144);
    g.stroke();
    for (let x = 66; x <= 176; x += 28) polygon(g, [[x, 198], [x + 14, 198], [x + 8, 214], [x - 6, 214]], BLACK);
  },
};

export function drawSign(code: SignCode): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext('2d');
  if (g) DRAW[code](g);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
