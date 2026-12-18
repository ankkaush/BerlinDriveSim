/** Traffic and rule checks around the player's car. No React and no Three.js. */
import { lanes } from '../content/maps/district';
import { trafficSetup, zebras } from '../content/maps/traffic';
import { DrivingMonitor, type DrivingEvent } from '../rules/driving/monitor';
import type { ObservationLog } from '../sim/observation/tracker';
import { Traffic } from '../sim/traffic/traffic';
import type { VehicleParams } from '../sim/vehicle/params';
import type { VehicleState } from '../sim/vehicle/vehicle';
import { overlaps, type Obb } from '../sim/world/collision';
import type { World } from './driveSession';

const KEPT_EVENTS = 50;

export class RoadWorld implements World {
  readonly traffic = new Traffic(trafficSetup);
  private monitor = new DrivingMonitor(lanes, zebras);
  events: readonly DrivingEvent[] = [];

  private readonly params: VehicleParams;
  private readonly observations: () => ObservationLog;

  constructor(params: VehicleParams, observations: () => ObservationLog) {
    this.params = params;
    this.observations = observations;
  }

  private body(state: VehicleState, margin = 0): Obb {
    return {
      x: state.x,
      z: state.z,
      heading: state.heading,
      halfWidth: this.params.width / 2 + margin,
      halfLength: this.params.length / 2 + margin,
    };
  }

  private report(events: DrivingEvent[]) {
    if (events.length > 0) this.events = [...this.events, ...events].slice(-KEPT_EVENTS);
  }

  near(x: number, z: number): Obb[] {
    return this.traffic
      .bodies()
      .map((b) => b.box)
      .filter((b) => Math.hypot(b.x - x, b.z - z) < 8);
  }

  step(dt: number, time: number, state: VehicleState) {
    this.traffic.step(dt, time, state, this.body(state));
    this.report(
      this.monitor.update({
        dt,
        time,
        player: state,
        traffic: this.traffic,
        observations: this.observations(),
      }),
    );
  }

  hit(state: VehicleState, time: number) {
    // Just after a stop, the thing that was hit is still within a few decimetres.
    const reach = this.body(state, 0.5);
    const body = this.traffic.bodies().find((b) => overlaps(reach, b.box));
    this.report(this.monitor.collision(body?.kind ?? 'obstacle', time));
  }

  reset() {
    this.traffic.reset();
    this.monitor = new DrivingMonitor(lanes, zebras);
    this.events = [];
  }
}
