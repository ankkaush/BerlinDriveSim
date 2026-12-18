/**
 * Painted pictures for the slice: windows, shopfronts, doors, posters and name plates.
 * Original work; the business names are made up.
 */
import { CanvasTexture, DoubleSide, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, type Material } from 'three';
import { STREET_NAMES } from './places';

type G = CanvasRenderingContext2D;

function canvasTexture(width: number, height: number, paint: (g: G) => void): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d');
  if (g) paint(g);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

const rect = (g: G, color: string, x: number, y: number, w: number, h: number) => {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
};

function glass(g: G, x: number, y: number, w: number, h: number) {
  const sky = g.createLinearGradient(x, y, x + w, y + h);
  sky.addColorStop(0, '#6d849a');
  sky.addColorStop(0.45, '#2e3b49');
  sky.addColorStop(1, '#1c242e');
  g.fillStyle = sky;
  g.fillRect(x, y, w, h);
}

/** Centred; squeezed to `max` pixels if it would be wider. */
const text = (g: G, value: string, x: number, y: number, size: number, color: string, weight = 700, max?: number) => {
  g.fillStyle = color;
  g.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(value, x, y, max);
};

/** A plane showing one cell of a picture sheet. */
export function cell(width: number, height: number, column: number, row: number, columns: number, rows: number) {
  const geometry = new PlaneGeometry(width, height);
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (column + uv.getX(i)) / columns, (rows - 1 - row + uv.getY(i)) / rows);
  }
  return geometry;
}

export const WINDOW_KINDS = 4;

/** Tall wooden double windows with a top light, as in old Berlin houses. */
function windowSheet() {
  return canvasTexture(128 * WINDOW_KINDS, 256, (g) => {
    for (let kind = 0; kind < WINDOW_KINDS; kind++) {
      const x = kind * 128;
      rect(g, '#f1eee6', x, 0, 128, 256);
      glass(g, x + 9, 9, 110, 238);
      if (kind === 1) {
        rect(g, 'rgba(236,232,222,0.85)', x + 9, 80, 30, 167);
        rect(g, 'rgba(236,232,222,0.85)', x + 89, 80, 30, 167);
      }
      if (kind === 2) rect(g, '#d9d0b8', x + 9, 9, 110, 120);
      if (kind === 3) {
        rect(g, 'rgba(222,176,104,0.45)', x + 9, 80, 110, 167);
        g.fillStyle = '#48683a';
        for (const [cx, cy, r] of [[34, 226, 16], [52, 232, 12], [94, 228, 14]] as const) {
          g.beginPath();
          g.arc(x + cx, cy, r, 0, Math.PI * 2);
          g.fill();
        }
      }
      rect(g, '#f1eee6', x + 60, 74, 8, 173); // meeting stiles
      rect(g, '#f1eee6', x + 9, 68, 110, 10); // transom
      rect(g, '#f1eee6', x + 62, 9, 4, 60);
      rect(g, 'rgba(0,0,0,0.28)', x + 9, 9, 110, 5);
    }
  });
}

type Kind = 'bread' | 'boxes' | 'bottles' | 'cafe' | 'flowers' | 'books' | 'fruit' | 'clothes';

const oval = (g: G, color: string, x: number, y: number, rx: number, ry: number) => {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
};

