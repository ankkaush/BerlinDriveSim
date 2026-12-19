/**
 * The only vehicle data the renderer needs. The simulation produces it, so car models can be
 * replaced without touching the simulation.
 * Metres; heading in radians, 0 = facing -z, positive turns left.
 */
export interface VehiclePose {
  x: number;
  z: number;
  heading: number;
}
