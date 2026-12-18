/**
 * Cars, cyclists and pedestrians. Deterministic: the same player inputs give the same
 * traffic. Drivers here are cautious rule followers, not a model of real behaviour.
 */
import { overlaps, type Obb } from '../world/collision';
import {
  LANE_WIDTH,
  locateLane,
  nodeRadius,
  pointOn,
  ROAD_HALF_WIDTH,
  successors,
  type Lane,
  type MapNode,
} from '../world/roadNetwork';
import type { VehiclePose } from '../vehicle/pose';
import { movementFor, makePath, pathFor, poseAt, type Path } from './paths';
import { mustYield, pathsConflict, type Movement } from './rightOfWay';
import { signalColor } from './signals';

export type AgentKind = 'car' | 'bike';

export interface Agent {
  id: number;
  kind: AgentKind;
  /** Cars only. */
  lane: Lane | null;
  next: Lane | null;
  path: Path;
  s: number;
  speed: number;
  /** Seconds spent waiting at a junction. */
  waited: number;
  /** Has been let into the junction ahead. */
  cleared: boolean;
  /** Has come to a full stop at a STOP line. */
  stopped: boolean;
  visible: boolean;
  color: string;
}

export interface Zebra {
  lane: Lane;
  /** Distance along the lane. */
  distance: number;
}

export interface Pedestrian {
  zebra: Zebra;
  state: 'away' | 'waiting' | 'crossing';
  /** Metres right of the road centre, seen along the zebra's lane. */
  offset: number;
  side: 1 | -1;
  timer: number;
}

export interface Player extends VehiclePose {
  speed: number;
  /** Set only by the self-driving demo: the junction it is taking and which way. */
  claim?: { node: MapNode; movement: Movement } | undefined;
}

export const SIZES = {
  car: { halfWidth: 0.9, halfLength: 2.18 },
  bike: { halfWidth: 0.3, halfLength: 0.9 },
  pedestrian: { halfWidth: 0.3, halfLength: 0.3 },
} as const;

/** Where cyclists ride, right of the road centre. */
export const CYCLE_OFFSET = ROAD_HALF_WIDTH + 1.25;
const WALK_SPEED = 1.4;
const WALK_EDGE = ROAD_HALF_WIDTH + 0.6;
const CAR_COLORS = ['#b8432f', '#e0e0dc', '#3b6b4f', '#c99a2e', '#4a4f57', '#7a4a86', '#2a7a8c'];

export interface TrafficSetup {
  lanes: readonly Lane[];
  zebras: readonly Zebra[];
  cars: readonly { lane: string; s: number }[];
  cycleRoutes: readonly { from: { x: number; z: number }; to: { x: number; z: number }; s: number }[];
  /** Where each signal-controlled cycle route has to stop, as distance along it. */
  cycleStops: readonly number[];
}

export class Traffic {
  agents: Agent[] = [];
  pedestrians: Pedestrian[] = [];
  private seed = 1;
  private readonly setup: TrafficSetup;

  constructor(setup: TrafficSetup) {
    this.setup = setup;
    this.reset();
  }

  private random() {
    this.seed = (this.seed * 48271) % 2147483647;
    return this.seed / 2147483647;
  }

  /** A way on that does not end in a dead end. */
  private choose(lane: Lane): Lane {
    const options = successors(this.setup.lanes, lane).filter(
      (o) => o.lane.to.type !== 'end' && o.turn !== 'uTurn',
    );
    return options[Math.floor(this.random() * options.length)]!.lane;
  }

