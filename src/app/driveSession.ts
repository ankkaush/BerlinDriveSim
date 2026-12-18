/** Owns the live simulation. No React and no Three.js, so it can be tested headless. */
import { advanceFixedStep, SIM_STEP_SECONDS } from '../sim/loop/fixedStep';
import { toggleIndicator } from '../sim/vehicle/indicators';
import type { VehicleParams } from '../sim/vehicle/params';
import type { VehiclePose } from '../sim/vehicle/pose';
import {
  createVehicle,
  shiftGear,
  type ControlInput,
  type Gear,
  type ShiftRefusal,
  type VehicleState,
} from '../sim/vehicle/vehicle';
import type { Obb } from '../sim/world/collision';
import { driveStep } from '../sim/world/drive';

/** Something that drives instead of the pedals and wheel. */
export interface Pilot {
  step(dt: number, time: number, state: VehicleState): VehicleState;
}

/** Below this an obstacle contact is a touch, not worth announcing again. */
const IMPACT_REPORT_SPEED = 0.15;

/** The other road users and whatever watches the driving. */
export interface World {
  /** Moving things near a point, solid for this step. */
  near(x: number, z: number): Obb[];
  step(dt: number, time: number, state: VehicleState): void;
  hit(state: VehicleState, time: number): void;
  reset(): void;
}

export class DriveSession {
  private previous: VehicleState;
  private current: VehicleState;
  private accumulator = 0;
  /** Simulated seconds since the start; traffic lights follow it. */
  time = 0;
  /** Interpolated state for drawing. */
  view: VehicleState;

  private readonly params: VehicleParams;
  private obstacles: readonly Obb[];
  private start: VehiclePose;
  private world: World | null;
  private pilot: Pilot | null;

  constructor(
    params: VehicleParams,
    obstacles: readonly Obb[],
    start: VehiclePose,
    world: World | null = null,
    pilot: Pilot | null = null,
  ) {
    this.world = world;
    this.pilot = pilot;
    this.params = params;
    this.obstacles = obstacles;
    this.start = start;
    this.previous = this.current = this.view = createVehicle(start);
  }

  /** Moves to another place (district or practice ground) and starts afresh there. */
  load(obstacles: readonly Obb[], start: VehiclePose, world: World | null, pilot: Pilot | null = null) {
    this.pilot = pilot;
    this.obstacles = obstacles;
    this.start = start;
    this.world = world;
    this.reset();
  }

  get state(): VehicleState {
    return this.current;
  }

  /** Advances by one rendered frame. Returns true if the car hit something. */
  update(frameSeconds: number, input: ControlInput): boolean {
    const { steps, alpha, state } = advanceFixedStep({ accumulator: this.accumulator }, frameSeconds);
    this.accumulator = state.accumulator;
    let hit = false;
    for (let i = 0; i < steps; i++) {
      this.previous = this.current;
      this.time += SIM_STEP_SECONDS;
      let result;
      if (this.pilot) {
        result = { state: this.pilot.step(SIM_STEP_SECONDS, this.time, this.current), impact: null };
      } else {
        const moving = this.world?.near(this.current.x, this.current.z) ?? [];
        const solid = moving.length > 0 ? this.obstacles.concat(moving) : this.obstacles;
        result = driveStep(this.current, input, this.params, solid, SIM_STEP_SECONDS);
      }
      this.current = result.state;
      if (result.impact !== null && result.impact > IMPACT_REPORT_SPEED) {
        hit = true;
        this.world?.hit(this.current, this.time);
      }
      this.world?.step(SIM_STEP_SECONDS, this.time, this.current);
    }
    const a = this.previous;
    const b = this.current;
    const mix = (from: number, to: number) => from + (to - from) * alpha;
    this.view = {
      ...b,
      x: mix(a.x, b.x),
      z: mix(a.z, b.z),
      heading: mix(a.heading, b.heading),
      speed: mix(a.speed, b.speed),
      steerAngle: mix(a.steerAngle, b.steerAngle),
    };
    return hit;
  }

  shift(gear: Gear): ShiftRefusal | null {
    const { state, refused } = shiftGear(this.current, gear);
    this.current = state;
    return refused;
  }

  toggleHandbrake() {
    this.current = { ...this.current, handbrake: !this.current.handbrake };
  }

  toggleIndicator(side: 'left' | 'right') {
    this.current = toggleIndicator(this.current, side);
  }

  reset() {
    this.previous = this.current = this.view = createVehicle(this.start);
    this.accumulator = 0;
    this.time = 0;
    this.world?.reset();
  }
}
