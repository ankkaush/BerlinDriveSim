/** Switching between the district and the practice grounds. No React components, no Three.js. */
import { create } from 'zustand';
import { carObstacles, LAYOUTS, type ManoeuvreId } from '../content/manoeuvres/layouts';
import { districtObstacles, START_POSE } from '../content/maps/district';
import { releaseVirtualInput } from '../input/virtualInput';
import { Attempt, type Check } from '../rules/manoeuvres/attempt';
import type { VehicleState } from '../sim/vehicle/vehicle';
import type { World } from './driveSession';
import { NO_EXAM, useExamStore } from './examStore';
import { NO_MISSION, useMissionStore } from './missionStore';
import { clearLastAward, record } from './progressStore';
import { district, observation, session, world } from './session';

interface PracticeState {
  active: ManoeuvreId | null;
  result: Check[] | null;
  /** The examiner is asking for maximum braking. */
  braking: boolean;
  /** "Finish" was pressed while the car was still rolling. */
  stillMoving: boolean;
}

export const usePracticeStore = create<PracticeState>(() => ({
  active: null,
  result: null,
  braking: false,
  stillMoving: false,
}));

const CLEAR = { result: null, braking: false, stillMoving: false };

class PracticeWorld implements World {
  private attempt: Attempt;

  constructor(id: ManoeuvreId) {
    this.attempt = new Attempt(id);
  }

  near() {
    return [];
  }

  step(dt: number, _time: number, state: VehicleState) {
    const attempt = this.attempt;
    attempt.step(dt, state, observation.log);
    const { result, braking } = usePracticeStore.getState();
    if (attempt.cue && !attempt.complete && !braking) usePracticeStore.setState({ braking: true });
    if (attempt.complete && !result) {
      this.conclude(state);
    }
  }

  hit() {
    this.attempt.contact();
  }

  reset() {
    this.attempt = new Attempt(this.attempt.id);
    usePracticeStore.setState(CLEAR);
    clearLastAward();
  }

  finish(state: VehicleState) {
    if (Math.abs(state.speed) > 0.15) usePracticeStore.setState({ stillMoving: true });
    else this.conclude(state);
  }

  private conclude(state: VehicleState) {
    const result = this.attempt.finish(state);
    usePracticeStore.setState({ result, braking: false, stillMoving: false });
    record({ kind: 'manoeuvre', id: this.attempt.id, clean: result.every((c) => c.ok) });
  }
}

let practice: PracticeWorld | null = null;

function arrive() {
  releaseVirtualInput();
  observation.reset();
}

export function startPractice(id: ManoeuvreId) {
  arrive();
  useMissionStore.setState(NO_MISSION);
  useExamStore.setState(NO_EXAM);
  practice = new PracticeWorld(id);
  usePracticeStore.setState({ active: id });
  session.load(carObstacles(LAYOUTS[id]), LAYOUTS[id].start, practice);
}

export function leavePractice() {
  arrive();
  useMissionStore.setState(NO_MISSION);
  useExamStore.setState(NO_EXAM);
  practice = null;
  usePracticeStore.setState({ active: null, ...CLEAR });
  session.load(districtObstacles(district), START_POSE, world);
}

export const finishPractice = () => practice?.finish(session.state);
