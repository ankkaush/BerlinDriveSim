/** Deliberate glances: the driver turns their head to one zone, as a real movement. */
import type { HeadPose, ObservationTarget } from './gaze';
import { FORWARD } from './gaze';

export type GlanceTarget = Exclude<ObservationTarget, 'road'>;

export interface Glance {
  target: GlanceTarget;
  /** The key or button is still down. */
  held: boolean;
  /** Seconds spent resting on the target. */
  rested: number;
}

/** A tap still looks this long, so it is a complete glance. */
export const GLANCE_MIN_SECONDS = 0.5;
const HEAD_SPEED = 420; // degrees per second
const RETURN_RATE = 8;

const approach = (value: number, target: number, step: number) =>
  target > value ? Math.min(target, value + step) : Math.max(target, value - step);

export function startGlance(target: GlanceTarget): Glance {
  return { target, held: true, rested: 0 };
}

export function stepGlance(
  head: HeadPose,
  glance: Glance,
  aim: HeadPose,
  dt: number,
): { head: HeadPose; glance: Glance | null } {
  const next = {
    yaw: approach(head.yaw, aim.yaw, HEAD_SPEED * dt),
    pitch: approach(head.pitch, aim.pitch, HEAD_SPEED * dt),
  };
  const arrived = next.yaw === aim.yaw && next.pitch === aim.pitch;
  const rested = arrived ? glance.rested + dt : glance.rested;
  const done = !glance.held && rested >= GLANCE_MIN_SECONDS;
  return { head: next, glance: done ? null : { ...glance, rested } };
}

/** With nothing to look at, the head eases back to the road. */
export function returnHead(head: HeadPose, dt: number): HeadPose {
  const keep = Math.exp(-RETURN_RATE * dt);
  const next = { yaw: head.yaw * keep, pitch: head.pitch * keep };
  return Math.abs(next.yaw) + Math.abs(next.pitch) < 0.1 ? FORWARD : next;
}