  reset() {
    this.seed = 1;
    const base = { speed: 0, waited: 0, cleared: false, stopped: false, visible: true };
    const cars: Agent[] = this.setup.cars.map(({ lane: id, s }, i) => {
      const lane = this.setup.lanes.find((l) => l.id === id)!;
      const next = this.choose(lane);
      const path = pathFor(lane, next);
      const color = CAR_COLORS[i % CAR_COLORS.length]!;
      return { ...base, id: i, kind: 'car', lane, next, path, s, color };
    });
    const bikes: Agent[] = this.setup.cycleRoutes.map((route, i) => ({
      ...base,
      id: cars.length + i,
      kind: 'bike',
      lane: null,
      next: null,
      path: makePath([route.from, route.to]),
      s: route.s,
      color: CAR_COLORS[(i + 3) % CAR_COLORS.length]!,
    }));
    this.agents = [...cars, ...bikes];
    this.pedestrians = this.setup.zebras.map((zebra) => ({
      zebra,
      state: 'away',
      offset: WALK_EDGE,
      side: 1,
      timer: 0,
    }));
  }

  pose(agent: Agent): VehiclePose {
    return poseAt(agent.path, agent.s);
  }

  box(agent: Agent, s = agent.s): Obb {
    return { ...poseAt(agent.path, s), ...SIZES[agent.kind] };
  }

  pedestrianPosition(p: Pedestrian) {
    const { lane, distance } = p.zebra;
    return {
      x: lane.from.x + lane.dir.x * distance - lane.dir.z * p.offset,
      z: lane.from.z + lane.dir.z * distance + lane.dir.x * p.offset,
    };
  }

  private pedestrianBox(p: Pedestrian): Obb {
    return { ...this.pedestrianPosition(p), heading: 0, ...SIZES.pedestrian };
  }

  /** Everything the player can run into. */
  bodies(): { kind: AgentKind | 'pedestrian'; box: Obb }[] {
    return [
      ...this.agents.filter((a) => a.visible).map((a) => ({ kind: a.kind, box: this.box(a) })),
      ...this.pedestrians
        .filter((p) => p.state !== 'away')
        .map((p) => ({ kind: 'pedestrian' as const, box: this.pedestrianBox(p) })),
    ];
  }

  step(dt: number, time: number, player: Player, playerBox: Obb) {
    for (const p of this.pedestrians) this.walk(p, dt, player, playerBox);
    for (const a of this.agents) this.drive(a, dt, time, player, playerBox);
  }

  private walk(p: Pedestrian, dt: number, player: Player, playerBox: Obb) {
    const { lane, distance } = p.zebra;
    const centre = this.pedestrianPosition({ ...p, offset: 0 });
    p.timer += dt;
    if (p.state === 'away') {
      // Someone turns up as the learner approaches, after a pause since the last one.
      const near = Math.hypot(player.x - centre.x, player.z - centre.z);
      if (p.timer > 8 && near < 45 && near > 14) {
        p.state = 'waiting';
        p.side = p.side === 1 ? -1 : 1;
        p.offset = p.side * WALK_EDGE;
        p.timer = 0;
      }
      return;
    }
    if (p.state === 'waiting') {
      const approaching = [
        { x: player.x, z: player.z, heading: player.heading, speed: player.speed },
        ...this.agents
          .filter((a) => a.visible && a.kind === 'car')
          .map((a) => ({ ...this.pose(a), speed: a.speed })),
      ].some((v) => {
        const along = (v.x - lane.from.x) * lane.dir.x + (v.z - lane.from.z) * lane.dir.z;
        const across = -(v.x - lane.from.x) * lane.dir.z + (v.z - lane.from.z) * lane.dir.x;
        const forward = -Math.sin(v.heading) * lane.dir.x - Math.cos(v.heading) * lane.dir.z;
        const ahead = (distance - along) * Math.sign(forward);
        // Too close to stop: the pedestrian waits.
        return Math.abs(across) < ROAD_HALF_WIDTH && Math.abs(v.speed) > 1.5 && ahead > 0 &&
          ahead < Math.abs(v.speed) * 1.8 + 4;
      });
      if (p.timer > 1.5 && !approaching) p.state = 'crossing';
      return;
    }
    const offset = p.offset - p.side * WALK_SPEED * dt;
    if (overlaps(this.pedestrianBox({ ...p, offset }), playerBox)) return;
    p.offset = offset;
    if (p.offset * p.side <= -WALK_EDGE) {
      p.state = 'away';
      p.timer = 0;
    }
  }