/** What stands in a shop window, about 314 by 236 pixels. */
function display(g: G, kind: Kind, goods: readonly string[], x: number, y: number) {
  const colour = (n: number) => goods[n % goods.length]!;
  const shelf = (top: number) => rect(g, '#8c7458', x, y + top, 314, 8);
  if (kind === 'bread') {
    [100, 165, 225].forEach((top, row) => {
      shelf(top);
      for (let n = 0; n < 5; n++) {
        const cx = x + 34 + n * 62;
        oval(g, colour(n + row), cx, y + top - 15, row === 1 ? 17 : 27, 15);
        for (let cut = -8; cut <= 8; cut += 8) rect(g, 'rgba(80,45,20,0.45)', cx + cut, y + top - 25, 3, 11);
      }
    });
  } else if (kind === 'books') {
    [78, 154, 228].forEach((top, row) => {
      shelf(top);
      for (let n = 0, at = 4; at < 300; n++) {
        const w = 8 + ((n * 7 + row * 5) % 11);
        const h = 46 + ((n * 13 + row * 3) % 22);
        rect(g, colour(n * 2 + row), x + at, y + top - h, w, h);
        at += w + 2;
      }
    });
  } else if (kind === 'flowers') {
    for (let n = 0; n < 12; n++) {
      const cx = x + 28 + (n % 6) * 52;
      const top = n < 6 ? 84 : 176;
      for (let k = 0; k < 7; k++) {
        oval(g, '#3f6b3a', cx + ((k * 17) % 34) - 17, y + top + ((k * 11) % 20), 9, 14);
        oval(g, colour(n + (k % 2)), cx + ((k * 23) % 36) - 18, y + top - 14 + ((k * 7) % 22), 8, 8);
      }
      rect(g, '#5d646b', cx - 16, y + top + 22, 32, 30);
    }
  } else if (kind === 'bottles') {
    [74, 150, 228].forEach((top, row) => {
      shelf(top);
      for (let n = 0; n < 14; n++) {
        const cx = x + 8 + n * 22;
        g.fillStyle = colour(n + row);
        g.beginPath();
        g.roundRect(cx, y + top - 42, 15, 42, 5);
        g.fill();
        rect(g, colour(n + row), cx + 5, y + top - 56, 5, 16);
        rect(g, 'rgba(255,255,255,0.55)', cx + 1, y + top - 28, 13, 11);
      }
    });
  } else if (kind === 'fruit') {
    [92, 162, 232].forEach((top, row) => {
      for (let n = 0; n < 4; n++) {
        const left = x + 6 + n * 77;
        rect(g, '#9c7a4e', left, y + top - 28, 70, 28);
        for (let k = 0; k < 9; k++) oval(g, colour(n + row), left + 9 + (k % 5) * 13, y + top - 30 - (k > 4 ? 10 : 0), 8, 8);
        rect(g, 'rgba(0,0,0,0.25)', left, y + top - 16, 70, 3);
      }
    });
  } else if (kind === 'clothes') {
    rect(g, '#4a3f38', x, y + 24, 314, 4);
    for (const [n, cx] of [46, 118, 196, 268].entries()) {
      oval(g, '#d9c7b4', x + cx, y + 70, 12, 15);
      g.fillStyle = colour(n);
      g.beginPath();
      g.moveTo(x + cx - 14, y + 88);
      g.lineTo(x + cx + 14, y + 88);
      g.lineTo(x + cx + 32, y + 186);
      g.lineTo(x + cx - 32, y + 186);
      g.fill();
      rect(g, '#3b3430', x + cx - 3, y + 186, 6, 42);
    }
  } else if (kind === 'boxes') {
    [90, 160, 228].forEach((top, row) => {
      shelf(top);
      for (let n = 0; n < 8; n++) {
        const h = 26 + ((n * 17 + row * 9) % 24);
        rect(g, colour(n + row), x + 10 + n * 38, y + top - h, 30, h);
        rect(g, '#4f8f80', x + 14 + n * 38, y + top - h + 7, 22, 4);
      }
    });
  } else {
    // pendant lamps, and guests at small tables
    for (const cx of [60, 157, 254]) {
      rect(g, '#2a1d18', x + cx - 1, y, 3, 44);
      oval(g, '#f2c978', x + cx, y + 50, 17, 10);
      oval(g, '#3a2620', x + cx - 30, y + 128, 14, 17);
      oval(g, '#3a2620', x + cx - 30, y + 180, 22, 38);
      rect(g, '#c9a074', x + cx - 14, y + 165, 46, 7);
      rect(g, '#c9a074', x + cx + 6, y + 172, 6, 56);
      rect(g, colour(0), x + cx + 2, y + 152, 13, 13);
    }
  }
}

