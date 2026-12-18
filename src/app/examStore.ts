/** What the mock exam display needs. Kept apart so other modes can clear it. */
import { create } from 'zustand';
import type { ManoeuvreId } from '../content/manoeuvres/layouts';
import type { Count, ManoeuvreResult, Verdict } from '../rules/exam/mockExam';
import type { Instruction } from '../rules/scenario/engine';

export interface ExamReport {
  verdict: Verdict;
  endedEarly: boolean;
  drivenSeconds: number;
  plannedSeconds: number;
  events: Count[];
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
