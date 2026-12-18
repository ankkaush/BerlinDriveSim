/** Starting and leaving missions. No React components, no Three.js. */
import { districtObstacles, lanes, START_POSE } from '../content/maps/district';
import { zebras } from '../content/maps/traffic';
import { scenario, startPose, type MissionId } from '../content/scenarios';
import { releaseVirtualInput } from '../input/virtualInput';
import { MissionRun } from '../rules/scenario/engine';
import type { VehicleState } from '../sim/vehicle/vehicle';
import type { World } from './driveSession';
import { NO_MISSION, useMissionStore, type MissionMode } from './missionStore';
import { leavePractice } from './practice';
import { clearLastAward, record } from './progressStore';
import { district, observation, session, world } from './session';

class MissionWorld implements World {
  private run: MissionRun;
  private readonly id: MissionId;

  constructor(id: MissionId) {
    this.id = id;
    this.run = new MissionRun(lanes, zebras, scenario(id).route);
  }

  near(x: number, z: number) {
    return world.near(x, z);
  }

  step(dt: number, time: number, state: VehicleState) {
    world.step(dt, time, state);
    const run = this.run;
    run.update(time, state, world.events);
    const shown = useMissionStore.getState();
    // The engine makes a new object whenever something changes.
    if (run.instruction !== shown.instruction || run.debrief !== shown.debrief) {
      useMissionStore.setState({ instruction: run.instruction, coach: run.coach, debrief: run.debrief });
      if (run.debrief && !shown.debrief) {
        const events = run.debrief.events.map((e) => e.type);
        record({ kind: 'mission', id: this.id, mode: shown.mode, events });
      }
    }
  }

  hit(state: VehicleState, time: number) {
    world.hit(state, time);
  }

  reset() {
    world.reset();
    this.run = new MissionRun(lanes, zebras, scenario(this.id).route);
    useMissionStore.setState({ instruction: null, coach: [], debrief: null });
    clearLastAward();
  }
}

function arrive() {
  leavePractice();
  releaseVirtualInput();
  observation.reset();
}

export function startMission(id: MissionId, mode: MissionMode) {
  arrive();
  useMissionStore.setState({ ...NO_MISSION, active: id, mode });
  session.load(districtObstacles(district), startPose(scenario(id)), new MissionWorld(id));
}

export function leaveMission() {
  arrive();
  useMissionStore.setState(NO_MISSION);
  session.load(districtObstacles(district), START_POSE, world);
}
