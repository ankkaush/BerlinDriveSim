/**
 * One attempt at a basic manoeuvre. The tasks and listed errors come from a 2021 copy of the
 * task catalogue (docs/research/manoeuvres.md). How each one is detected is the simulator's,
 * and checks whose threshold or consequence the catalogue does not give are marked 'simulator'.
 */
import {
  BAY,
  BRAKE_LINE_Z,
  EDGE,
  LAYOUTS,
  onRoad,
  PARALLEL,
  type ManoeuvreId,
} from '../../content/manoeuvres/layouts';
import { secondsSinceCheck, type ObservationLog } from '../../sim/observation/tracker';
import type { GlanceTarget } from '../../sim/observation/glance';
import type { VehicleState } from '../../sim/vehicle/vehicle';

/** 'official' = criterion stated in the catalogue; 'simulator' = our own threshold or rule. */
export type Basis = 'official' | 'simulator';
export type CheckId =
  | 'observation'
  | 'contact'
  | 'kerb'
  | 'parallel'
  | 'reverseFinish'
  | 'wideArc'
  | 'corrections'
  | 'inGap'
  | 'kerbDistance'
  | 'inBay'
  | 'turned'
  | 'keepRight'
  | 'startSpeed'
  | 'abrupt'
  | 'deceleration'
  | 'line';

export interface Check {
  id: CheckId;
  ok: boolean;
  basis: Basis;
  /** Measured number to show beside the check, in the unit of its translation. */
  value?: number;
}

export const LIMITS = {
  corrections: 2,
  kerbDistance: 0.3,
  startSpeedKmh: 30,
  parallelDegrees: 7,
  turnedDegrees: 15,
  cornerKerbGap: 1,
  wideMargin: 0.3,
  observeBeforeSeconds: 8,
  abruptSeconds: 0.4,
  deceleration: 7,
  lineDeviation: 0.5,
} as const;

const SHOULDERS: GlanceTarget[] = ['shoulderLeft', 'shoulderRight'];
const ALL: GlanceTarget[] = [...SHOULDERS, 'mirrorLeft', 'mirrorInterior', 'mirrorRight'];
const MOVING = 0.15;
const WHEEL = { x: 0.82, z: 1.325, halfWidth: 0.12 } as const;
const BODY = { x: 0.9, z: 2.175 } as const;

const local = (s: VehicleState, x: number, z: number) => ({
  x: s.x + x * Math.cos(s.heading) + z * Math.sin(s.heading),
  z: s.z - x * Math.sin(s.heading) + z * Math.cos(s.heading),
});
const points = (s: VehicleState, x: number, z: number) =>
  [-x, x].flatMap((dx) => [-z, z].map((dz) => local(s, dx, dz)));
const degreesFrom = (heading: number, target: number) =>
  Math.abs(Math.atan2(Math.sin(heading - target), Math.cos(heading - target))) * (180 / Math.PI);

export class Attempt {
  readonly id: ManoeuvreId;
  /** Set once the examiner has called for maximum braking. */
  cue = false;
  private contacted = false;
  private kerb = false;
  private wide = false;
  private direction: 1 | -1 | 0 = 0;
  private lastDirection: 1 | -1 | 0 = 0;
  private mainDirection: 1 | -1 | 0 = 0;
  private corrections = 0;
  private reversed = false;
  private observedBefore = false;
  private observedDuring = false;
  private startSpeed = 0;
  private cueX = 0;
  private deviation = 0;
  private time = 0;
  private pedalAt: number | null = null;
  private fullAt: number | null = null;
  private stoppedAt: number | null = null;

  constructor(id: ManoeuvreId) {
    this.id = id;
  }

  /** True once a braking attempt is over and can be judged without being asked. */
  get complete() {
    return this.stoppedAt !== null;
  }

  contact() {
    this.contacted = true;
  }

  step(dt: number, state: VehicleState, log: ObservationLog) {
    this.time += dt;
    const layout = LAYOUTS[this.id];
    const wheels = points(state, WHEEL.x, WHEEL.z);
    if (!this.kerb) {
      this.kerb = points(state, WHEEL.x + WHEEL.halfWidth, WHEEL.z).some(
        (p) => !onRoad(layout, p.x, p.z),
      );
    }
    const direction = state.speed > MOVING ? 1 : state.speed < -MOVING ? -1 : 0;
    if (direction !== 0) this.moving(direction, state, log, wheels);
    else if (this.direction !== 0 && ALL.some((t) => secondsSinceCheck(log, t) === 0)) {
      this.observedDuring = true;
    }
    if (this.id === 'hardBrake') this.braking(state);
  }

