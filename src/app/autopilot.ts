/**
 * Drives the car by itself along a route, for showing the district to others. It follows
 * the lane lines, obeys lights and signs and waits for other road users. It is a demo
 * driver, not a model of how an examiner wants it done. No React and no Three.js.
 */
import { makePath, movementFor, pathFor, poseAt, type Path } from '../sim/traffic/paths';
import { pathsConflict, type Movement } from '../sim/traffic/rightOfWay';
import { signalColor } from '../sim/traffic/signals';
import { SIZES, type Traffic } from '../sim/traffic/traffic';
import type { VehicleParams } from '../sim/vehicle/params';
import type { VehicleState } from '../sim/vehicle/vehicle';
import { overlaps, type Obb } from '../sim/world/collision';
import { LANE_WIDTH, nodeRadius, pointOn, turnBetween, type Lane, type Turn } from '../sim/world/roadNetwork';

/** How much of the last road is driven before stopping. */
const LAST_ROAD = 45;
const SAMPLE = 0.5;

interface Junction {
  lane: Lane;
  turn: Turn;
  movement: Movement;
  /** Distances along the whole route: where the car's middle stops, and where it has left. */
  stopAt: number;
  exitAt: number;
  committed: boolean;
  stopped: boolean;
}

export class Autopilot {
  private readonly path: Path;
  private readonly junctions: Junction[] = [];
  private readonly limit: number[] = [];
  private readonly halfLength: number;
  private readonly halfWidth: number;
  private s: number;
  private speed = 0;
  private waited = 0;
  private head = 0;
  private readonly params: VehicleParams;
  private readonly traffic: Traffic;
  /** Where the head would be turned, degrees; positive is left. */
  lookYaw = 0;
  done = false;
  running = false;

  constructor(params: VehicleParams, traffic: Traffic, route: readonly Lane[], startDistance: number) {
    this.params = params;
    this.traffic = traffic;
    this.halfLength = params.length / 2;
    this.halfWidth = params.width / 2;

    const points: { x: number; z: number }[] = [];
    let length = 0;
    const add = (more: readonly { x: number; z: number }[]) => {
      for (const p of more) {
        const last = points.at(-1);
        if (last) length += Math.hypot(p.x - last.x, p.z - last.z);
        points.push(p);
      }
    };
    const speeds: { until: number; speed: number }[] = [];
    route.slice(0, -1).forEach((lane, i) => {
      const next = route[i + 1]!;
      const piece = pathFor(lane, next);
      const from = length + (points.length ? Math.hypot(piece.points[0]!.x - points.at(-1)!.x, piece.points[0]!.z - points.at(-1)!.z) : 0);
      add(piece.points);
      speeds.push({ until: length, speed: (Math.min(lane.speedLimitKmh, next.speedLimitKmh) / 3.6) * 0.85 });
      if (lane.to.type === 'bend') return;
      this.junctions.push({
        lane,
        turn: turnBetween(lane, next),
        movement: movementFor(lane, next),
        stopAt: from + piece.entry - (lane.control === 'signal' ? 2 : 0.4) - this.halfLength,
        exitAt: length,
        committed: false,
        stopped: false,
      });
    });
    const last = route.at(-1)!;
    add([pointOn(last, nodeRadius(last.from) + LAST_ROAD, LANE_WIDTH / 2)]);
    speeds.push({ until: length, speed: (last.speedLimitKmh / 3.6) * 0.85 });
    this.path = makePath(points);
    this.s = startDistance - nodeRadius(route[0]!.from);

    // The fastest the car may go at each point: the limit, slower in curves, and slowing in time.
    const count = Math.ceil(this.path.length / SAMPLE) + 1;
    for (let i = 0, k = 0; i < count; i++) {
      const at = Math.min(i * SAMPLE, this.path.length);
      while (k < speeds.length - 1 && speeds[k]!.until < at) k++;
      const bend = Math.abs(this.curvature(at));
      this.limit.push(Math.min(speeds[k]!.speed, bend > 0.001 ? Math.sqrt(1.8 / bend) : Infinity));
    }
    this.limit[count - 1] = 0;
    for (let i = count - 2; i >= 0; i--) {
      this.limit[i] = Math.min(this.limit[i]!, Math.sqrt(this.limit[i + 1]! ** 2 + 2 * 1.8 * SAMPLE));
    }
  }

  private headingAt(s: number) {
    const a = poseAt(this.path, Math.max(0, s - 1.2));
    const b = poseAt(this.path, Math.min(this.path.length, s + 1.2));
    return Math.atan2(-(b.x - a.x), -(b.z - a.z));
  }

