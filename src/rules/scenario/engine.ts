/**
 * Runs a mission: follows the learner over the lane graph and says what the examiner
 * would ask next. A wrong turn is not a fault; the route is planned again from there.
 */
import { locateLane, successors, turnBetween, type Lane, type Turn } from '../../sim/world/roadNetwork';
import type { Zebra } from '../../sim/traffic/traffic';
import type { VehiclePose } from '../../sim/vehicle/pose';
import type { DrivingEvent, EventType } from '../driving/monitor';

export type Instruction =
  | { say: 'left' | 'right' | 'straight' | 'followRoad' | 'turnAround' | 'stopRight' }
  | { say: 'roundabout'; exit: number };

export type Coach =
  | 'signal'
  | 'priority'
  | 'yield'
  | 'stop'
  | 'rightBeforeLeft'
  | 'turn'
  | 'leaveRoundabout'
  | 'zone30'
  | 'zebra'
  | 'finish';

/** How far into the last lane the examiner asks to stop. */
const FINISH_AT = 30;
const TURN_AROUND_COST = 6;
const EXIT: Record<Turn, number> = { right: 1, straight: 2, left: 3, uTurn: 4 };
/**
 * What ends a mock exam here, and counts as serious in missions. This is the simulator's
 * decision, not a statement of law. Lights, signs, right of way and speed draw on a 2021 copy
 * of the task catalogue (a guideline, not confirmed as current) and are judged more simply than
 * it describes. Stopping for any collision is the simulator's own, conservative rule.
 */
export const SERIOUS: readonly EventType[] = [
  'redLight',
  'stopSign',
  'rightOfWay',
  'speedingSerious',
  'collisionObstacle',
  'collisionCar',
  'collisionBike',
  'collisionPedestrian',
];

/** Shortest way by number of lanes; turning round at a dead end only if there is no better one. */
export function planRoute(lanes: readonly Lane[], from: Lane, to: string): Lane[] {
  const queue = [{ path: [from], cost: 0 }];
  const seen = new Set<string>();
  while (queue.length > 0) {
    queue.sort((a, b) => a.cost - b.cost);
    const { path, cost } = queue.shift()!;
    const last = path[path.length - 1]!;
    if (last.id === to) return path;
    if (seen.has(last.id)) continue;
    seen.add(last.id);
    for (const { lane } of successors(lanes, last)) queue.push({ path: [...path, lane], cost: cost + 1 });
    if (last.to.type === 'end') {
      const back = lanes.find((l) => l.from === last.to)!;
      queue.push({ path: [...path, back], cost: cost + TURN_AROUND_COST });
    }
  }
  return [from];
}

export interface Debrief {
  seconds: number;
  /** Turns other than the ones asked for. */
  detours: number;
  events: { type: EventType; count: number }[];
  serious: boolean;
}

export class MissionRun {
  instruction: Instruction | null = null;
  coach: Coach[] = [];
  debrief: Debrief | null = null;

  private lane: Lane | null = null;
  private expected: Lane | null = null;
  private index = 1;
  private stopping = false;
  /** A car already standing when asked to stop has to move off first. */
  private moved = false;
  private ending = false;
  private detours = 0;
  private started: number | null = null;
  private counts = new Map<EventType, number>();
  private lastEvent = 0;

  private readonly lanes: readonly Lane[];
  private readonly zebras: readonly Zebra[];
  private readonly route: readonly string[];

  constructor(lanes: readonly Lane[], zebras: readonly Zebra[], route: readonly string[]) {
    this.lanes = lanes;
    this.zebras = zebras;
    this.route = route;
  }

  /** The examiner ends the drive wherever it has got to. */
  requestStop() {
    this.ending = true;
  }

  update(time: number, state: VehiclePose & { speed: number }, events: readonly DrivingEvent[]) {
    if (this.debrief) return;
    this.started ??= time;
    for (const event of events) {
      if (event.id <= this.lastEvent) continue;
      this.lastEvent = event.id;
      this.counts.set(event.type, (this.counts.get(event.type) ?? 0) + 1);
    }
    const lane = locateLane(this.lanes, state);
    if (lane && lane !== this.lane) this.enter(lane);
    this.checkFinish(time, state);
  }

  private enter(lane: Lane) {
    if (this.expected && lane !== this.expected) this.detours++;
    this.lane = lane;
    if (this.stopping) return;
    if (lane.id === this.route[this.index]) this.index++;
    const goal = this.route[this.index];
    if (goal === undefined) {
      // On the last lane, or past it and told to come back.
      const last = this.route[this.route.length - 1]!;
      if (lane.id === last) {
        this.expected = null;
        this.instruction = null;
        this.coach = [];
        return;
      }
    }
    const path = planRoute(this.lanes, lane, goal ?? this.route[this.route.length - 1]!);
    const next = path[1];
    this.expected = next ?? null;
    this.instruction = next ? this.instructionFor(lane, next) : null;
    this.coach = next ? this.coachFor(lane, next) : [];
  }

  private instructionFor(lane: Lane, next: Lane): Instruction {
    const turn = turnBetween(lane, next);
    if (lane.to.type === 'end') return { say: 'turnAround' };
    if (lane.to.type === 'bend') return { say: 'followRoad' };
    if (lane.to.type === 'roundabout') return { say: 'roundabout', exit: EXIT[turn] };
    return { say: turn === 'uTurn' ? 'turnAround' : turn };
  }

  private coachFor(lane: Lane, next: Lane): Coach[] {
    const coach: Coach[] = [];
    if (this.zebras.some((z) => z.lane.from === lane.from && z.lane.to === lane.to)) coach.push('zebra');
    else if (this.zebras.some((z) => z.lane.from === lane.to && z.lane.to === lane.from)) coach.push('zebra');
    if (lane.speedLimitKmh === 30) coach.push('zone30');
    if (lane.control !== 'none') coach.push(lane.control);
    if (lane.to.type === 'roundabout') coach.push('leaveRoundabout');
    else if (lane.to.type !== 'bend' && turnBetween(lane, next) !== 'straight') coach.push('turn');
    return coach;
  }

  private checkFinish(time: number, state: VehiclePose & { speed: number }) {
    const lane = this.lane;
    if (!lane) return;
    const moving = Math.abs(state.speed) > 0.15;
    if (!this.stopping) {
      const along = (state.x - lane.from.x) * lane.dir.x + (state.z - lane.from.z) * lane.dir.z;
      const arrived =
        this.index >= this.route.length &&
        lane.id === this.route[this.route.length - 1] &&
        along >= FINISH_AT;
      if (!arrived && !this.ending) return;
      this.stopping = true;
      this.moved = moving;
      this.instruction = { say: 'stopRight' };
      this.coach = ['finish'];
      return;
    }
    this.moved ||= moving;
    if (moving || !this.moved) return;
    const events = [...this.counts].map(([type, count]) => ({ type, count }));
    this.instruction = null;
    this.coach = [];
    this.debrief = {
      seconds: Math.round(time - (this.started ?? time)),
      detours: this.detours,
      events,
      serious: events.some((e) => SERIOUS.includes(e.type)),
    };
  }
}
