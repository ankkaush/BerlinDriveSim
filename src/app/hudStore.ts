import { create } from 'zustand';
import type { DrivingEvent } from '../rules/driving/monitor';
import type { GlanceTarget } from '../sim/observation/glance';
import type { Indicator } from '../sim/vehicle/indicators';
import type { Gear, ShiftRefusal } from '../sim/vehicle/vehicle';

export type HudMessage = ShiftRefusal | 'collision';

export interface HudReadout {
  speedKmh: number;
  gear: Gear;
  handbrake: boolean;
  indicator: Indicator;
  indicatorLit: boolean;
  throttle: number;
  brake: number;
  steering: number;
  /** Zones checked within the last few seconds. */
  recentlyChecked: Partial<Record<GlanceTarget, boolean>>;
}

interface HudState extends HudReadout {
  message: HudMessage | null;
  events: readonly DrivingEvent[];
  show: (message: HudMessage) => void;
}

let timer: ReturnType<typeof setTimeout> | undefined;

/** A copy of what the on-screen display needs. The simulation stays the source of truth. */
export const useHudStore = create<HudState>((set) => ({
  speedKmh: 0,
  gear: 'P',
  handbrake: true,
  indicator: 'off',
  indicatorLit: false,
  throttle: 0,
  brake: 0,
  steering: 0,
  recentlyChecked: {},
  message: null,
  events: [],
  show: (message) => {
    clearTimeout(timer);
    set({ message });
    timer = setTimeout(() => set({ message: null }), 3000);
  },
}));