  /** Change of heading per metre; positive to the left. */
  private curvature(s: number) {
    const turn = this.headingAt(s + 1) - this.headingAt(s - 1);
    return Math.atan2(Math.sin(turn), Math.cos(turn)) / 2;
  }

  private box(s: number, halfLength = this.halfLength): Obb {
    const { x, z } = poseAt(this.path, s);
    return { x, z, heading: this.headingAt(s), halfWidth: this.halfWidth, halfLength };
  }

  private cyclist(j: Junction): boolean {
    const { dir } = j.lane;
    const me = poseAt(this.path, this.s);
    return this.traffic.agents.some((a) => {
      if (a.kind !== 'bike' || !a.visible || a.speed < 0.5) return false;
      const p = this.traffic.pose(a);
      const same = -Math.sin(p.heading) * dir.x - Math.cos(p.heading) * dir.z > 0.9;
      const along = (p.x - me.x) * dir.x + (p.z - me.z) * dir.z;
      const right = -(p.x - me.x) * dir.z + (p.z - me.z) * dir.x;
      return same && along > -20 && along < 6 && right > 0 && right < 9;
    });
  }

  /** Whether someone has a better claim to the junction just ahead. */
  private busy(j: Junction, time: number): boolean {
    const node = j.lane.to;
    const cars = this.traffic.agents.filter((a) => a.kind === 'car');
    if (node.type === 'roundabout') {
      const angle = (p: { x: number; z: number }) => Math.atan2(-(p.z - node.z), p.x - node.x);
      const mine = angle(j.lane.from);
      return cars.some((a) => {
        const p = this.traffic.pose(a);
        if (Math.hypot(p.x - node.x, p.z - node.z) > 12.5) return false;
        const behind = Math.atan2(Math.sin(mine - angle(p)), Math.cos(mine - angle(p)));
        return behind > -0.5 && behind < 2;
      });
    }
    // Straight on with priority or a green light: only someone already in the way matters.
    const hasWay = j.turn !== 'left' && (j.lane.control === 'priority' || j.lane.control === 'signal');
    return cars.some((a) => {
      const p = this.traffic.pose(a);
      const own = a.lane!.dir.x === j.lane.dir.x && a.lane!.dir.z === j.lane.dir.z && a.lane!.to === node;
      const inside = Math.abs(p.x - node.x) < 8 && Math.abs(p.z - node.z) < 8;
      if (inside) return true;
      // Let in already, on a line that crosses ours.
      if (!own && a.lane!.to === node && a.cleared && a.path.entry - a.s < 12) {
        if (pathsConflict(j.movement, movementFor(a.lane!, a.next!))) return true;
      }
      if (hasWay || a.lane!.to !== node || a.speed < 1) return false;
      const red = a.lane!.control === 'signal' && signalColor(a.lane!.dir.x === 0 ? 'northSouth' : 'eastWest', time) === 'red';
      return !own && !red && a.path.entry - a.s < 18;
    });
  }

  /** Metres the car may still roll before something that means stopping. */
  private room(dt: number, time: number): number {
    let gap = Infinity;
    const front = this.s + this.halfLength;
    const j = this.junctions.find((x) => this.s < x.exitAt);
    if (j) {
      const toLine = j.stopAt - this.s;
      if (j.lane.control === 'signal' && toLine > -0.3) {
        const color = signalColor(j.lane.dir.x === 0 ? 'northSouth' : 'eastWest', time);
        const canStop = toLine > (this.speed * this.speed) / 6;
        if (color === 'red' || color === 'redYellow' || (color === 'yellow' && canStop)) {
          j.committed = false;
          gap = Math.max(0, toLine);
        }
      }
      const mustStop = j.lane.control === 'stop' && !j.stopped && toLine < 8;
      if (mustStop && this.speed <= 0.02 && toLine <= 0.6) j.stopped = true;
      else if (mustStop) gap = Math.min(gap, Math.max(0, toLine));
      // At a red light there is nothing to decide yet.
      if (!j.committed && toLine < 8 && gap > Math.max(0, toLine)) {
        if (this.speed < 0.1) this.waited += dt;
        // After a long wait with everyone standing, go: the look ahead still protects.
        // A cyclist coming up on the right goes first, however long it takes.
        if ((this.busy(j, time) && this.waited < 15) || (j.turn === 'right' && this.cyclist(j))) gap = Math.max(0, toLine);
        else if (toLine < 1) {
          j.committed = true;
          this.waited = 0;
        }
      }
    }
    // Stop for anyone at a crossing ahead.
    for (const p of this.traffic.pedestrians) {
      if (p.state === 'away') continue;
      const centre = this.traffic.pedestrianPosition({ ...p, offset: 0 });
      for (let d = 1; d < 30 && front + d < this.path.length; d += 1) {
        const at = poseAt(this.path, front + d);
        if (Math.hypot(at.x - centre.x, at.z - centre.z) < 2.5) {
          // Well short of the stripes; too late to matter once the car is on them.
          if (d > 2.5) gap = Math.min(gap, Math.max(0, d - 3.8));
          break;
        }
      }
    }
    const bodies = this.traffic.bodies();
    const look = Math.min(30, (this.speed * this.speed) / 4 + 9);
    for (let d = 0.4; d < look && front + d < this.path.length; d += 0.8) {
      const probe = this.box(front + d - 0.4, 0.4);
      if (bodies.some((b) => overlaps(probe, b.box))) return Math.min(gap, Math.max(0, d - 2));
    }
    return gap;
  }

