/** The line a road user follows: along a lane, then through the junction into the next. */
import {
  LANE_WIDTH,
  nodeRadius,
  pointOn,
  ROUNDABOUT,
  turnBetween,
  type Lane,
} from '../world/roadNetwork';
import type { VehiclePose } from '../vehicle/pose';
import type { Movement } from './rightOfWay';

type Point = { x: number; z: number };

export interface Path {
  points: Point[];
  /** Distance to each point. */
  at: number[];
  length: number;
  /** Where the junction begins. */
  entry: number;
}

/** Radius driven on the roundabout. */
export const RING_RADIUS = (ROUNDABOUT.island + ROUNDABOUT.outer) / 2;

function through(lane: Lane, next: Lane): Point[] {
  const node = lane.to;
  const start = pointOn(lane, lane.length - nodeRadius(node), LANE_WIDTH / 2);
  const end = pointOn(next, nodeRadius(node), LANE_WIDTH / 2);

  if (node.type === 'roundabout') {
    const angle = (p: Point) => Math.atan2(-(p.z - node.z), p.x - node.x);
    const from = angle(lane.from) + 0.4;
    let sweep = angle(next.to) - 0.4 - from;
    while (sweep <= 0) sweep += Math.PI * 2;
    const steps = Math.ceil((sweep * RING_RADIUS) / 1);
    const ring = Array.from({ length: steps + 1 }, (_, i) => {
      const a = from + (sweep * i) / steps;
      return { x: node.x + RING_RADIUS * Math.cos(a), z: node.z - RING_RADIUS * Math.sin(a) };
    });
    return [start, ...ring, end];
  }

  // A quadratic curve whose control point is where the two lane lines meet.
  const straight = Math.abs(lane.dir.x * next.dir.x + lane.dir.z * next.dir.z) > 0.5;
  const corner = straight
    ? { x: (start.x + end.x) / 2, z: (start.z + end.z) / 2 }
    : lane.dir.x === 0
      ? { x: start.x, z: end.z }
      : { x: end.x, z: start.z };
  return Array.from({ length: 13 }, (_, i) => {
    const t = i / 12;
    const mix = (a: number, b: number, c: number) =>
      (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c;
    return { x: mix(start.x, corner.x, end.x), z: mix(start.z, corner.z, end.z) };
  });
}

export function makePath(points: Point[], entry = Infinity): Path {
  const at = [0];
  for (let i = 1; i < points.length; i++) {
    at.push(at[i - 1]! + Math.hypot(points[i]!.x - points[i - 1]!.x, points[i]!.z - points[i - 1]!.z));
  }
  const length = at.at(-1)!;
  return { points, at, length, entry: Math.min(entry, length) };
}

export function pathFor(lane: Lane, next: Lane): Path {
  const begin = pointOn(lane, nodeRadius(lane.from), LANE_WIDTH / 2);
  const junction = through(lane, next);
  const entry = Math.hypot(junction[0]!.x - begin.x, junction[0]!.z - begin.z);
  return makePath([begin, ...junction], entry);
}

export function movementFor(lane: Lane, next: Lane): Movement {
  return {
    dir: lane.dir,
    control: lane.control,
    turn: turnBetween(lane, next),
    path: through(lane, next),
  };
}

export function poseAt(path: Path, s: number): VehiclePose {
  let i = 1;
  while (i < path.points.length - 1 && path.at[i]! < s) i++;
  const a = path.points[i - 1]!;
  const b = path.points[i]!;
  const span = path.at[i]! - path.at[i - 1]! || 1;
  const t = (s - path.at[i - 1]!) / span;
  return {
    x: a.x + (b.x - a.x) * t,
    z: a.z + (b.z - a.z) * t,
    heading: Math.atan2(-(b.x - a.x), -(b.z - a.z)),
  };
}