export const SHOPS = [
  { name: 'Bäckerei Sonnenkorn', kind: 'bread' as Kind, paint: '#6b3f27', goods: ['#d8a55a', '#b97a36', '#e8c787'] },
  { name: 'Apotheke am Lindeneck', kind: 'boxes' as Kind, paint: '#e9e6dd', goods: ['#ffffff', '#b8d4d0', '#7aa7a0'] },
  { name: 'Späti · Getränke 24', kind: 'bottles' as Kind, paint: '#24344f', goods: ['#3f8f5a', '#c4472f', '#e0b23c'] },
  { name: 'Café Morgenrot', kind: 'cafe' as Kind, paint: '#7c2f2b', goods: ['#e9ddc4', '#c98f5a', '#8a5a3a'] },
  { name: 'Blumen Winkler', kind: 'flowers' as Kind, paint: '#2f4d3a', goods: ['#d8546a', '#e9c23f', '#8a6fc0'] },
  { name: 'Buchladen Ostwind', kind: 'books' as Kind, paint: '#2d2d30', goods: ['#a4483a', '#3b6a8c', '#c9b583'] },
  { name: 'Obst & Gemüse Gartenkorb', kind: 'fruit' as Kind, paint: '#3d5a2e', goods: ['#e08a2c', '#c2362f', '#8cae3b'] },
  { name: 'Schneiderei Fadenlauf', kind: 'clothes' as Kind, paint: '#4b3a5e', goods: ['#a63d52', '#2f6b7a', '#c69a3f'] },
  { name: 'Schreibwaren Tintenfass', kind: 'books' as Kind, paint: '#1f4a5c', goods: ['#e2c14d', '#c85b3c', '#e9e4d6'] },
  { name: 'Weinhaus Rebstock', kind: 'bottles' as Kind, paint: '#4a1f2b', goods: ['#57202d', '#2f4a32', '#b08a3a'] },
  { name: 'Eisdiele Polarstern', kind: 'cafe' as Kind, paint: '#3f7f8c', goods: ['#f3d6e0', '#d9a679', '#cfe3d6'] },
  { name: 'Optik Weitblick', kind: 'boxes' as Kind, paint: '#d9d5cb', goods: ['#3c4650', '#8a6a4a', '#5b7a8c'] },
] as const;

function shopSheet() {
  return canvasTexture(1024, (SHOPS.length / 2) * 384, (g) => {
    SHOPS.forEach((shop, i) => {
      const x = (i % 2) * 512;
      const y = Math.floor(i / 2) * 384;
      const light = shop.paint === '#e9e6dd' || shop.paint === '#d9d5cb';
      rect(g, shop.paint, x, y, 512, 384);
      rect(g, 'rgba(0,0,0,0.25)', x + 14, y + 14, 484, 66);
      text(g, shop.name, x + 256, y + 48, 40, light ? '#7a1f24' : '#f6efdc', 700, 460);
      // display window on the left, glazed door on the right
      glass(g, x + 22, y + 96, 330, 236);
      glass(g, x + 374, y + 96, 116, 270);
      rect(g, 'rgba(255,214,150,0.28)', x + 22, y + 96, 330, 236);
      display(g, shop.kind, shop.goods, x + 30, y + 96);
      rect(g, shop.paint, x + 184, y + 96, 8, 236);
      rect(g, '#c9a85a', x + 386, y + 236, 8, 44);
      rect(g, '#5b5650', x + 22, y + 332, 330, 34);
    });
  });
}

export const DOORS = 4;

/** Heavy double doors with a fanlight and the house number. */
function doorSheet() {
  return canvasTexture(192 * DOORS, 384, (g) => {
    ['#4a2f1f', '#2f4438', '#5a3524', '#343a4a'].forEach((wood, i) => {
      const x = i * 192;
      rect(g, wood, x, 0, 192, 384);
      glass(g, x + 18, 16, 156, 74);
      rect(g, wood, x + 92, 16, 8, 74);
      for (const leaf of [18, 102]) {
        for (const [top, h] of [[108, 108], [234, 128]] as const) {
          rect(g, 'rgba(0,0,0,0.3)', x + leaf, top, 72, h);
          rect(g, 'rgba(255,255,255,0.08)', x + leaf + 8, top + 8, 56, h - 16);
        }
      }
      rect(g, 'rgba(0,0,0,0.45)', x + 94, 96, 4, 288);
      rect(g, '#c9a85a', x + 80, 218, 7, 22);
      rect(g, '#f4f2ea', x + 72, 34, 48, 36);
      text(g, String([12, 14, 27, 31][i]), x + 96, 53, 26, '#1d1d1f');
    });
  });
}