  /** One simulation step: the state of the car after it. */
  step(dt: number, time: number, state: VehicleState): VehicleState {
    if (!this.running || this.done) return { ...state, speed: 0, throttle: 0, brake: 0 };
    const gap = this.room(dt, time);
    const limit = Math.min(
      this.limit[Math.min(this.limit.length - 1, Math.ceil(this.s / SAMPLE))]!,
      gap === Infinity ? Infinity : Math.sqrt(2 * 2.2 * Math.max(0, gap - 0.05)),
    );
    const before = this.speed;
    // A little speed even where the profile starts from nothing, so that the car can set off.
    const target = limit < 0.05 ? 0 : limit;
    this.speed = target > before ? Math.min(target, before + 1.5 * dt) : Math.max(target, before - 4.5 * dt);

    let next = Math.min(this.path.length, this.s + this.speed * dt);
    const body = this.box(next);
    const person = { x: body.x, z: body.z };
    const near = this.traffic
      .bodies()
      .some((b) => Math.hypot(b.box.x - person.x, b.box.z - person.z) < SIZES.car.halfLength * 3 && overlaps(body, b.box));
    if (near) {
      next = this.s;
      this.speed = 0;
    }
    this.s = next;
    if (this.path.length - this.s < 0.4 && this.speed < 0.2) {
      this.done = true;
      this.speed = 0;
    }

    const pose = poseAt(this.path, this.s);
    const bend = this.curvature(this.s);
    const steerAngle = Math.atan(this.params.wheelbase * bend);
    const j = this.junctions.find((x) => this.s < x.exitAt);
    let indicator: VehicleState['indicator'] = 'off';
    this.lookYaw = 0;
    if (j) {
      const toLine = j.stopAt - this.s;
      if (j.lane.to.type === 'roundabout') {
        // Only once on the circle: signalling while entering is a fault.
        if (this.s > j.stopAt + 7 && j.exitAt - this.s < 16) indicator = 'right';
        else if (toLine < 12 && !j.committed) this.lookYaw = 40;
      } else if (j.turn === 'left' || j.turn === 'right') {
        if (toLine < 35) indicator = j.turn;
        if (toLine < 12) this.lookYaw = j.turn === 'left' ? 25 : -25;
      } else if (j.lane.control === 'rightBeforeLeft' && toLine < 14 && toLine > -2) {
        this.lookYaw = -35;
      }
    }
    this.head += (this.lookYaw - this.head) * Math.min(1, 3 * dt);
    this.lookYaw = this.head;
    const change = (this.speed - before) / dt;
    const claim =
      j && j.committed && j.lane.to.type !== 'roundabout'
        ? { node: j.lane.to, movement: j.movement }
        : undefined;
    const after: VehicleState & { claim: typeof claim } = {
      ...state,
      claim,
      x: pose.x,
      z: pose.z,
      // Kept continuous, so that drawing between two steps never spins the car round.
      heading: state.heading + Math.atan2(Math.sin(this.headingAt(this.s) - state.heading), Math.cos(this.headingAt(this.s) - state.heading)),
      speed: this.speed,
      steerAngle,
      steering: 0,
      throttle: change > 0.1 ? 0.4 : this.speed > 0.1 ? 0.2 : 0,
      brake: change < -0.3 || this.speed === 0 ? 0.4 : 0,
      gear: 'D',
      handbrake: false,
      indicator,
      indicatorTime: indicator === state.indicator ? state.indicatorTime + dt : 0,
      indicatorArmed: false,
    };
    return after;
  }
}
