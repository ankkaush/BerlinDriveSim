/** Which street a place belongs to, for its look and its name. Road names are made up. */
import { map } from '../../content/maps/district';
import type { RoadKind } from '../../sim/world/roadNetwork';

const node = (id: string) => map.nodes.find((n) => n.id === id)!;

/** The kind of road nearest to a point: the main street, the 30 zone or a plain street. */
export function kindAt(x: number, z: number): RoadKind {
  let best: { distance: number; kind: RoadKind } = { distance: Infinity, kind: 'street' };
  for (const road of map.roads) {
    const a = node(road.a);
    const b = node(road.b);
    const clamp = (v: number, p: number, q: number) => Math.min(Math.max(v, Math.min(p, q)), Math.max(p, q));
    const distance = Math.hypot(x - clamp(x, a.x, b.x), z - clamp(z, a.z, b.z));
    // Where two roads are as near, at a corner, the main street gives the house its character.
    if (distance < best.distance - 0.1 || (distance < best.distance + 0.1 && road.kind === 'main')) {
      best = { distance, kind: road.kind };
    }
  }
  return best.kind;
}

/** North–south streets by their x, east–west streets by their z. */
export const NORTH_SOUTH: Readonly<Record<number, string>> = {
  0: 'Morgensternstraße',
  [-80]: 'Ahornweg',
  130: 'Fliederstraße',
  195: 'Erlenweg',
};
export const EAST_WEST: Readonly<Record<number, string>> = {
  90: 'Weidendamm',
  0: 'Rotbuchenstraße',
  [-120]: 'Kastanienallee',
  [-240]: 'Holunderstraße',
  [-310]: 'Birkenring',
};
export const STREET_NAMES: readonly string[] = [...Object.values(NORTH_SOUTH), ...Object.values(EAST_WEST)];
