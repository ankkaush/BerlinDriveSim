/** What the mission display needs. Kept apart so other modes can clear it. */
import { create } from 'zustand';
import type { MissionId } from '../content/scenarios';
import type { Coach, Debrief, Instruction } from '../rules/scenario/engine';

export type MissionMode = 'learn' | 'exam';

interface MissionState {
  active: MissionId | null;
  mode: MissionMode;
  instruction: Instruction | null;
  coach: Coach[];
  debrief: Debrief | null;
  voice: boolean;
}

export const useMissionStore = create<MissionState>(() => ({
  active: null,
  mode: 'learn',
  instruction: null,
  coach: [],
  debrief: null,
  voice: false,
}));

export const NO_MISSION = { active: null, instruction: null, coach: [], debrief: null };
