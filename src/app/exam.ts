/** Running a mock exam: the drive, then three manoeuvres, then the report. */
import { carObstacles, LAYOUTS, type ManoeuvreId } from '../content/manoeuvres/layouts';
import { districtObstacles, lanes } from '../content/maps/district';
import { zebras } from '../content/maps/traffic';
import { startPose } from '../content/scenarios';
import { releaseVirtualInput } from '../input/virtualInput';
import { examManoeuvres, ExamDrive, examRoute, type ManoeuvreResult } from '../rules/exam/mockExam';
import { classify } from '../rules/exam/report';
import { Attempt } from '../rules/manoeuvres/attempt';
import type { VehicleState } from '../sim/vehicle/vehicle';
import type { World } from './driveSession';
import { useExamStore } from './examStore';
import { leavePractice, usePracticeStore } from './practice';
import { district, observation, session, world } from './session';

const START = 'S>A';

let drive: ExamDrive | null = null;
let attempt: Attempt | null = null;
let results: ManoeuvreResult[] = [];

class DriveWorld implements World {
  private readonly exam: ExamDrive;

  constructor(exam: ExamDrive) {
    this.exam = exam;
  }

  near(x: number, z: number) {
    return world.near(x, z);
  }

  step(dt: number, time: number, state: VehicleState) {
    world.step(dt, time, state);
    const exam = this.exam;
    if (exam.over) return;
    exam.update(time, state, world.events);
    const secondsLeft = Math.max(0, Math.ceil(exam.plannedSeconds - exam.elapsed));
    const shown = useExamStore.getState();
    if (exam.run.instruction !== shown.instruction || secondsLeft !== shown.secondsLeft) {
      useExamStore.setState({ instruction: exam.run.instruction, secondsLeft });
    }
    if (exam.over === 'terminated') finishExam();
    else if (exam.over === 'finished') startManoeuvre(0);
  }

  hit(state: VehicleState, time: number) {
    world.hit(state, time);
  }

  reset() {
    world.reset();
  }
}

class ManoeuvreWorld implements World {
  private readonly current: Attempt;

  constructor(current: Attempt) {
    this.current = current;
  }

  near() {
    return [];
  }

  step(dt: number, _time: number, state: VehicleState) {
    this.current.step(dt, state, observation.log);
    if (this.current.cue && !this.current.complete && !usePracticeStore.getState().braking) {
      usePracticeStore.setState({ braking: true });
    }
    if (this.current.complete) usePracticeStore.setState({ braking: false });
  }

  hit() {
    // Touching something ends the exam at once. The unfinished manoeuvre is not judged further.
    if (useExamStore.getState().phase !== 'manoeuvre') return;
    results.push({ id: this.current.id, checks: [{ id: 'contact', ok: false, basis: 'simulator' }] });
    finishExam();
  }

  reset() {}
}

function startManoeuvre(index: number) {
  const id = useExamStore.getState().manoeuvres[index]!;
  releaseVirtualInput();
  observation.reset();
  attempt = new Attempt(id);
  useExamStore.setState({ phase: 'manoeuvre', index, instruction: null, stillMoving: false });
  // Sharing the practice store draws the practice ground and the braking call.
  usePracticeStore.setState({ active: id, result: null, braking: false });
  session.load(carObstacles(LAYOUTS[id]), LAYOUTS[id].start, new ManoeuvreWorld(attempt));
}

function finishExam() {
  const exam = drive!;
  const { manoeuvres } = useExamStore.getState();
  const all: ManoeuvreResult[] = manoeuvres.map(
    (id: ManoeuvreId) => results.find((r) => r.id === id) ?? { id, checks: null },
  );
  releaseVirtualInput();
  usePracticeStore.setState({ braking: false });
  useExamStore.setState({
    phase: 'report',
    instruction: null,
    report: {
      ...classify(exam.events, all),
      drivenSeconds: Math.round(Math.min(exam.elapsed, exam.plannedSeconds)),
      plannedSeconds: exam.plannedSeconds,
      manoeuvres: all,
    },
  });
}

/** "Done" on a manoeuvre. */
export function nextManoeuvre() {
  const state = session.state;
  if (!attempt || useExamStore.getState().phase !== 'manoeuvre') return;
  if (Math.abs(state.speed) > 0.15) {
    useExamStore.setState({ stillMoving: true });
    return;
  }
  const checks = attempt.finish(state);
  results.push({ id: attempt.id, checks });
  const next = useExamStore.getState().index + 1;
  if (next >= useExamStore.getState().manoeuvres.length) finishExam();
  else startManoeuvre(next);
}

export function openExam() {
  leavePractice();
  useExamStore.setState({ phase: 'intro' });
}

export function beginExam(minutes: number) {
  leavePractice();
  observation.reset();
  results = [];
  drive = new ExamDrive(lanes, zebras, examRoute(lanes, START, Math.random), minutes * 60);
  useExamStore.setState({
    phase: 'driving',
    manoeuvres: examManoeuvres(Math.random),
    secondsLeft: minutes * 60,
  });
  const start = startPose({ id: 'lightsAndStop', start: { distance: 30 }, route: [START] });
  session.load(districtObstacles(district), start, new DriveWorld(drive));
}

export const leaveExam = leavePractice;
