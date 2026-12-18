/**
 * Old Berlin apartment houses, four kinds. They stand on the same footprints as before;
 * they are taller, and only bays, balconies and awnings overhang, well above any vehicle.
 */
import { BoxGeometry, Matrix4, PlaneGeometry, Vector3, type BufferAttribute, type Material } from 'three';
import type { Building } from '../../content/maps/district';
import { face, openEnds } from '../environment/Buildings';
import { surfaces } from '../materials/surfaces';
import { cell, DOORS, flat, SHOPS, sliceArt, WINDOW_KINDS } from './art';
import { frame, type Batch } from './batch';

const GROUND = 4.2;
const STOREY = 3.35;
const BAY_STEP = 2.45;
/** Plaster colours, ordered so that neighbours contrast. */
const PLASTER = ['#e8d9b4', '#b9c4c4', '#f0ece2', '#d9a679', '#c3c7ab', '#e6c275', '#d9b3a0', '#dcd8cf'];
const ROOF = ['#8d4f40', '#55575e', '#6f4a3c'];
const AWNING = ['#9b3b30', '#2f5b49', '#c9b27c'];

const chance = (a: number, b: number) => {
  const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

/** Puts shapes on one wall: along it, up, and out from it. */
class Wall {
  private readonly matrix: Matrix4;
  constructor(
    private readonly batch: Batch,
    b: Building,
    normal: { x: number; z: number },
  ) {
    const { half } = face(b, normal);
    this.matrix = frame(b.x + normal.x * half, b.z + normal.z * half, Math.atan2(normal.x, normal.z));
  }
  box(material: Material, along: number, y: number, out: number, w: number, h: number, d: number, shadow = false) {
    this.batch.box(material, along, y, out, w, h, d, this.matrix, shadow);
  }
  picture(material: Material, geometry: PlaneGeometry, along: number, y: number, out: number, turn = 0) {
    this.batch.add(material, geometry.rotateY(turn).translate(along, y, out), this.matrix);
  }
}

/** A tiled roof with sloping sides. */
function roof(batch: Batch, b: Building, height: number, color: string) {
  const geometry = new BoxGeometry(b.width + 0.1, 2.4, b.depth + 0.1);
  const position = geometry.getAttribute('position') as BufferAttribute;
  const v = new Vector3();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i);
    if (v.y > 0) position.setXYZ(i, v.x - Math.sign(v.x) * 1.5, v.y, v.z - Math.sign(v.z) * 1.5);
  }
  geometry.computeVertexNormals();
  batch.add(surfaces.roof(color), geometry.translate(b.x, height + 1.2, b.z), undefined, true);
}

