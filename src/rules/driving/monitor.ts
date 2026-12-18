/**
 * Deterministic checks of the learner's driving. It reports what happened; it does not
 * score, and it is not an examiner. Thresholds that the law does not set are marked.
 */
import {
  locateLane,
  nodeRadius,
  ROAD_HALF_WIDTH,
  ROUNDABOUT,
  stopLineAt,
  successors,
  type Lane,
  type MapNode,
} from '../../sim/world/roadNetwork';
import { movementFor } from '../../sim/traffic/paths';
import { mustYield, type Movement } from '../../sim/traffic/rightOfWay';
import { signalColor } from '../../sim/traffic/signals';
import type { Pedestrian, Traffic, Zebra } from '../../sim/traffic/traffic';
import { secondsSinceCheck, type ObservationLog } from '../../sim/observation/tracker';
import type { Indicator } from '../../sim/vehicle/indicators';
import type { VehiclePose } from '../../sim/vehicle/pose';

export const EVENT_SEVERITY = {
  redLight: 'violation',
  stopSign: 'violation',
  rightOfWay: 'violation',
  speeding: 'violation',
  speedingSerious: 'violation',
  zebra: 'violation',
  cyclist: 'violation',
  noIndicator: 'violation',
  indicatedOnEntry: 'violation',
  noShoulderCheck: 'advice',
  collisionObstacle: 'collision',
  collisionCar: 'collision',
  collisionBike: 'collision',
  collisionPedestrian: 'collision',
} as const;

export type EventType = keyof typeof EVENT_SEVERITY;

export interface DrivingEvent {
  id: number;
  type: EventType;
  /** Simulation seconds. */
  time: number;
}

/** Simulator choices, not legal tolerances. */
export const THRESHOLDS = {
  speedMarginKmh: 3,
  speedSeconds: 1,
  /** Exam-ending per the task catalogue (guideline): this far over in town, not corrected in time. */
  seriousMarginKmh: 5,
  seriousSeconds: 3,
  /** A crossing vehicle this many seconds from the junction had to be waited for. */
  gapSeconds: 3.5,
  shoulderCheckSeconds: 6,
} as const;

const HALF_LENGTH = 2.175;

export interface Snapshot {
  dt: number;
  time: number;
  player: VehiclePose & { speed: number; indicator: Indicator };
  traffic: Pick<Traffic, 'agents' | 'pedestrians' | 'pose'>;
  observations: ObservationLog;
}

interface Visit {
  node: MapNode;
  dir: { x: number; z: number };
  time: number;
  /** Crossing traffic that was close when the learner drove in. */
  others: Movement[];
  cyclistAlongside: boolean;
}

const compass = (x: number, z: number) =>
  Math.abs(x) > Math.abs(z) ? { x: Math.sign(x), z: 0 } : { x: 0, z: Math.sign(z) };

export class DrivingMonitor {
  private nextId = 1;
  private visit: Visit | null = null;
  private lane: Lane | null = null;
  private front = 0;
  private stopped = false;
  private limitKmh = 50;
  private speedingFor = 0;
  private speedingReported = false;
  private seriousFor = 0;
  private seriousReported = false;
  private lastSignal = { left: -Infinity, right: -Infinity };
  private zebraDistance = new Map<Zebra, number>();
  private lastHit = -Infinity;

  private readonly lanes: readonly Lane[];
  private readonly zebras: readonly Zebra[];

  constructor(lanes: readonly Lane[], zebras: readonly Zebra[]) {
    this.lanes = lanes;
    this.zebras = zebras;
  }

  private event(type: EventType, time: number): DrivingEvent {
    return { id: this.nextId++, type, time };
  }

  collision(kind: 'obstacle' | 'car' | 'bike' | 'pedestrian', time: number): DrivingEvent[] {
    // Pushing against the same thing is one collision, not many.
    const repeat = time - this.lastHit < 3;
    this.lastHit = time;
    const type = `collision${kind[0]!.toUpperCase()}${kind.slice(1)}` as EventType;
    return repeat ? [] : [this.event(type, time)];
  }

