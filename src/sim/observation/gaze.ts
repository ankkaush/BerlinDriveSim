/**
 * Where the driver is looking. Examiners assess observation, so head direction is
 * simulation data, not a camera effect. Degrees; positive yaw = left, positive pitch = up.
 */
export interface HeadPose {
  yaw: number;
  pitch: number;
}

export type ObservationTarget =
  | 'road'
  | 'mirrorInterior'
  | 'mirrorLeft'
  | 'mirrorRight'
  | 'shoulderLeft'
  | 'shoulderRight';

export interface GazeZone {
  target: ObservationTarget;
  yaw: readonly [min: number, max: number];
  pitch: readonly [min: number, max: number];
}

export const HEAD_LIMITS = { yaw: 150, pitch: 35 } as const;

export const FORWARD: HeadPose = { yaw: 0, pitch: 0 };

export function clampHeadPose({ yaw, pitch }: HeadPose): HeadPose {
  const clamp = (v: number, limit: number) => Math.min(limit, Math.max(-limit, v));
  return { yaw: clamp(yaw, HEAD_LIMITS.yaw), pitch: clamp(pitch, HEAD_LIMITS.pitch) };
}

/** Zones depend on cockpit geometry, so each car model supplies its own list. */
export function classifyGaze(pose: HeadPose, zones: readonly GazeZone[]): ObservationTarget | null {
  const inRange = (v: number, [min, max]: readonly [number, number]) => v >= min && v <= max;
  return zones.find((z) => inRange(pose.yaw, z.yaw) && inRange(pose.pitch, z.pitch))?.target ?? null;
}

/** Zones for the left-hand-drive compact car, matching its mirrors. Simulator choices. */
export const DEFAULT_GAZE_ZONES: readonly GazeZone[] = [
  { target: 'road', yaw: [-20, 20], pitch: [-15, 15] },
  { target: 'mirrorInterior', yaw: [-45, -22], pitch: [0, 25] },
  { target: 'mirrorLeft', yaw: [35, 70], pitch: [-25, 5] },
  { target: 'mirrorRight', yaw: [-80, -48], pitch: [-25, 5] },
  { target: 'shoulderLeft', yaw: [95, 150], pitch: [-35, 35] },
  { target: 'shoulderRight', yaw: [-150, -95], pitch: [-35, 35] },
];
