/** What the mock exam display needs. Kept apart so other modes can clear it. */
import { create } from 'zustand';
import type { ManoeuvreId } from '../content/manoeuvres/layouts';
import type { ManoeuvreResult } from '../rules/exam/mockExam';
import type { Classified } from '../rules/exam/report';
import type { Instruction } from '../rules/scenario/engine';

export interface ExamReport extends Classified {
  drivenSeconds: number;
  plannedSeconds: number;
  manoeuvres: ManoeuvreResult[];
}

interface ExamState {
  phase: 'off' | 'intro' | 'driving' | 'manoeuvre' | 'report';
  instruction: Instruction | null;
  secondsLeft: number;
  manoeuvres: ManoeuvreId[];
  index: number;
  stillMoving: boolean;
  report: ExamReport | null;
}

export const NO_EXAM: ExamState = {
  phase: 'off',
  instruction: null,
  secondsLeft: 0,
  manoeuvres: [],
  index: 0,
  stillMoving: false,
  report: null,
};

export const useExamStore = create<ExamState>(() => NO_EXAM);
