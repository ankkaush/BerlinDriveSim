/** Progress, kept in this browser only. */
import { create } from 'zustand';
import { award, NEW_PROGRESS, parseProgress, type Award, type Outcome, type Progress } from '../rules/progress/progress';

const STORAGE_KEY = 'bds.progress';

function load(): Progress {
  try {
    return parseProgress(localStorage.getItem(STORAGE_KEY));
  } catch {
    return NEW_PROGRESS; // storage can be blocked
  }
}

function save(progress: Progress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // progress then lasts until the page is closed
  }
}

interface ProgressState {
  progress: Progress;
  /** What the attempt just finished earned. */
  last: Award | null;
}

export const useProgressStore = create<ProgressState>(() => ({ progress: load(), last: null }));

export function record(outcome: Outcome) {
  const result = award(useProgressStore.getState().progress, outcome);
  save(result.progress);
  useProgressStore.setState({ progress: result.progress, last: result.award });
}

export const clearLastAward = () => useProgressStore.setState({ last: null });

export function eraseProgress() {
  save(NEW_PROGRESS);
  useProgressStore.setState({ progress: NEW_PROGRESS, last: null });
}
