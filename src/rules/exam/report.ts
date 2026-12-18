/**
 * How a mock exam is reported. Three kinds of entry, never an examination result:
 *   critical    - the exam stopped
 *   recorded    - noted, does not stop the exam here
 *   notAssessed - the simulator cannot judge it reliably, so it does not count
 */
import type { ManoeuvreId } from '../../content/manoeuvres/layouts';
import type { EventType } from '../driving/monitor';
import type { CheckId } from '../manoeuvres/attempt';
import { SERIOUS } from '../scenario/engine';
import type { Count, ManoeuvreResult } from './mockExam';

/**
 * Why a critical error stops the exam. The detection itself is always the simulator's.
 *   catalogue   - the task catalogue marks it as ending the exam (guideline)
 *   severity    - likewise, but it also has a milder form the simulator cannot tell apart
 *   orientation - an orientation value in the catalogue, applied strictly here
 *   simulator   - our own rule: no source we could verify for stopping here
 */
export type Basis = 'catalogue' | 'severity' | 'orientation' | 'simulator';

export const CRITICAL_BASIS: Partial<Record<EventType, Basis>> = {
  redLight: 'catalogue',
  stopSign: 'catalogue',
  rightOfWay: 'severity',
  speedingSerious: 'orientation',
  collisionObstacle: 'simulator',
  collisionCar: 'simulator',
  collisionBike: 'simulator',
  collisionPedestrian: 'simulator',
};

/** Seen, but too unreliable to count. */
const UNRELIABLE: readonly EventType[] = ['noShoulderCheck'];

/** Exam-ending in the catalogue when serious, which the simulator cannot judge. */
export const CATALOGUE_CAN_END: readonly EventType[] = ['zebra', 'cyclist'];

/** Things an examiner judges that are not checked, or not reliably. */
export const NOT_ASSESSED_AREAS = [
  'observation',
  'distance',
  'lane',
  'overtaking',
  'communication',
  'safetyCheck',
  'outsideTown',
] as const;

export type Finding =
  | { kind: 'event'; type: EventType; count: number }
  | { kind: 'check'; manoeuvre: ManoeuvreId; check: CheckId; value?: number; simulator: boolean };

export type Outcome = 'critical' | 'recorded' | 'noneDetected';

export interface Classified {
  outcome: Outcome;
  critical: Finding[];
  recorded: Finding[];
  /** Observed by an unreliable detector; listed for information only. */
  unreliable: Finding[];
  notReached: ManoeuvreId[];
}

export function classify(
  events: readonly Count[],
  manoeuvres: readonly ManoeuvreResult[],
): Classified {
  const critical: Finding[] = [];
  const recorded: Finding[] = [];
  const unreliable: Finding[] = [];

  for (const { type, count } of events) {
    const list = SERIOUS.includes(type) ? critical : UNRELIABLE.includes(type) ? unreliable : recorded;
    list.push({ kind: 'event', type, count });
  }
  for (const { id, checks } of manoeuvres) {
    for (const c of checks ?? []) {
      if (c.ok) continue;
      const list = c.id === 'contact' ? critical : c.id === 'observation' ? unreliable : recorded;
      list.push({
        kind: 'check',
        manoeuvre: id,
        check: c.id,
        simulator: c.basis === 'simulator',
        ...(c.value !== undefined && { value: c.value }),
      });
    }
  }

  const outcome = critical.length > 0 ? 'critical' : recorded.length > 0 ? 'recorded' : 'noneDetected';
  const notReached = manoeuvres.filter((m) => !m.checks).map((m) => m.id);
  return { outcome, critical, recorded, unreliable, notReached };
}
