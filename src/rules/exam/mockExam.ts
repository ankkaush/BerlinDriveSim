/**
 * The mock exam: which route, which manoeuvres, when it ends and what the report may
 * claim. It never says "passed": how many smaller errors fail an exam is not defined.
 */
import { MANOEUVRES, type ManoeuvreId } from '../../content/manoeuvres/layouts';
import type { Zebra } from '../../sim/traffic/traffic';
import type { VehiclePose } from '../../sim/vehicle/pose';
import { successors, type Lane } from '../../sim/world/roadNetwork';
import type { DrivingEvent, EventType } from '../driving/monitor';
import type { Check } from '../manoeuvres/attempt';
import { MissionRun, SERIOUS } from '../scenario/engine';

/** A simulator choice for a shorter sitting; the legal driving time comes from the config. */
export const SHORT_DRIVE_MINUTES = 5;

/** A random drive that avoids dead ends and favours roads not yet used. */
export function examRoute(lanes: readonly Lane[], startId: string, random: () => number, length = 600) {
  const used = new Map<string, number>();
  let lane = lanes.find((l) => l.id === startId)!;
  const route = [lane.id];
  while (route.length < length) {
    const options = successors(lanes, lane).filter(
      (s) => s.lane.to.type !== 'end' && s.turn !== 'uTurn',
    );
    const least = Math.min(...options.map((o) => used.get(o.lane.id) ?? 0));
    const fresh = options.filter((o) => (used.get(o.lane.id) ?? 0) <= least + 1);
    lane = fresh[Math.floor(random() * fresh.length)]!.lane;
    used.set(lane.id, (used.get(lane.id) ?? 0) + 1);
    route.push(lane.id);
  }
  return route;
}

/** One reversing task and two of the other three (FeV Anlage 7 Nr. 2.1.4.2). */
export function examManoeuvres(random: () => number): ManoeuvreId[] {
  const reversing: ManoeuvreId[] = ['reverseCorner', 'parallelPark'];
  const others = MANOEUVRES.filter((id) => !reversing.includes(id));
  others.splice(Math.floor(random() * others.length), 1);
  return [reversing[Math.floor(random() * reversing.length)]!, ...others];
}

export interface Count {
  type: EventType;
  count: number;
}

/** The driving part. It ends at the time limit (after stopping) or at once on a serious error. */
export class ExamDrive {
  readonly run: MissionRun;
  readonly plannedSeconds: number;
  elapsed = 0;
  over: 'finished' | 'terminated' | null = null;
  private counts = new Map<EventType, number>();
  private lastEvent = 0;
  private start: number | null = null;

  constructor(lanes: readonly Lane[], zebras: readonly Zebra[], route: readonly string[], seconds: number) {
    this.run = new MissionRun(lanes, zebras, route);
    this.plannedSeconds = seconds;
  }

  get events(): Count[] {
    return [...this.counts].map(([type, count]) => ({ type, count }));
  }

  update(time: number, state: VehiclePose & { speed: number }, events: readonly DrivingEvent[]) {
    if (this.over) return;
    this.start ??= time;
    this.elapsed = time - this.start;
    for (const event of events) {
      if (event.id <= this.lastEvent) continue;
      this.lastEvent = event.id;
      this.counts.set(event.type, (this.counts.get(event.type) ?? 0) + 1);
      if (SERIOUS.includes(event.type)) this.over = 'terminated';
    }
    if (this.over) return;
    if (this.elapsed >= this.plannedSeconds) this.run.requestStop();
    this.run.update(time, state, []);
    if (this.run.debrief) this.over = 'finished';
  }
}

export interface ManoeuvreResult {
  id: ManoeuvreId;
  /** null = the exam ended before it. */
  checks: Check[] | null;
}

export type Verdict = 'failed' | 'errors' | 'clean';

export function verdict(events: readonly Count[], manoeuvres: readonly ManoeuvreResult[]): Verdict {
  const damaged = manoeuvres.some((m) => m.checks?.some((c) => c.id === 'contact' && !c.ok));
  if (damaged || events.some((e) => SERIOUS.includes(e.type))) return 'failed';
  const wrong = manoeuvres.some((m) => !m.checks || m.checks.some((c) => !c.ok));
  return wrong || events.length > 0 ? 'errors' : 'clean';
}
