/**
 * The practice district, generated from district.json: everything drawn and
 * everything solid comes from here. Metres; +x is east, -z is north.
 * Widths, marking sizes and spacings are plausible values, not taken from the
 * German road design guidelines.
 */
import { overlaps, type Obb } from '../../sim/world/collision';
import {
  buildLanes,
  LANE_WIDTH,
  nodeRadius,
  parseMap,
  PARKING_WIDTH,
  pointOn,
  ROAD_HALF_WIDTH,
  ROUNDABOUT,
  stopLineAt,
  type Lane,
  type MapNode,
} from '../../sim/world/roadNetwork';
import type { SignalGroup } from '../../sim/traffic/signals';
import data from './district.json';

export const DIMENSIONS = {
  cycleWidth: 1.6,
  markingWidth: 0.12,
  dashLength: 3,
  dashGap: 6,
  stopLineWidth: 0.5,
  buildingDepth: 10,
  zebraLength: 4,
} as const;

/** Centre line to house fronts. */
export const BUILDING_LINE = ROAD_HALF_WIDTH + DIMENSIONS.cycleWidth + 4;
const PARKING_X = ROAD_HALF_WIDTH - PARKING_WIDTH / 2;
const SIGN_X = ROAD_HALF_WIDTH + 0.45;
const LAMP_X = ROAD_HALF_WIDTH + DIMENSIONS.cycleWidth + 0.4;

export type SignCode = '205' | '206' | '215' | '274.1' | '274.2' | '306' | '350';
export type Surface = 'marking' | 'cycle' | 'kerb';

export interface Rect {
  x: number;
  z: number;
  width: number;
  depth: number;
}
export interface Sign {
  /** Plates on one post, top first. */
  codes: SignCode[];
  x: number;
  z: number;
  /** Travel direction of the drivers it faces. */
  heading: number;
}
export interface SignalHead {
  x: number;
  z: number;
  heading: number;
  group: SignalGroup;
}
export interface Building extends Rect {
  height: number;
  color: string;
  /** Unit vector from the house towards its street. */
  front: { x: number; z: number };
}
export interface ParkedCar {
  x: number;
  z: number;
  heading: number;
  color: string;
}
export type FurnitureKind = 'column' | 'cabinet' | 'stands';
export interface Furniture {
  kind: FurnitureKind;
  x: number;
  z: number;
  /** Along the street it stands on. */
  heading: number;
}
export interface Point {
  x: number;
  z: number;
}

const CAR_COLORS = ['#2f3b4c', '#8b1e1e', '#d8d8d4', '#1d1f22', '#5b6b73', '#2d5a78'];
const FACADES = ['#d9cdb4', '#c7a98b', '#e3ded3', '#b9b4aa', '#a9665a', '#cfd3cc', '#d8b978'];

/** Half extents of each solid object, across the pavement and along the street. */
export const FURNITURE_SIZE: Record<FurnitureKind, { halfWidth: number; halfLength: number }> = {
  column: { halfWidth: 0.55, halfLength: 0.55 },
  cabinet: { halfWidth: 0.22, halfLength: 0.65 },
  stands: { halfWidth: 0.45, halfLength: 1.05 },
};
/** Centre line to the strip for street furniture, leaving the pavement behind it clear. */
export const FURNITURE_X = 7.6;

/**
 * Around the first junction, placed by hand: which arm (the road from A towards this node),
 * how far from the junction, which side as seen going away from it, and what. The other
 * roads are filled by `moreFurniture`.
 */
const FURNITURE: readonly (readonly [arm: string, along: number, side: 1 | -1, kind: FurnitureKind])[] = [
  ['S', 16, 1, 'column'],
  ['S', 25, -1, 'stands'],
  ['S', 38, 1, 'cabinet'],
  ['S', 57, -1, 'stands'],
  ['B', 17, -1, 'stands'],
  ['B', 26, 1, 'cabinet'],
  ['B', 39, -1, 'column'],
  ['WA', 24, -1, 'stands'],
  ['WA', 41, 1, 'cabinet'],
  ['D', 22, 1, 'stands'],
  ['D', 36, -1, 'cabinet'],
];

/** What stands along the other roads, in turn. Columns belong to the main street. */
const ALONG_MAIN: readonly FurnitureKind[] = ['stands', 'cabinet', 'column', 'cabinet', 'stands'];
const ALONG_SIDE: readonly FurnitureKind[] = ['cabinet', 'stands', 'stands'];
const FURNITURE_EVERY = { main: 24, street: 34, zone30: 30 } as const;
/** Free pavement left at each end of a road, so that nobody is hidden on the way into a junction. */
const clearOfNode = (node: MapNode) => (node.type === 'roundabout' ? 24 : 14);