  private moving(direction: 1 | -1, state: VehicleState, log: ObservationLog, wheels: { x: number; z: number }[]) {
    const checking = ALL.some((t) => secondsSinceCheck(log, t) === 0);
    const looked = () =>
      SHOULDERS.some((t) => {
        const age = secondsSinceCheck(log, t);
        return age !== null && age <= LIMITS.observeBeforeSeconds;
      });
    // Observation "before": ahead of the first reverse, or of moving off when going forwards.
    if (this.direction === 0) this.observedBefore = looked();
    else if (checking) this.observedDuring = true;
    if (direction === -1 && !this.reversed) {
      this.reversed = true;
      this.observedBefore ||= looked();
    }

    const inBayArea = () => points(state, BODY.x, BODY.z).some((p) => p.x > BAY.x0);
    const startsMain =
      this.id === 'bayPark' ? inBayArea() : this.id !== 'turnAround' && direction === -1;
    if (this.mainDirection === 0 && startsMain) this.mainDirection = direction;
    // A correction is each new movement against the main direction.
    if (direction !== this.lastDirection && this.mainDirection !== 0 && direction !== this.mainDirection) {
      this.corrections++;
    }
    this.direction = this.lastDirection = direction;

    if (this.id === 'reverseCorner' && this.reversed) {
      const margin = LIMITS.wideMargin;
      this.wide ||= wheels.some(
        (p) => (p.z < -EDGE && p.x < -margin) || (p.x > EDGE + 4 && p.z > margin),
      );
    }
  }

  private braking(state: VehicleState) {
    if (!this.cue) {
      if (state.z <= BRAKE_LINE_Z && state.speed > MOVING) {
        this.cue = true;
        this.startSpeed = state.speed;
        this.cueX = state.x;
      }
      return;
    }
    if (this.stoppedAt !== null) return;
    this.deviation = Math.max(this.deviation, Math.abs(state.x - this.cueX));
    if (this.pedalAt === null && state.brake > 0.05) {
      this.pedalAt = this.time;
      this.startSpeed = state.speed;
    }
    if (this.fullAt === null && state.brake > 0.9) this.fullAt = this.time;
    if (Math.abs(state.speed) <= MOVING) this.stoppedAt = this.time;
  }

  /** Judge the car as it stands. It must be stationary. */
  finish(state: VehicleState): Check[] {
    const official = (id: CheckId, ok: boolean, value?: number): Check => ({
      id,
      ok,
      basis: 'official',
      ...(value !== undefined && { value }),
    });
    const chosen = (id: CheckId, ok: boolean, value?: number): Check => ({
      ...official(id, ok, value),
      basis: 'simulator',
    });
    const noContact = chosen('contact', !this.contacted);

    if (this.id === 'hardBrake') {
      const kmh = Math.round(this.startSpeed * 3.6);
      const braking = this.pedalAt !== null && this.stoppedAt !== null ? this.stoppedAt - this.pedalAt : 0;
      const deceleration = braking > 0 ? this.startSpeed / braking : 0;
      return [
        official('startSpeed', kmh >= LIMITS.startSpeedKmh, kmh),
        chosen(
          'abrupt',
          this.pedalAt !== null && this.fullAt !== null && this.fullAt - this.pedalAt <= LIMITS.abruptSeconds,
        ),
        chosen('deceleration', deceleration >= LIMITS.deceleration, Math.round(deceleration * 10) / 10),
        chosen('line', this.deviation <= LIMITS.lineDeviation),
        noContact,
      ];
    }

    const observation = chosen('observation', this.observedBefore && this.observedDuring);
    const corrections = official('corrections', this.corrections <= LIMITS.corrections, this.corrections);
    const kerb = official('kerb', !this.kerb);
    const parallelTo = (target: number) =>
      chosen('parallel', degreesFrom(state.heading, target) <= LIMITS.parallelDegrees);
    const body = points(state, BODY.x, BODY.z);

    if (this.id === 'reverseCorner') {
      // Facing west in the side road, the car's right-hand kerb is the northern one.
      const gap = Math.max(
        ...points(state, WHEEL.x + WHEEL.halfWidth, WHEEL.z)
          .filter((p) => p.z < state.z)
          .map((p) => p.z + EDGE),
      );
      const inSideRoad = body.every((p) => p.x > EDGE);
      return [
        observation,
        chosen('wideArc', !this.wide && inSideRoad && gap <= LIMITS.cornerKerbGap),
        kerb,
        parallelTo(Math.PI / 2),
        official('reverseFinish', this.lastDirection === -1),
        corrections,
        noContact,
      ];
    }
    if (this.id === 'parallelPark') {
      const right = points(state, WHEEL.x + WHEEL.halfWidth, WHEEL.z).filter((p) => p.x > state.x);
      const gap = Math.max(...right.map((p) => PARALLEL.kerbX - p.x));
      return [
        observation,
        official('inGap', this.reversed && body.every((p) => p.z > PARALLEL.gapFrom && p.z < PARALLEL.gapTo)),
        official('kerbDistance', gap <= LIMITS.kerbDistance, Math.round(gap * 100)),
        kerb,
        parallelTo(0),
        corrections,
        noContact,
      ];
    }
    if (this.id === 'bayPark') {
      const inBay = body.every((p) => p.x > BAY.x0 && p.x < BAY.x1 && p.z > BAY.z0 && p.z < BAY.z1);
      return [observation, official('inBay', inBay), corrections, noContact];
    }
    const wheels = points(state, WHEEL.x, WHEEL.z);
    return [
      observation,
      chosen('turned', degreesFrom(state.heading, Math.PI) <= LIMITS.turnedDegrees),
      // Heading south, the right-hand side is the western half.
      official('keepRight', wheels.every((p) => p.x < 0 && p.x > -EDGE)),
      chosen('kerb', !this.kerb),
      noContact,
    ];
  }
}