  private drive(a: Agent, dt: number, time: number, player: Player, playerBox: Obb) {
    const size = SIZES[a.kind];
    const front = a.s + size.halfLength;
    let cruise = a.kind === 'bike' ? 4.5 : ((a.lane!.speedLimitKmh / 3.6) * 0.85);
    let gap = Infinity;

    if (a.kind === 'car') {
      if (front > a.path.entry - 8) cruise = Math.min(cruise, 4.5);
      gap = Math.min(gap, this.junctionGap(a, front, time, player));
    } else {
      const index = a.id - this.setup.cars.length;
      const line = this.setup.cycleStops[index]!;
      const color = signalColor('northSouth', time);
      if (front <= line + 0.5 && (color === 'red' || color === 'redYellow')) gap = line - front;
    }
    gap = Math.min(gap, this.crossingGap(a, front), this.obstacleGap(a, front, playerBox));

    const limit = gap === Infinity ? cruise : Math.min(cruise, Math.sqrt(2 * 2.5 * Math.max(0, gap)));
    a.speed = limit > a.speed ? Math.min(limit, a.speed + 1.8 * dt) : Math.max(limit, a.speed - 7 * dt);
    if (a.speed < 0.05 && limit < 0.05) a.speed = 0;

    const s = a.s + a.speed * dt;
    // Never move into the player, whatever the plan says.
    if (a.visible && overlaps(this.box(a, s), playerBox)) {
      a.speed = 0;
      return;
    }
    a.s = s;
    if (a.s < a.path.length) return;

    if (a.kind === 'bike') {
      // Cyclists start again from the beginning, out of the player's sight.
      const start = a.path.points[0]!;
      a.visible = Math.hypot(player.x - start.x, player.z - start.z) > 45;
      a.s = a.visible ? 0 : a.path.length;
      return;
    }
    a.s -= a.path.length;
    a.lane = a.next!;
    a.next = this.choose(a.lane);
    a.path = pathFor(a.lane, a.next);
    a.cleared = false;
    a.stopped = false;
    a.waited = 0;
  }

  /** Room left before the stop line, or unlimited once it may go. */
  private junctionGap(a: Agent, front: number, time: number, player: Player): number {
    const lane = a.lane!;
    const node = lane.to;
    if (node.type === 'bend') return Infinity;
    const line = a.path.entry - (lane.control === 'signal' ? 2 : 0.4);
    const gap = line - front;
    if (lane.control === 'signal') {
      const color = signalColor(lane.dir.x === 0 ? 'northSouth' : 'eastWest', time);
      // Amber: carry on only if stopping would take hard braking.
      const stop = color === 'red' || color === 'redYellow' || (color === 'yellow' && gap > (a.speed * a.speed) / 6);
      if (stop && gap > -0.5) {
        a.cleared = false;
        return gap;
      }
    }
    if (a.cleared || gap > 6) return a.cleared ? Infinity : gap > 6 ? gap : Infinity;
    if (lane.control === 'stop' && !a.stopped) {
      if (a.speed > 0 || gap > 0.6) return gap;
      a.stopped = true;
    }
    a.waited += 1 / 120;
    if (this.mayEnter(a, node, time, player)) {
      a.cleared = true;
      return Infinity;
    }
    return gap;
  }

