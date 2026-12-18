/**
 * The practice ground for each basic manoeuvre. Metres; +x east, -z north.
 * Only the 8 m gap comes from the task catalogue; other sizes are plausible choices.
 */
import type { VehiclePose } from '../../sim/vehicle/pose';
import type { Obb } from '../../sim/world/collision';
import type { ParkedCar, Rect } from '../maps/district';

export const MANOEUVRES = ['reverseCorner', 'parallelPark', 'bayPark', 'turnAround', 'hardBrake'] as const;
export type ManoeuvreId = (typeof MANOEUVRES)[number];

/** A rounded kerb corner: the part of `area` outside the circle is road. */
export interface Corner {
  x: number;
  z: number;
  radius: number;
  area: Rect;
}

export interface Layout {
  start: VehiclePose;
  /** Asphalt. Everything else is pavement. */
  road: Rect[];
  corners: Corner[];
  markings: Rect[];
  cars: ParkedCar[];
}

export const rect = (x0: number, x1: number, z0: number, z1: number): Rect => ({
  x: (x0 + x1) / 2,
  z: (z0 + z1) / 2,
  width: x1 - x0,
  depth: z1 - z0,
});

const car = (x: number, z: number, heading: number, color: string): ParkedCar => ({
  x,
  z,
  heading,
  color,
});

const centreLine = (z0: number, z1: number): Rect[] =>
  Array.from({ length: Math.floor((z1 - z0) / 6) }, (_, i) => rect(-0.06, 0.06, z0 + i * 6, z0 + i * 6 + 3));

/** Lane edge and kerb positions shared by the layouts and the checks. */
export const EDGE = 3.25;
export const PARALLEL = { kerbX: 5.45, gapFrom: -4, gapTo: 4 } as const;
export const BAY = { x0: EDGE, x1: 8.25, z0: -1.25, z1: 1.25 } as const;
export const BRAKE_LINE_Z = 0;

const bayLines = [-3.75, -1.25, 1.25, 3.75].map((z) => rect(BAY.x0, BAY.x1, z - 0.06, z + 0.06));

export const LAYOUTS: Record<ManoeuvreId, Layout> = {
  reverseCorner: {
    start: { x: 1.9, z: -11, heading: 0 },
    road: [rect(-EDGE, EDGE, -40, 30), rect(EDGE, 30, -EDGE, EDGE)],
    corners: [
      { x: EDGE + 4, z: -EDGE - 4, radius: 4, area: rect(EDGE, EDGE + 4, -EDGE - 4, -EDGE) },
      { x: EDGE + 4, z: EDGE + 4, radius: 4, area: rect(EDGE, EDGE + 4, EDGE, EDGE + 4) },
    ],
    markings: centreLine(-40, -8),
    cars: [],
  },
  parallelPark: {
    start: { x: 1.9, z: 14, heading: 0 },
    road: [rect(-EDGE, PARALLEL.kerbX, -40, 30)],
    corners: [],
    markings: centreLine(-40, 30),
    cars: [
      car(4.45, PARALLEL.gapFrom - 2.175, 0, '#2f5d8a'),
      car(4.45, PARALLEL.gapTo + 2.175, 0, '#8a2f2f'),
    ],
  },
  bayPark: {
    start: { x: 0.6, z: 13, heading: 0 },
    road: [rect(-EDGE - 1, BAY.x1, -30, 30)],
    corners: [],
    markings: bayLines,
    cars: [car(5.75, -2.5, Math.PI / 2, '#d8d8d4'), car(5.75, 2.5, -Math.PI / 2, '#2c2f33')],
  },
  turnAround: {
    start: { x: 1.6, z: 14, heading: 0 },
    road: [rect(-EDGE, EDGE, -40, 30), rect(EDGE, 11, -2.5, 2.5)],
    corners: [],
    markings: [],
    cars: [],
  },
  hardBrake: {
    start: { x: 1.6, z: 70, heading: 0 },
    road: [rect(-EDGE, EDGE, -70, 90)],
    corners: [],
    markings: [...centreLine(-70, 90), rect(0, EDGE, BRAKE_LINE_Z - 0.25, BRAKE_LINE_Z + 0.25)],
    cars: [],
  },
};

export const carObstacles = (layout: Layout): Obb[] =>
  layout.cars.map((c) => ({ x: c.x, z: c.z, heading: c.heading, halfWidth: 0.9, halfLength: 2.18 }));

export function onRoad(layout: Layout, x: number, z: number): boolean {
  const inside = (r: Rect) => Math.abs(x - r.x) <= r.width / 2 && Math.abs(z - r.z) <= r.depth / 2;
  return (
    layout.road.some(inside) ||
    layout.corners.some((c) => inside(c.area) && Math.hypot(x - c.x, z - c.z) >= c.radius)
  );
}
