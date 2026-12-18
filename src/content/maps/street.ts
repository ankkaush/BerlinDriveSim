/**
 * Layout of the first street, as data. Metres; the driver faces -z, +x is right.
 * Widths and marking lengths are plausible urban values, not yet checked against
 * the German road design guidelines (planned for Milestone 4).
 */
import type { Obb } from '../../sim/world/collision';

export const STREET = {
  zStart: 60,
  zEnd: -260,
  laneWidth: 3.25,
  parkingWidth: 2.2,
  cycleWidth: 1.6,
  sidewalkWidth: 3,
  kerbHeight: 0.12,
  markingWidth: 0.12,
  dashLength: 3,
  dashGap: 6,
} as const;

export const ROAD_HALF_WIDTH = STREET.laneWidth + STREET.parkingWidth;
export const BUILDING_LINE = ROAD_HALF_WIDTH + STREET.cycleWidth + STREET.sidewalkWidth + 1;
export const START_POSE = { x: STREET.laneWidth / 2, z: 0, heading: 0 };
/** Parked cars and trees stand in the parking lane at this distance from the centre. */
export const PARKING_X = ROAD_HALF_WIDTH - STREET.parkingWidth / 2;
export const LAMP_X = ROAD_HALF_WIDTH + STREET.cycleWidth + 0.4;
export const LAMPS = Array.from({ length: 10 }, (_, i) => ({
  side: (i % 2 === 0 ? 1 : -1) as -1 | 1,
  z: STREET.zStart - 20 - i * 30,
}));

export type Side = -1 | 1;

export interface ParkedCar {
  side: Side;
  z: number;
  color: string;
}

export interface Building {
  side: Side;
  z: number;
  length: number;
  height: number;
  color: string;
}

export interface TreeSpot {
  side: Side;
  z: number;
}

const CAR_COLORS = ['#2f3b4c', '#8b1e1e', '#d8d8d4', '#1d1f22', '#5b6b73', '#2d5a78'];
const FACADES = ['#d9cdb4', '#c7a98b', '#e3ded3', '#b9b4aa', '#a9665a', '#cfd3cc', '#d8b978'];

/** Small seeded generator so the street is identical on every run. */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T>(random: () => number, list: readonly T[]): T =>
  list[Math.floor(random() * list.length)] as T;

export function buildStreet(seed = 7) {
  const random = seeded(seed);
  const parkedCars: ParkedCar[] = [];
  const trees: TreeSpot[] = [];
  const buildings: Building[] = [];

  for (const side of [-1, 1] as const) {
    for (let z = STREET.zStart - 6; z > STREET.zEnd + 10; z -= 6.2) {
      const roll = random();
      if (roll < 0.6) parkedCars.push({ side, z, color: pick(random, CAR_COLORS) });
      else if (roll < 0.82) trees.push({ side, z });
    }
    let z: number = STREET.zStart;
    while (z > STREET.zEnd) {
      const length = 10 + random() * 9;
      buildings.push({
        side,
        z: z - length / 2,
        length,
        height: 12 + Math.floor(random() * 3) * 3.2,
        color: pick(random, FACADES),
      });
      z -= length;
    }
  }
  return { parkedCars, trees, buildings };
}

/** Everything solid, derived from the same data the renderer draws. */
export function streetObstacles(layout: ReturnType<typeof buildStreet>): Obb[] {
  const box = (x: number, z: number, halfWidth: number, halfLength: number): Obb => ({
    x,
    z,
    halfWidth,
    halfLength,
    heading: 0,
  });
  const middle = (STREET.zStart + STREET.zEnd) / 2;
  const halfRun = (STREET.zStart - STREET.zEnd) / 2 + 12;
  return [
    ...layout.parkedCars.map((c) => box(c.side * PARKING_X, c.z, 0.92, 2.18)),
    ...layout.trees.map((t) => box(t.side * PARKING_X, t.z, 0.18, 0.18)),
    ...LAMPS.map((l) => box(l.side * LAMP_X, l.z, 0.1, 0.1)),
    // building fronts, then the walls closing both ends of the street
    ...[-1, 1].map((side) => box(side * (BUILDING_LINE + 4.94), middle, 5, halfRun)),
    box(0, STREET.zEnd - 6, BUILDING_LINE + 10, 5),
    box(0, STREET.zStart + 6, BUILDING_LINE + 10, 5),
  ];
}