/**
 * Furniture for every road but the four at the first junction. A place is skipped if
 * anything solid is already within a metre of it along the street.
 */
function moreFurniture(solid: readonly Obb[]): Furniture[] {
  const found: Furniture[] = [];
  let main = 0;
  let side = 0;
  for (const road of map.roads) {
    if (road.a === 'A' || road.b === 'A') continue;
    const l = lane(road.a, road.b);
    const to = l.length - clearOfNode(l.to);
    for (let at = clearOfNode(l.from) + 3, i = 0; at < to; at += FURNITURE_EVERY[road.kind], i++) {
      const kind =
        road.kind === 'main'
          ? ALONG_MAIN[main % ALONG_MAIN.length]!
          : ALONG_SIDE[side % ALONG_SIDE.length]!;
      const item = { kind, ...pointOn(l, at, (i % 2 === 0 ? 1 : -1) * FURNITURE_X), heading: l.heading };
      const size = FURNITURE_SIZE[kind];
      const room: Obb = { ...item, halfWidth: size.halfWidth, halfLength: size.halfLength + 1 };
      if (solid.some((o) => overlaps(room, o))) continue;
      found.push(item);
      if (road.kind === 'main') main++;
      else side++;
    }
  }
  return found;
}

/** Small seeded generator so the district is identical on every run. */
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

export const map = parseMap(data);
export const lanes = buildLanes(map);
const lane = (from: string, to: string) => lanes.find((l) => l.id === `${from}>${to}`)!;

const startLane = lane(map.start.a, map.start.b);
export const START_POSE = {
  ...pointOn(startLane, map.start.distance, LANE_WIDTH / 2),
  heading: startLane.heading,
};

/** A rectangle running along a lane, given as distances along and right of the road centre. */
function strip(l: Lane, from: number, to: number, right: number, width: number): Rect {
  const centre = pointOn(l, (from + to) / 2, right);
  const length = to - from;
  const alongX = l.dir.x !== 0;
  return { ...centre, width: alongX ? length : width, depth: alongX ? width : length };
}

