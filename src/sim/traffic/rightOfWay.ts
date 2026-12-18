/** Who has to wait for whom at a junction (StVO §8 and §9). */
import type { LaneControl, Turn } from '../world/roadNetwork';

export interface Movement {
  /** Direction of travel on approaching the junction. */
  dir: { x: number; z: number };
  control: LaneControl;
  turn: Turn;
  /** The line driven through the junction. */
  path: readonly { x: number; z: number }[];
}

const CLOSE = 2.4;

export function pathsConflict(a: Movement, b: Movement): boolean {
  return a.path.some((p) => b.path.some((q) => Math.hypot(p.x - q.x, p.z - q.z) < CLOSE));
}

const rank = (c: LaneControl) => (c === 'yield' || c === 'stop' ? 0 : c === 'rightBeforeLeft' ? 1 : 2);

/** Whether `me` must let `other` go first. Roundabouts are handled by who is on the circle. */
export function mustYield(me: Movement, other: Movement): boolean {
  const alignment = me.dir.x * other.dir.x + me.dir.z * other.dir.z;
  // From the same arm, one simply follows the other.
  if (alignment > 0.5 || !pathsConflict(me, other)) return false;
  const oncoming = alignment < -0.5;
  // Left turners wait for oncoming traffic going straight or right (§9).
  const leftAcross = oncoming && me.turn === 'left' && other.turn !== 'left';
  // Lights only give both directions green when they face each other.
  if (me.control === 'signal') return leftAcross;
  if (rank(me.control) !== rank(other.control)) return rank(me.control) < rank(other.control);
  if (oncoming) return leftAcross;
  // Otherwise whoever comes from the right goes first (§8(1)).
  const right = { x: -me.dir.z, z: me.dir.x };
  return other.dir.x * right.x + other.dir.z * right.z < -0.5;
}