  update(s: Snapshot): DrivingEvent[] {
    const events: DrivingEvent[] = [];
    const { player, time } = s;
    if (player.indicator !== 'off') this.lastSignal[player.indicator] = time;
    this.checkLines(s, events);
    this.checkSpeed(s, events);
    this.checkZebras(s, events);
    this.checkJunction(s, events);
    return events;
  }

  private checkLines({ player, time }: Snapshot, events: DrivingEvent[]) {
    const lane = locateLane(this.lanes, player);
    if (!lane) return;
    const front =
      (player.x - lane.from.x) * lane.dir.x + (player.z - lane.from.z) * lane.dir.z + HALF_LENGTH;
    if (lane !== this.lane) {
      this.lane = lane;
      this.front = front;
      this.stopped = false;
    }
    const line = stopLineAt(lane);
    if (Math.abs(player.speed) < 0.3 && front > line - 6 && front < line + 0.3) this.stopped = true;
    if (this.front <= line && front > line && player.speed > 0) {
      if (lane.control === 'signal') {
        const color = signalColor(lane.dir.x === 0 ? 'northSouth' : 'eastWest', time);
        if (color === 'red' || color === 'redYellow') events.push(this.event('redLight', time));
      }
      if (lane.control === 'stop' && !this.stopped) events.push(this.event('stopSign', time));
    }
    this.front = front;
  }

  private checkSpeed({ player, time, dt }: Snapshot, events: DrivingEvent[]) {
    const road = this.lanes.find((l) => {
      const dx = player.x - l.from.x;
      const dz = player.z - l.from.z;
      const along = dx * l.dir.x + dz * l.dir.z;
      const across = -dx * l.dir.z + dz * l.dir.x;
      return along > nodeRadius(l.from) && along < l.length - nodeRadius(l.to) &&
        Math.abs(across) < ROAD_HALF_WIDTH;
    });
    // In a junction the limit of the road just left still applies.
    if (road) this.limitKmh = road.speedLimitKmh;
    const kmh = Math.abs(player.speed) * 3.6;
    this.speedingFor = kmh > this.limitKmh + THRESHOLDS.speedMarginKmh ? this.speedingFor + dt : 0;
    if (kmh <= this.limitKmh) this.speedingReported = this.seriousReported = false;
    this.seriousFor = kmh > this.limitKmh + THRESHOLDS.seriousMarginKmh ? this.seriousFor + dt : 0;
    if (this.seriousFor > THRESHOLDS.seriousSeconds && !this.seriousReported) {
      this.seriousReported = true;
      events.push(this.event('speedingSerious', time));
    }
    if (this.speedingFor > THRESHOLDS.speedSeconds && !this.speedingReported) {
      this.speedingReported = true;
      events.push(this.event('speeding', time));
    }
  }

  private checkZebras({ player, time, traffic }: Snapshot, events: DrivingEvent[]) {
    for (const zebra of this.zebras) {
      const { lane, distance } = zebra;
      const forward = -Math.sin(player.heading) * lane.dir.x - Math.cos(player.heading) * lane.dir.z;
      const along = (player.x - lane.from.x) * lane.dir.x + (player.z - lane.from.z) * lane.dir.z;
      const across = -(player.x - lane.from.x) * lane.dir.z + (player.z - lane.from.z) * lane.dir.x;
      // Distance from the front bumper to the middle of the crossing.
      const to = (distance - along) * Math.sign(forward) - HALF_LENGTH;
      const before = this.zebraDistance.get(zebra);
      this.zebraDistance.set(zebra, to);
      if (before === undefined || Math.abs(across) > ROAD_HALF_WIDTH || player.speed <= 0) continue;
      const someone = (p: Pedestrian) => p.zebra.distance === distance && p.state !== 'away';
      if (before > 2 && to <= 2 && traffic.pedestrians.some(someone)) {
        events.push(this.event('zebra', time));
      }
    }
  }

