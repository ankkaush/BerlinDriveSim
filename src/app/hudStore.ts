import { create } from 'zustand';
import type { Gear, ShiftRefusal } from '../sim/vehicle/vehicle';

export type HudMessage = ShiftRefusal | 'collision';

interface HudState {
  speedKmh: number;
  gear: Gear;
  handbrake: boolean;
  message: HudMessage | null;
  show: (message: HudMessage) => void;
}

let timer: ReturnType<typeof setTimeout> | undefined;

/** Only the few values the on-screen display needs; updated when they change. */
export const useHudStore = create<HudState>((set) => ({
  speedKmh: 0,
  gear: 'P',
  handbrake: true,
  message: null,
  show: (message) => {
    clearTimeout(timer);
    set({ message });
    timer = setTimeout(() => set({ message: null }), 3000);
  },
}));
