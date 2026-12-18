/**
 * The only vehicle data the renderer needs. The simulation will produce it from
 * Milestone 2; detailed car models attach to it without touching the simulation.
 * Metres; heading in radians, 0 = facing -z, positive turns left.
 */
export interface VehiclePose {
  x: number;
  z: number;
  heading: number;
}