function posterSheet() {
  return canvasTexture(1024, 512, (g) => {
    const posters = [
      ['#e3b23c', '#2b2320', 'Sommerkonzert', 'im Volkspark'],
      ['#2f6d7a', '#f4efe2', 'Flohmarkt', 'jeden Sonntag'],
      ['#b5432f', '#f8ead8', 'Theater', 'am Kanal'],
      ['#ece6d6', '#31503b', 'Kiezfest', '14. Juni'],
    ] as const;
    posters.forEach(([paper, ink, title, line], i) => {
      const x = i * 256;
      rect(g, '#d8d2c2', x, 0, 256, 512);
      rect(g, paper, x + 12, 30, 232, 452);
      g.fillStyle = ink;
      g.beginPath();
      g.arc(x + 128, 180, 74 - i * 6, 0, Math.PI * 2);
      g.fill();
      text(g, title, x + 128, 340, 34, ink);
      text(g, line, x + 128, 390, 24, ink, 400);
    });
  });
}

function nameSheet() {
  return canvasTexture(512, STREET_NAMES.length * 112, (g) => {
    STREET_NAMES.forEach((name, i) => {
      rect(g, '#f4f3ee', 0, i * 112, 512, 112);
      rect(g, '#17181a', 0, i * 112, 512, 6);
      rect(g, '#17181a', 0, i * 112 + 106, 512, 6);
      text(g, name, 256, i * 112 + 58, 48, '#17181a');
    });
  });
}

/** Wrought iron seen through: bars with a handrail, everything else clear. */
function railingSheet() {
  return canvasTexture(256, 128, (g) => {
    rect(g, '#22252a', 0, 0, 256, 10);
    rect(g, '#22252a', 0, 112, 256, 8);
    for (let x = 6; x < 256; x += 22) rect(g, '#22252a', x, 0, 5, 118);
    g.strokeStyle = '#22252a';
    g.lineWidth = 4;
    for (let x = 28; x < 256; x += 66) {
      g.beginPath();
      g.arc(x, 44, 16, 0, Math.PI * 2);
      g.stroke();
    }
  });
}

export interface Art {
  windows: Material;
  shops: Material;
  doors: Material;
  posters: Material;
  names: Material;
  railing: Material;
}

let art: Art | null = null;
export function sliceArt(): Art {
  const painted = (map: CanvasTexture, roughness: number, metalness = 0) =>
    new MeshStandardMaterial({ map, roughness, metalness, envMapIntensity: 1.2 });
  return (art ??= {
    windows: painted(windowSheet(), 0.18, 0.3),
    shops: painted(shopSheet(), 0.3, 0.1),
    doors: painted(doorSheet(), 0.6),
    posters: painted(posterSheet(), 0.8),
    names: painted(nameSheet(), 0.5),
    railing: new MeshStandardMaterial({ map: railingSheet(), alphaTest: 0.4, side: DoubleSide, roughness: 0.5 }),
  });
}

const paints = new Map<string, Material>();
const bases = new Map<string, Material>();
/** A plain colour. All colours of the same finish end up in one mesh. */
export function flat(color: string, roughness = 0.85, metalness = 0): Material {
  const key = `${color}:${roughness}:${metalness}`;
  let material = paints.get(key);
  if (material) return material;
  // Two finishes are enough: dull, and the sheen of painted metal.
  const finish = metalness > 0.2 ? 'metal' : 'dull';
  let base = bases.get(finish);
  if (!base) {
    const shine = finish === 'metal' ? { roughness: 0.45, metalness: 0.5 } : { roughness: 0.85 };
    bases.set(finish, (base = new MeshStandardMaterial({ vertexColors: true, ...shine })));
  }
  material = new MeshStandardMaterial({ color, roughness, metalness });
  material.userData.tint = { base, color };
  paints.set(key, material);
  return material;
}
