/**
 * Old Berlin apartment houses in the Altbau manner. Everything stays on the
 * footprint the simulation knows; only roofs, sills and balconies overhang, and
 * those are well above any vehicle.
 */
import { useMemo } from 'react';
import type { Building } from '../../content/maps/district';
import { surfaces } from '../materials/surfaces';
import { Instanced, type Placement } from './Instanced';
import { InstancedBoxes, type Box } from './InstancedBoxes';

const STOREY = 3.2;
const BAY = 2.4;
const ROOFS = ['#8d5143', '#5d5f66', '#74503f'];
const GLASS = ['#2c3a48', '#394a5a', '#24303c', '#465868', '#5a5f60'];
const SHOPS = ['#2f4a44', '#6d2f2a', '#283650', '#3b3b3d', '#8a6a35'];
const AWNINGS = ['#9b3b30', '#2f5b49', '#d9c9a3', '#34506e'];

/** A repeatable pseudo-random number from a position, so the street never changes. */
const chance = (a: number, b: number) => {
  const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return v - Math.floor(v);
};
const from = <T,>(list: readonly T[], roll: number) => list[Math.floor(roll * list.length)]!;

/** A wall of a building, described as "along" it and "out" from it. */
export function face(b: Building, normal: { x: number; z: number }) {
  const facesX = normal.x !== 0;
  const length = facesX ? b.depth : b.width;
  const half = (facesX ? b.width : b.depth) / 2;
  const place = (along: number, y: number, out: number, w: number, h: number, d: number): Box => ({
    position: facesX
      ? [b.x + normal.x * (half + out), y, b.z + along]
      : [b.x + along, y, b.z + normal.z * (half + out)],
    size: facesX ? [d, h, w] : [w, h, d],
  });
  return { length, half, place };
}

/** The end walls with no neighbour against them, which would otherwise be blank. */
export function openEnds(b: Building, all: Building[]) {
  const sideways = b.front.x !== 0 ? { x: 0, z: 1 } : { x: 1, z: 0 };
  return [-1, 1]
    .map((sign) => ({ x: sideways.x * sign, z: sideways.z * sign }))
    .filter((normal) => {
      const x = b.x + normal.x * (b.width / 2 + 1.5);
      const z = b.z + normal.z * (b.depth / 2 + 1.5);
      return !all.some((o) => o !== b && Math.abs(x - o.x) < o.width / 2 && Math.abs(z - o.z) < o.depth / 2);
    });
}

