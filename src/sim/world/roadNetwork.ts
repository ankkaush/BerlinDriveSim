/**
 * The road layout as a graph: junctions, roads and the directed lanes between them.
 * Roads run parallel to the x or z axis. Rules and scenarios read the lanes; the
 * renderer and collision use the same data.
 */
import type { VehiclePose } from '../vehicle/pose';

/** A `bend` is a corner where one road simply carries on round: no junction, no rules. */
export type NodeType = 'end' | 'bend' | 'signals' | 'priority' | 'roundabout' | 'rightBeforeLeft';
export type RoadKind = 'main' | 'street' | 'zone30';
/** What a driver reaching the end of a lane has to observe. */
export type LaneControl = 'none' | 'signal' | 'priority' | 'yield' | 'stop' | 'rightBeforeLeft';
export type Turn = 'left' | 'straight' | 'right' | 'uTurn';

export interface MapNode {
  id: string;
  x: number;
  z: number;
  type: NodeType;
}

export interface MapData {
  nodes: MapNode[];
  roads: { a: string; b: string; kind: RoadKind }[];
  stopApproaches: { at: string; from: string }[];
  zebras: { a: string; b: string; distance: number }[];
  start: { a: string; b: string; distance: number };
}

export interface Lane {
  id: string;
  from: MapNode;
  to: MapNode;
  kind: RoadKind;
  speedLimitKmh: number;
  control: LaneControl;
  /** Unit direction of travel. */
  dir: { x: number; z: number };
  heading: number;
  length: number;
}

export const LANE_WIDTH = 3.25;
export const PARKING_WIDTH = 2.2;
/** Centre line to kerb; the same for every road. */
export const ROAD_HALF_WIDTH = LANE_WIDTH + PARKING_WIDTH;
export const ROUNDABOUT = { outer: 13, island: 6.5 } as const;

/** Distance from a node's centre to where its roads begin. */
export const nodeRadius = (node: MapNode) =>
  node.type === 'end' ? 0 : node.type === 'roundabout' ? 12 : ROAD_HALF_WIDTH;

/** Where a lane's stop line is, measured from its start. */
export const stopLineAt = (lane: Lane) =>
  lane.length - nodeRadius(lane.to) - (lane.control === 'signal' ? 2 : 0.4);

/** A point `along` a lane from its starting node, `right` metres right of the road's centre. */
export function pointOn(lane: Lane, along: number, right: number) {
  return {
    x: lane.from.x + lane.dir.x * along - lane.dir.z * right,
    z: lane.from.z + lane.dir.z * along + lane.dir.x * right,
  };
}

export function parseMap(data: unknown): MapData {
  const map = data as MapData;
  const ids = new Set(map.nodes.map((n) => n.id));
  if (ids.size !== map.nodes.length) throw new Error('Duplicate node id');
  const node = (id: string) => {
    const found = map.nodes.find((n) => n.id === id);
    if (!found) throw new Error(`Unknown node ${id}`);
    return found;
  };
  for (const road of map.roads) {
    const a = node(road.a);
    const b = node(road.b);
    if ((a.x === b.x) === (a.z === b.z)) throw new Error(`Road ${road.a}-${road.b} is not straight`);
  }
  return map;
}

export function buildLanes(map: MapData): Lane[] {
  const node = (id: string) => map.nodes.find((n) => n.id === id)!;
  return map.roads.flatMap(({ a, b, kind }) =>
    [
      [a, b],
      [b, a],
    ].map(([fromId, toId]) => {
      const from = node(fromId!);
      const to = node(toId!);
      const length = Math.hypot(to.x - from.x, to.z - from.z);
      const dir = { x: (to.x - from.x) / length, z: (to.z - from.z) / length };
      let control: LaneControl = 'none';
      if (to.type === 'signals') control = 'signal';
      if (to.type === 'roundabout') control = 'yield';
      if (to.type === 'rightBeforeLeft') control = 'rightBeforeLeft';
      if (to.type === 'priority') {
        const stops = map.stopApproaches.some((s) => s.at === to.id && s.from === from.id);
        control = kind === 'main' ? 'priority' : stops ? 'stop' : 'yield';
      }
      return {
        id: `${from.id}>${to.id}`,
        from,
        to,
        kind,
        speedLimitKmh: kind === 'zone30' ? 30 : 50,
        control,
        dir,
        heading: Math.atan2(-dir.x, -dir.z),
        length,
      };
    }),
  );
}

export function turnBetween(from: Lane, to: Lane): Turn {
  const cross = from.dir.x * to.dir.z - from.dir.z * to.dir.x;
  const dot = from.dir.x * to.dir.x + from.dir.z * to.dir.z;
  if (cross > 0.5) return 'right';
  if (cross < -0.5) return 'left';
  return dot > 0 ? 'straight' : 'uTurn';
}

/** Where a lane leads. Turning back is only possible at a roundabout. */
export function successors(lanes: readonly Lane[], lane: Lane): { lane: Lane; turn: Turn }[] {
  return lanes
    .filter((next) => next.from.id === lane.to.id)
    .map((next) => ({ lane: next, turn: turnBetween(lane, next) }))
    .filter(({ turn }) => turn !== 'uTurn' || lane.to.type === 'roundabout');
}

/** The lane the car is driving in, or null in a junction, parking lane or off the road. */
export function locateLane(lanes: readonly Lane[], pose: VehiclePose): Lane | null {
  const forward = { x: -Math.sin(pose.heading), z: -Math.cos(pose.heading) };
  return (
    lanes.find((lane) => {
      if (forward.x * lane.dir.x + forward.z * lane.dir.z < 0.5) return false;
      const dx = pose.x - lane.from.x;
      const dz = pose.z - lane.from.z;
      const along = dx * lane.dir.x + dz * lane.dir.z;
      const right = -dx * lane.dir.z + dz * lane.dir.x;
      return (
        along >= nodeRadius(lane.from) &&
        along <= lane.length - nodeRadius(lane.to) &&
        right >= 0 &&
        right <= LANE_WIDTH
      );
    }) ?? null
  );
}
