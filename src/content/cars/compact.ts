/** Where things are inside the compact car, in car coordinates (+x right, -z ahead). */
import type { GlanceTarget } from '../../sim/observation/glance';
import type { HeadPose } from '../../sim/observation/gaze';

type Vec3 = readonly [number, number, number];

/** Driver's eye: left-hand drive. */
export const EYE: Vec3 = [-0.36, 1.27, 0.2];
/** The resting view is tilted down a little; head pitch is measured from it. */
export const VIEW_PITCH = -4;

export type MirrorId = 'mirrorInterior' | 'mirrorLeft' | 'mirrorRight';

export interface MirrorSpec {
  id: MirrorId;
  position: Vec3;
  /** Glass size, metres. */
  size: readonly [width: number, height: number];
  /** Direction the mirror shows: degrees from straight back, positive = towards the right. */
  outward: number;
  /** Downward tilt of the view, degrees. */
  down: number;
  /** Vertical field of view of the reflected picture, degrees. */
  fov: number;
}

export const MIRRORS: readonly MirrorSpec[] = [
  { id: 'mirrorInterior', position: [-0.01, 1.415, -0.36], size: [0.2, 0.066], outward: 0, down: 2, fov: 17 },
  { id: 'mirrorLeft', position: [-0.96, 1.025, -0.6], size: [0.18, 0.12], outward: -13, down: 5, fov: 24 },
  { id: 'mirrorRight', position: [0.99, 1.05, -0.56], size: [0.24, 0.16], outward: 15, down: 5, fov: 28 },
];

/** Camera rotation (radians, 'YXZ') that sees what the mirror shows. */
export function mirrorViewRotation({ outward, down }: MirrorSpec): [number, number, number] {
  const radians = Math.PI / 180;
  return [-down * radians, Math.PI + outward * radians, 0];
}

/** The head pose that looks straight at a point in the car. */
export function headTowards([x, y, z]: Vec3): HeadPose {
  const dx = x - EYE[0];
  const dy = y - EYE[1];
  const dz = z - EYE[2];
  const degrees = 180 / Math.PI;
  return {
    yaw: Math.atan2(-dx, -dz) * degrees,
    pitch: Math.atan2(dy, Math.hypot(dx, dz)) * degrees - VIEW_PITCH,
  };
}

const mirrorAim = (id: MirrorId) => headTowards(MIRRORS.find((m) => m.id === id)!.position);

export const GLANCE_AIMS: Readonly<Record<GlanceTarget, HeadPose>> = {
  mirrorInterior: mirrorAim('mirrorInterior'),
  mirrorLeft: mirrorAim('mirrorLeft'),
  mirrorRight: mirrorAim('mirrorRight'),
  shoulderLeft: { yaw: 122, pitch: -4 },
  shoulderRight: { yaw: -122, pitch: -4 },
};