export function house(batch: Batch, b: Building, index: number, all: Building[]): void {
  const art = sliceArt();
  const style = index % 4;
  const plaster = surfaces.wall(PLASTER[index % PLASTER.length]!);
  const stone = surfaces.stone();
  const trim = style === 2 ? surfaces.wall('#f4f1e8') : stone;
  const base = style === 3 ? surfaces.brick() : surfaces.plinth();
  const floors = chance(b.x, b.z) < 0.45 ? 3 : 4;
  const height = GROUND + floors * STOREY + 0.5;
  const tile = ROOF[index % ROOF.length]!;

  batch.box(plaster, b.x, height / 2, b.z, b.width, height, b.depth, undefined, true);
  roof(batch, b, height, tile);
  for (let i = 0; i < 2; i++) {
    const x = b.x + (chance(b.x + i, b.z) - 0.5) * (b.width - 4);
    const z = b.z + (chance(b.z, b.x + i) - 0.5) * (b.depth - 4);
    batch.box(surfaces.wall('#8f5e4c'), x, height + 2.8, z, 0.65, 1.2, 0.5, undefined, true);
  }

  const windowAt = (wall: Wall, along: number, y: number, out: number, w: number, h: number, seed: number) => {
    const kind = Math.floor(chance(seed, b.x + b.z) * WINDOW_KINDS);
    wall.box(trim, along, y, out + 0.03, w + 0.26, h + 0.22, 0.06);
    wall.picture(art.windows, cell(w, h, kind, 0, WINDOW_KINDS, 1), along, y, out + 0.065);
    wall.box(trim, along, y - h / 2 - 0.16, out + 0.1, w + 0.38, 0.11, 0.2);
  };

  const horizontals = (wall: Wall, length: number) => {
    const wide = length - 0.04;
    wall.box(base, 0, GROUND / 2, 0.04, wide, GROUND, 0.08);
    wall.box(flat('#57524b'), 0, 0.3, 0.08, wide, 0.6, 0.1);
    wall.box(trim, 0, GROUND + 0.06, 0.12, wide, 0.24, 0.24);
    wall.box(trim, 0, height - 0.16, 0.24, length + 0.1, 0.2, 0.52, true);
    wall.box(trim, 0, height - 0.36, 0.14, wide, 0.2, 0.3);
    for (let along = -length / 2 + 0.4; along < length / 2 - 0.2; along += 0.7) {
      wall.box(trim, along, height - 0.55, 0.14, 0.14, 0.2, 0.28);
    }
  };

  // Street front.
  const front = new Wall(batch, b, b.front);
  const { length } = face(b, b.front);
  horizontals(front, length);

  const columns = Math.max(2, Math.floor((length - 0.8) / BAY_STEP));
  const columnAt = (c: number) => (c - (columns - 1) / 2) * BAY_STEP;
  const door = Math.floor(chance(b.z, b.x) * columns);

  // Ground floor: one entrance, then shops over two bays or high flats' windows.
  if (style === 3) {
    front.box(stone, columnAt(door), 1.75, 0.1, 2.5, 3.5, 0.06);
    front.picture(art.doors, cell(2.2, 3.3, index % DOORS, 0, DOORS, 1), columnAt(door), 1.65, 0.14);
  } else {
    front.box(stone, columnAt(door), 1.6, 0.1, 1.75, 3.2, 0.06);
    front.picture(art.doors, cell(1.45, 2.95, index % DOORS, 0, DOORS, 1), columnAt(door), 1.48, 0.14);
    front.box(flat('#8d877c'), columnAt(door), 0.04, 0.24, 1.9, 0.08, 0.4);
  }
  let shopsHere = 0;
  for (let c = 0; c < columns; c++) {
    if (c === door) continue;
    const pair = c + 1 < columns && c + 1 !== door;
    if (pair && chance(b.x + c, b.z - c) < 0.75) {
      const along = (columnAt(c) + columnAt(c + 1)) / 2;
      // Counting on from house to house, so that no two neighbours run the same business.
      const shop = (index * 2 + shopsHere++) % SHOPS.length;
      front.picture(art.shops, cell(4.55, 3.4, shop % 2, Math.floor(shop / 2), 2, 3), along, 1.75, 0.1);
      if (chance(along + index, b.z) < 0.35) {
        const cloth = flat(AWNING[shop % AWNING.length]!);
        front.box(cloth, along, 2.7, 0.55, 4.4, 0.08, 0.95, true);
        front.box(cloth, along, 2.58, 1.02, 4.4, 0.18, 0.03);
      }
      c++;
    } else {
      windowAt(front, columnAt(c), 2.1, 0.08, 1.15, 1.75, c);
    }
  }

  // Upper floors.
  const bayFirst = style === 1 ? Math.floor((columns - 2) / 2) : -1;
  const inBay = (c: number) => style === 1 && (c === bayFirst || c === bayFirst + 1);
  const balconyColumn = (c: number) => style === 2 && columns > 2 && (c === 0 || c === columns - 1);
  if (style === 1) {
    const along = (columnAt(bayFirst) + columnAt(bayFirst + 1)) / 2;
    const top = GROUND + (floors - 0.15) * STOREY;
    front.box(plaster, along, (GROUND + top) / 2, 0.3, BAY_STEP * 2 - 0.25, top - GROUND, 0.6, true);
    front.box(trim, along, GROUND - 0.02, 0.34, BAY_STEP * 2 - 0.1, 0.26, 0.72);
    front.box(trim, along, top + 0.1, 0.34, BAY_STEP * 2 - 0.05, 0.2, 0.74, true);
  }

  for (let floor = 0; floor < floors; floor++) {
    const y = GROUND + floor * STOREY + 1.68;
    // The first upper floor was the grand one: taller windows with a hood over them.
    const tall = floor === 0 ? 2.3 : floor === floors - 1 ? 1.8 : 2.1;
    for (let c = 0; c < columns; c++) {
      const along = columnAt(c);
      const out = inBay(c) && floor < floors - 1 + 1 ? 0.6 : 0;
      const balcony = (balconyColumn(c) && floor < floors - 1) || (style === 0 && floor === 1 && c === Math.floor(columns / 2));
      windowAt(front, along, balcony ? y - 0.12 : y, out, 1.16, balcony ? 2.5 : tall, floor * 17 + c);
      if (floor === 0 && style !== 2 && !balcony) {
        front.box(trim, along, y + tall / 2 + 0.26, out + 0.13, 1.66, 0.13, 0.26);
        if (style === 0) {
          const gable = new PlaneGeometry(1.5, 0.34);
          gable.getAttribute('position').setX(0, -0.02);
          gable.getAttribute('position').setX(1, 0.02);
          front.picture(trim, gable, along, y + tall / 2 + 0.49, out + 0.14);
        }
      }
      if (balcony) {
        const slabY = y - 1.44;
        front.box(stone, along, slabY, 0.45, 2.05, 0.15, 0.9, true);
        for (const s of [-0.75, 0.75]) front.box(stone, along + s, slabY - 0.2, 0.22, 0.14, 0.3, 0.42);
        front.picture(art.railing, new PlaneGeometry(2.05, 0.95), along, slabY + 0.55, 0.89);
        for (const s of [-1.02, 1.02]) front.picture(art.railing, new PlaneGeometry(0.86, 0.95), along + s, slabY + 0.55, 0.46, Math.PI / 2);
        if (chance(c + floor, b.x) < 0.5) front.box(flat('#4f7a3c'), along + 0.45, slabY + 0.3, 0.72, 0.7, 0.45, 0.26);
      } else if (chance(c * 7 + floor, b.z) < 0.14) {
        // window boxes
        front.box(flat('#7a4a34'), along, y - tall / 2 - 0.02, out + 0.2, 1.05, 0.16, 0.18);
        front.box(flat('#4f7a3c'), along, y - tall / 2 + 0.12, out + 0.2, 0.98, 0.14, 0.16);
        front.box(flat(floor % 2 ? '#c4473c' : '#d86f8a'), along + 0.2, y - tall / 2 + 0.2, out + 0.21, 0.4, 0.08, 0.17);
      }
    }
  }

  // Dormers in the roof.
  for (let c = 1; c < columns - 1; c += 2) {
    front.box(plaster, columnAt(c), height + 0.95, -0.55, 1.3, 1.25, 1, true);
    front.box(surfaces.roof(tile), columnAt(c), height + 1.66, -0.55, 1.55, 0.18, 1.2);
    front.picture(art.windows, cell(0.85, 0.95, 0, 0, WINDOW_KINDS, 1), columnAt(c), height + 0.95, -0.04);
  }

  // Open ends: simpler, with a corner shop where there is room.
  for (const normal of openEnds(b, all)) {
    const wall = new Wall(batch, b, normal);
    const end = face(b, normal).length;
    horizontals(wall, end);
    const count = Math.floor((end - 1.6) / 3.1);
    for (let c = 0; c < count; c++) {
      const along = (c - (count - 1) / 2) * 3.1;
      for (let floor = 0; floor < floors; floor++) {
        windowAt(wall, along, GROUND + floor * STOREY + 1.68, 0, 1.1, 2, floor * 5 + c);
      }
    }
    if (end > 6) {
      const shop = (index + 3) % SHOPS.length;
      wall.picture(art.shops, cell(4.55, 3.4, shop % 2, Math.floor(shop / 2), 2, 3), 0, 1.75, 0.1);
    }
  }
}