export function buildDistrict(seed = 7) {
  const random = seeded(seed);
  const asphalt: Rect[] = [];
  const surfaces: Record<Surface, Rect[]> = { marking: [], cycle: [], kerb: [] };
  const signs: Sign[] = [];
  const signals: SignalHead[] = [];
  const buildings: Building[] = [];
  const parkedCars: ParkedCar[] = [];
  const trees: Point[] = [];
  const lamps: (Point & { heading: number })[] = [];
  const barriers: Rect[] = [];

  const house = (rect: Rect, front: Point) =>
    buildings.push({
      ...rect,
      front,
      height: 9.6 + Math.floor(random() * 3) * 3.2,
      color: pick(random, FACADES),
    });

  /** A row of houses along one side of a lane. */
  const row = (l: Lane, from: number, to: number, side: 1 | -1) => {
    let at = from;
    while (to - at > 0.5) {
      let length = 10 + random() * 9;
      if (to - at - length < 8) length = to - at;
      const depth = DIMENSIONS.buildingDepth;
      house(strip(l, at, at + length, side * (BUILDING_LINE + depth / 2), depth), {
        x: side * l.dir.z,
        z: -side * l.dir.x,
      });
      at += length;
    }
  };

  const zebras = map.zebras.map((z) => ({ lane: lane(z.a, z.b), distance: z.distance }));

  // One pass per road, using the lane that runs from a to b.
  for (const { a, b, kind } of map.roads) {
    const l = lane(a, b);
    const from = nodeRadius(l.from);
    const to = l.length - nodeRadius(l.to);
    asphalt.push(strip(l, 0, l.length, 0, ROAD_HALF_WIDTH * 2));

    const zebra = zebras.find((z) => z.lane === l);
    const nearZebra = (at: number, margin: number) =>
      zebra !== undefined && Math.abs(at - zebra.distance) < DIMENSIONS.zebraLength / 2 + margin;

    for (const side of [1, -1] as const) {
      surfaces.kerb.push(strip(l, from, to, side * ROAD_HALF_WIDTH, 0.16));
      if (kind === 'main') {
        const cycleX = ROAD_HALF_WIDTH + DIMENSIONS.cycleWidth / 2;
        surfaces.cycle.push(strip(l, from, to, side * cycleX, DIMENSIONS.cycleWidth));
        surfaces.marking.push(strip(l, from, to, side * LANE_WIDTH, DIMENSIONS.markingWidth));
      }
      // Parking and trees, keeping clear of junctions (StVO §12(3)) and the crossing.
      const clear = kind === 'main' ? 8 : 6;
      for (let at = from + clear + 2.2; at < to - clear - 2.2; at += 6.2) {
        if (nearZebra(at, 8)) continue;
        const spot = pointOn(l, at, side * PARKING_X);
        const roll = random();
        if (roll < 0.45) {
          const heading = side === 1 ? l.heading : l.heading + Math.PI;
          parkedCars.push({ ...spot, heading, color: pick(random, CAR_COLORS) });
        } else if (roll < 0.62) trees.push(spot);
      }
    }

    if (kind !== 'zone30') {
      const { dashLength, dashGap, markingWidth } = DIMENSIONS;
      for (let at = from + 1; at + dashLength < to; at += dashLength + dashGap) {
        if (nearZebra(at + dashLength / 2, 2)) continue;
        surfaces.marking.push(strip(l, at, at + dashLength, 0, markingWidth));
      }
    }

    // Measured from the node at a bend, so that lamps stay where they were.
    for (let at = (l.from.type === 'bend' ? 0 : from) + 14, i = 0; at < to - 6; at += 32, i++) {
      const side = i % 2 === 0 ? 1 : -1;
      lamps.push({
        ...pointOn(l, at, side * LAMP_X),
        heading: side === 1 ? l.heading : l.heading + Math.PI,
      });
    }

    // North-south rows own the corner plots; east-west rows stop short of them.
    const inset = l.dir.x === 0 ? BUILDING_LINE : BUILDING_LINE + DIMENSIONS.buildingDepth;
    for (const side of [1, -1] as const) {
      row(l, l.from.type === 'end' ? 0 : inset, l.length - (l.to.type === 'end' ? 0 : inset), side);
    }
  }

  // Zebra crossings: stripes parallel to the road, with sign 350 on both sides.
  for (const z of zebras) {
    const half = DIMENSIONS.zebraLength / 2;
    for (let right = -ROAD_HALF_WIDTH + 0.5; right <= ROAD_HALF_WIDTH - 0.5; right += 1) {
      surfaces.marking.push(strip(z.lane, z.distance - half, z.distance + half, right, 0.5));
    }
    const back = lane(z.lane.to.id, z.lane.from.id);
    for (const [l, at] of [
      [z.lane, z.distance],
      [back, z.lane.length - z.distance],
    ] as const) {
      signs.push({ codes: ['350'], ...pointOn(l, at - half - 0.3, SIGN_X), heading: l.heading });
    }
  }

  // Whatever a driver approaching a node meets.
  for (const l of lanes) {
    if (l.to.type === 'end') continue;
    const edge = l.length - nodeRadius(l.to);
    const line = stopLineAt(l);
    const post = (codes: SignCode[], at: number) =>
      signs.push({ codes, ...pointOn(l, at, SIGN_X), heading: l.heading });
    const across = (width: number, at: number) =>
      surfaces.marking.push(strip(l, at - width, at, LANE_WIDTH / 2, LANE_WIDTH));

    if (l.to.type === 'signals') {
      across(DIMENSIONS.stopLineWidth, line);
      const group: SignalGroup = l.dir.x === 0 ? 'northSouth' : 'eastWest';
      // At the stop line, and repeated beyond the junction so it stays in view.
      for (const at of [line, l.length + ROAD_HALF_WIDTH + 1]) {
        signals.push({ ...pointOn(l, at, SIGN_X + 0.35), heading: l.heading, group });
      }
      // Signs that apply if the lights are off.
      post([l.kind === 'main' ? '306' : '205'], line - 4);
    } else if (l.control === 'priority') {
      post(['306'], line - 4);
    } else if (l.control === 'stop') {
      across(DIMENSIONS.stopLineWidth, line);
      post(['206'], edge - 0.8);
    } else if (l.control === 'yield') {
      // Wait line (341): broad dashes.
      for (let right = 0.25; right < LANE_WIDTH - 0.3; right += 1) {
        surfaces.marking.push(strip(l, edge - 0.9, edge - 0.4, right + 0.25, 0.5));
      }
      post(l.to.type === 'roundabout' ? ['205', '215'] : ['205'], edge - 1.2);
    }
  }

  // Entry to and exit from the 30 zone, where a zone road leaves a faster junction.
  for (const l of lanes) {
    if (l.kind !== 'zone30') continue;
    const faster = map.roads.some(
      (r) => r.kind !== 'zone30' && (r.a === l.from.id || r.b === l.from.id),
    );
    if (!faster) continue;
    const at = nodeRadius(l.from) + 9;
    signs.push({ codes: ['274.1'], ...pointOn(l, at, SIGN_X), heading: l.heading });
    const back = lane(l.to.id, l.from.id);
    signs.push({ codes: ['274.2'], ...pointOn(back, back.length - at, SIGN_X), heading: back.heading });
  }

  for (const node of map.nodes) {
    if (node.type === 'end') {
      const l = lanes.find((x) => x.to.id === node.id)!;
      barriers.push(strip(l, l.length - 0.6, l.length, 0, ROAD_HALF_WIDTH * 2));
      // The house that closes the view.
      house(strip(l, l.length, l.length + 10, 0, BUILDING_LINE * 2 + 20), {
        x: -l.dir.x,
        z: -l.dir.z,
      });
      continue;
    }
    if (node.type !== 'roundabout') asphalt.push(square(node, ROAD_HALF_WIDTH * 2));
    // A junction side without a road gets a kerb and houses across it.
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const hasRoad = lanes.some((l) => l.from === node && l.dir.x === dx && l.dir.z === dz);
      if (hasRoad) continue;
      const across = dx !== 0 ? 'depth' : 'width';
      const at = (distance: number, size: number, thickness: number): Rect => ({
        x: node.x + dx * distance,
        z: node.z + dz * distance,
        width: across === 'width' ? size : thickness,
        depth: across === 'depth' ? size : thickness,
      });
      surfaces.kerb.push(at(ROAD_HALF_WIDTH, ROAD_HALF_WIDTH * 2, 0.16));
      house(
        at(
          BUILDING_LINE + DIMENSIONS.buildingDepth / 2,
          // East-west rows leave the corners to the north-south houses, so reach across them.
          dx !== 0 ? BUILDING_LINE * 2 : (BUILDING_LINE + DIMENSIONS.buildingDepth) * 2,
          DIMENSIONS.buildingDepth,
        ),
        { x: -dx, z: -dz },
      );
    }
  }

  const roundabouts: Point[] = map.nodes.filter((n) => n.type === 'roundabout');
  const furniture: Furniture[] = FURNITURE.map(([arm, along, side, kind]) => {
    const l = lane('A', arm);
    return { kind, ...pointOn(l, along, side * FURNITURE_X), heading: l.heading };
  });

  const district = {
    furniture,
    asphalt,
    surfaces,
    signs,
    signals,
    buildings,
    parkedCars,
    trees,
    lamps,
    barriers,
    roundabouts,
  };
  district.furniture.push(...moreFurniture(districtObstacles(district)));
  return district;
}