  private mayEnter(a: Agent, node: MapNode, time: number, player: Player): boolean {
    const me = movementFor(a.lane!, a.next!);
    if (node.type === 'roundabout') {
      const angle = (p: { x: number; z: number }) => Math.atan2(-(p.z - node.z), p.x - node.x);
      const mine = angle(a.lane!.from);
      const circling = [player, ...this.agents.filter((o) => o !== a && o.kind === 'car').map((o) => this.pose(o))];
      return !circling.some((p) => {
        const radius = Math.hypot(p.x - node.x, p.z - node.z);
        if (radius > 12.5) return false;
        // Angle still to travel before reaching our entry.
        const behind = Math.atan2(Math.sin(mine - angle(p)), Math.cos(mine - angle(p)));
        return behind > -0.5 && behind < 2;
      });
    }

    const others: { movement: Movement; inside: boolean }[] = [];
    for (const o of this.agents) {
      if (o === a || o.kind !== 'car' || o.lane!.to !== node) continue;
      const inside = o.s + SIZES.car.halfLength > o.path.entry + 0.5;
      const distance = o.path.entry - o.s - SIZES.car.halfLength;
      const red = o.lane!.control === 'signal' && signalColor(o.lane!.dir.x === 0 ? 'northSouth' : 'eastWest', time) === 'red';
      if (inside || (!red && distance < Math.max(6, o.speed * 3))) {
        others.push({ movement: movementFor(o.lane!, o.next!), inside });
      }
    }
    if (player.claim?.node === node) {
      others.push({ movement: player.claim.movement, inside: true });
    } else {
      const theirs = this.playerMovement(node, player);
      if (theirs) others.push({ movement: theirs, inside: false });
    }

    const occupied = others.some((o) => o.inside && pathsConflict(me, o.movement));
    if (occupied) return false;
    // If everyone waits for everyone, the longest waiter eventually goes.
    return a.waited > 6 || !others.some((o) => mustYield(me, o.movement));
  }

  /** The player is assumed to be going straight on. */
  private playerMovement(node: MapNode, player: Player): Movement | null {
    const probe = locateLane(this.setup.lanes, player);
    if (!probe || probe.to !== node || Math.abs(player.speed) < 0.5) return null;
    const along = (player.x - probe.from.x) * probe.dir.x + (player.z - probe.from.z) * probe.dir.z;
    if (probe.length - nodeRadius(node) - along > Math.max(10, player.speed * 3)) return null;
    const straight = successors(this.setup.lanes, probe).find((s) => s.turn === 'straight');
    return straight ? movementFor(probe, straight.lane) : null;
  }

  private crossingGap(a: Agent, front: number): number {
    let gap = Infinity;
    for (const p of this.pedestrians) {
      if (p.state === 'away') continue;
      const centre = this.pedestrianPosition({ ...p, offset: a.kind === 'bike' ? p.offset : 0 });
      for (let d = 1; d < 30; d += 1) {
        const at = poseAt(a.path, front + d);
        const dir = p.zebra.lane.dir;
        const along = Math.abs((at.x - centre.x) * dir.x + (at.z - centre.z) * dir.z);
        const across = Math.abs((at.x - centre.x) * dir.z - (at.z - centre.z) * dir.x);
        if (along < 2.5 && across < (a.kind === 'bike' ? 2.5 : ROAD_HALF_WIDTH)) {
          gap = Math.min(gap, d - 0.5);
          break;
        }
      }
    }
    return gap;
  }

  /** Room to whatever is in the way ahead. */
  private obstacleGap(a: Agent, front: number, playerBox: Obb): number {
    const look = Math.min(30, (a.speed * a.speed) / 5 + 7);
    const here = poseAt(a.path, a.s);
    const nearby = [
      playerBox,
      ...this.agents.filter((o) => o !== a && o.visible && o.kind === a.kind).map((o) => this.box(o)),
    ].filter((b) => Math.hypot(b.x - here.x, b.z - here.z) < look + 8);
    if (nearby.length === 0) return Infinity;
    const halfWidth = SIZES[a.kind].halfWidth;
    for (let d = 0.5; d < look; d += 0.8) {
      // Past the end of the path, carry on along the next lane: someone may be queueing there.
      const beyond = front + d - a.path.length;
      if (beyond > 0 && !a.next) break;
      const at =
        beyond > 0
          ? {
              ...pointOn(a.next!, nodeRadius(a.next!.from) + beyond, LANE_WIDTH / 2),
              heading: a.next!.heading,
            }
          : poseAt(a.path, front + d);
      const probe: Obb = { ...at, halfWidth, halfLength: 0.4 };
      if (nearby.some((b) => overlaps(probe, b))) return d - 1.5;
    }
    return Infinity;
  }
}