export function Buildings({
  buildings,
  neighbours = buildings,
}: {
  buildings: Building[];
  /** All houses, including ones drawn elsewhere, so that shared walls are recognised. */
  neighbours?: Building[];
}) {
  const parts = useMemo(() => {
    const walls = new Map<string, Box[]>();
    const roofs = new Map<string, Box[]>();
    const windows: Placement[] = [];
    const frames: Box[] = [];
    const bars: Box[] = [];
    const trims: Box[] = [];
    const plinths: Box[] = [];
    const bases: Box[] = [];
    const balconies: Box[] = [];
    const rails: Box[] = [];
    const shops: Placement[] = [];
    const awnings: Placement[] = [];
    const doors: Box[] = [];
    const chimneys: Box[] = [];

    const add = (map: Map<string, Box[]>, key: string, box: Box) => {
      const list = map.get(key) ?? [];
      list.push(box);
      map.set(key, list);
    };

    for (const b of buildings) {
      add(walls, b.color, { position: [b.x, b.height / 2, b.z], size: [b.width, b.height, b.depth] });

      const { length, place } = face(b, b.front);
      const tinted = (box: Box, tint: string): Placement => ({ position: box.position, scale: box.size, tint });

      // Roof: a lower, inset storey of tiles, with chimneys.
      const roof = from(ROOFS, chance(b.x, b.z));
      add(roofs, roof, { position: [b.x, b.height + 0.45, b.z], size: [b.width - 0.5, 0.9, b.depth - 0.5] });
      add(roofs, roof, { position: [b.x, b.height + 1.15, b.z], size: [b.width - 2.6, 0.5, b.depth - 2.6] });
      for (let i = 0; i < 2; i++) {
        chimneys.push({
          position: [b.x + (chance(b.x + i, b.z) - 0.5) * (b.width - 3), b.height + 1.8, b.z + (chance(b.z, b.x + i) - 0.5) * (b.depth - 3)],
          size: [0.6, 1.1, 0.45],
        });
      }

      // Ground floor in rusticated stone, a darker base, a band above and a cornice on top.
      plinths.push(place(0, 1.6, 0.03, length - 0.15, 3.2, 0.06));
      bases.push(place(0, 0.25, 0.07, length - 0.15, 0.5, 0.06));
      trims.push(place(0, 3.3, 0.1, length - 0.1, 0.22, 0.2));
      trims.push(place(0, b.height - 0.12, 0.22, length, 0.28, 0.5));
      trims.push(place(0, b.height - 0.45, 0.1, length - 0.1, 0.14, 0.2));

      for (const normal of openEnds(b, neighbours)) {
        const end = face(b, normal);
        const wide = end.length - 0.1;
        plinths.push(end.place(0, 1.6, 0.03, wide, 3.2, 0.06));
        bases.push(end.place(0, 0.25, 0.07, wide, 0.5, 0.06));
        trims.push(end.place(0, 3.3, 0.1, wide, 0.22, 0.2), end.place(0, b.height - 0.12, 0.22, wide, 0.28, 0.5));
        const count = Math.floor((end.length - 2.4) / (BAY * 1.3));
        for (let c = 0; c < count; c++) {
          const along = (c - (count - 1) / 2) * BAY * 1.3;
          for (let y = 1.7, floor = 0; y < b.height - 1; y += STOREY, floor++) {
            frames.push(end.place(along, y, 0.08, 1.2, 1.7, 0.06));
            windows.push(tinted(end.place(along, y, 0.12, 1, 1.5, 0.04), from(GLASS, chance(along + floor, b.x + floor))));
            bars.push(end.place(along, y, 0.145, 0.06, 1.5, 0.02));
          }
        }
      }

      const columns = Math.floor((length - 1.2) / BAY);
      const first = -((columns - 1) * BAY) / 2;
      for (let c = 0; c < columns; c++) {
        const along = first + c * BAY;
        const roll = chance(b.x + along, b.z + c);

        // Street level: a door, a shop or an ordinary window.
        if (c === Math.floor(columns / 2)) {
          frames.push(place(along, 1.35, 0.08, 1.45, 2.7, 0.08));
          doors.push(place(along, 1.25, 0.13, 1.15, 2.5, 0.05));
        } else if (roll < 0.45) {
          shops.push(tinted(place(along, 1.45, 0.08, 2.1, 2.5, 0.06), from(SHOPS, chance(b.z, b.x))));
          windows.push(tinted(place(along, 1.3, 0.12, 1.8, 1.9, 0.04), '#44596b'));
          if (roll < 0.2) {
            awnings.push(tinted(place(along, 2.62, 0.45, 2.1, 0.14, 0.75), from(AWNINGS, chance(along, b.x))));
          }
        } else {
          frames.push(place(along, 1.8, 0.08, 1.25, 1.6, 0.06));
          windows.push(tinted(place(along, 1.8, 0.12, 1.05, 1.4, 0.04), from(GLASS, roll)));
          bars.push(place(along, 1.8, 0.145, 0.06, 1.4, 0.02));
        }

        // Upper floors: tall windows with a sill, a lintel and a glazing bar.
        for (let y = 1.7 + STOREY, floor = 1; y < b.height - 1; y += STOREY, floor++) {
          frames.push(place(along, y, 0.08, 1.3, 1.95, 0.06));
          windows.push(tinted(place(along, y, 0.12, 1.08, 1.73, 0.04), from(GLASS, chance(along + floor, b.z + floor))));
          bars.push(place(along, y, 0.145, 0.06, 1.73, 0.02), place(along, y + 0.4, 0.145, 1.08, 0.05, 0.02));
          trims.push(place(along, y - 1.05, 0.14, 1.5, 0.1, 0.22));
          trims.push(place(along, y + 1.08, 0.12, 1.5, 0.16, 0.18));
          if (floor < 3 && chance(b.x * 3 + c, b.z * 5 + floor) < 0.16) {
            balconies.push(place(along, y - 1.15, 0.45, 2.1, 0.14, 0.9));
            rails.push(place(along, y - 0.62, 0.88, 2.1, 0.07, 0.05), place(along, y - 0.9, 0.88, 2.1, 0.04, 0.04));
            for (let post = -1; post <= 1; post += 0.25) {
              rails.push(place(along + post, y - 0.85, 0.88, 0.03, 0.5, 0.03));
            }
          }
        }
      }
    }
    return { walls: [...walls], roofs: [...roofs], windows, frames, bars, trims, plinths, bases, balconies, rails, shops, awnings, doors, chimneys };
  }, [buildings, neighbours]);

  return (
    <group>
      {parts.walls.map(([color, boxes]) => (
        <InstancedBoxes key={color} boxes={boxes} material={surfaces.wall(color)} castShadow />
      ))}
      {parts.roofs.map(([color, boxes]) => (
        <InstancedBoxes key={color} boxes={boxes} material={surfaces.roof(color)} castShadow />
      ))}
      <InstancedBoxes boxes={parts.chimneys} material={surfaces.wall('#8f5e4c')} />
      <InstancedBoxes boxes={parts.plinths} material={surfaces.plinth()} />
      <InstancedBoxes boxes={parts.bases} color="#4c4843" />
      <InstancedBoxes boxes={parts.trims} material={surfaces.stone()} />
      <InstancedBoxes boxes={parts.balconies} material={surfaces.stone()} castShadow />
      <InstancedBoxes boxes={parts.rails} color="#2c2f33" roughness={0.5} />
      <InstancedBoxes boxes={parts.frames} color="#eeebe2" />
      <InstancedBoxes boxes={parts.bars} color="#eeebe2" />
      <InstancedBoxes boxes={parts.doors} color="#4a3426" roughness={0.6} />
      {/* Glass mirrors the sky; the tint varies from pane to pane. */}
      <Instanced items={parts.windows}>
        <boxGeometry />
        <meshStandardMaterial roughness={0.08} metalness={0.55} envMapIntensity={1.6} />
      </Instanced>
      <Instanced items={parts.shops}>
        <boxGeometry />
        <meshStandardMaterial roughness={0.7} />
      </Instanced>
      <Instanced items={parts.awnings} castShadow>
        <boxGeometry />
        <meshStandardMaterial roughness={0.9} />
      </Instanced>
    </group>
  );
}