function square(node: MapNode, size: number): Rect {
  return { x: node.x, z: node.z, width: size, depth: size };
}

export type District = ReturnType<typeof buildDistrict>;

export function districtObstacles(d: District): Obb[] {
  const box = (x: number, z: number, halfWidth: number, halfLength: number, heading = 0): Obb => ({
    x,
    z,
    halfWidth,
    halfLength,
    heading,
  });
  const fromRect = (r: Rect) => box(r.x, r.z, r.width / 2, r.depth / 2);
  return [
    ...d.buildings.map(fromRect),
    ...d.barriers.map(fromRect),
    ...d.parkedCars.map((c) => box(c.x, c.z, 0.92, 2.18, c.heading)),
    ...d.trees.map((t) => box(t.x, t.z, 0.18, 0.18)),
    ...d.lamps.map((l) => box(l.x, l.z, 0.1, 0.1)),
    ...[...d.signs, ...d.signals].map((s) => box(s.x, s.z, 0.06, 0.06)),
    // The central island may not be driven over (Anlage 2, sign 215). Four turned squares
    // whose corners lie on its edge make a circle to within 2 %.
    ...d.roundabouts.flatMap((r) =>
      [0, 1, 2, 3].map((i) => {
        const half = ROUNDABOUT.island / Math.SQRT2;
        return box(r.x, r.z, half, half, (i * Math.PI) / 8);
      }),
    ),
    // Last, so that the rest of the list stays as it was.
    ...d.furniture.map((f) => {
      const size = FURNITURE_SIZE[f.kind];
      return box(f.x, f.z, size.halfWidth, size.halfLength, f.heading);
    }),
  ];
}