  private inside(x: number, z: number): MapNode | null {
    for (const { to: node } of this.lanes) {
      if (node.type === 'end' || node.type === 'bend') continue;
      const within =
        node.type === 'roundabout'
          ? Math.hypot(x - node.x, z - node.z) < ROUNDABOUT.outer
          : Math.abs(x - node.x) < ROAD_HALF_WIDTH && Math.abs(z - node.z) < ROAD_HALF_WIDTH;
      if (within) return node;
    }
    return null;
  }

  private checkJunction(s: Snapshot, events: DrivingEvent[]) {
    const { player } = s;
    const node = this.inside(player.x, player.z);
    if (this.visit && node !== this.visit.node) {
      this.leave(this.visit, s, events);
      this.visit = null;
    }
    if (node && !this.visit) this.visit = this.enter(node, s, events);
  }

  private enter(node: MapNode, { player, time, traffic }: Snapshot, events: DrivingEvent[]): Visit {
    const from = compass(player.x - node.x, player.z - node.z);
    const dir = { x: -from.x || 0, z: -from.z || 0 };
    const cars = traffic.agents.filter((a) => a.kind === 'car');

    if (node.type === 'roundabout') {
      if (player.indicator !== 'off') events.push(this.event('indicatedOnEntry', time));
      const angle = (p: { x: number; z: number }) => Math.atan2(-(p.z - node.z), p.x - node.x);
      const mine = angle(player);
      const cutOff = cars.some((a) => {
        const p = traffic.pose(a);
        if (Math.hypot(p.x - node.x, p.z - node.z) > 12.5) return false;
        const behind = Math.atan2(Math.sin(mine - angle(p)), Math.cos(mine - angle(p)));
        return behind > 0 && behind < 1.4;
      });
      if (cutOff) events.push(this.event('rightOfWay', time));
    }

    const others = cars.flatMap((a) => {
      if (a.lane!.to !== node) return [];
      const distance = a.path.entry - a.s - HALF_LENGTH;
      const coming = distance < 0 || (a.speed > 1 && distance / a.speed < THRESHOLDS.gapSeconds);
      return coming ? [movementFor(a.lane!, a.next!)] : [];
    });

    const cyclistAlongside = traffic.agents.some((a) => {
      if (a.kind !== 'bike' || !a.visible || a.speed < 0.5) return false;
      const p = traffic.pose(a);
      const same = -Math.sin(p.heading) * dir.x - Math.cos(p.heading) * dir.z > 0.9;
      const along = (p.x - player.x) * dir.x + (p.z - player.z) * dir.z;
      const right = -(p.x - player.x) * dir.z + (p.z - player.z) * dir.x;
      return same && along > -15 && along < 4 && right > 0 && right < 9;
    });

    return { node, dir, time, others, cyclistAlongside };
  }

  private leave(visit: Visit, s: Snapshot, events: DrivingEvent[]) {
    const { node, dir } = visit;
    const { player, time, observations } = s;
    const out = compass(player.x - node.x, player.z - node.z);
    const into = this.lanes.find((l) => l.to === node && l.dir.x === dir.x && l.dir.z === dir.z);
    const onto = this.lanes.find((l) => l.from === node && l.dir.x === out.x && l.dir.z === out.z);
    if (!into || !onto || node.type === 'roundabout') return;
    const turn = successors(this.lanes, into).find((n) => n.lane === onto)?.turn;
    if (!turn) return;

    // Signs, lights and right-before-left alike, judged once the way out is known.
    const me = movementFor(into, onto);
    if (visit.others.some((o) => mustYield(me, o))) events.push(this.event('rightOfWay', time));

    if (turn !== 'left' && turn !== 'right') return;
    if (this.lastSignal[turn] < visit.time - 3) events.push(this.event('noIndicator', time));
    if (turn === 'right' && visit.cyclistAlongside) events.push(this.event('cyclist', time));
    const age = secondsSinceCheck(
      observations,
      turn === 'left' ? 'shoulderLeft' : 'shoulderRight',
    );
    if (age === null || age > time - visit.time + THRESHOLDS.shoulderCheckSeconds) {
      events.push(this.event('noShoulderCheck', time));
    }
  }
}
