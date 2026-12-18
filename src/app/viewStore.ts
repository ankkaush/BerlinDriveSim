import { create } from 'zustand';
import { clampHeadPose, FORWARD, type HeadPose } from '../sim/observation/gaze';

export type CameraMode = 'cockpit' | 'chase';

interface ViewState {
  cameraMode: CameraMode;
  head: HeadPose;
  looking: boolean;
  /** Mirror pictures laid over the screen. */
  screenMirrors: boolean;
  toggleScreenMirrors: () => void;
  toggleCamera: () => void;
  setLooking: (looking: boolean) => void;
  turnHead: (deltaYaw: number, deltaPitch: number) => void;
  setHead: (head: HeadPose) => void;
}

export const useViewStore = create<ViewState>((set) => ({
  cameraMode: 'cockpit',
  head: FORWARD,
  looking: false,
  screenMirrors: true,
  toggleScreenMirrors: () => set((s) => ({ screenMirrors: !s.screenMirrors })),
  toggleCamera: () =>
    set((s) => ({ cameraMode: s.cameraMode === 'cockpit' ? 'chase' : 'cockpit', head: FORWARD })),
  setLooking: (looking) => set({ looking }),
  turnHead: (dy, dp) =>
    set((s) => ({ head: clampHeadPose({ yaw: s.head.yaw + dy, pitch: s.head.pitch + dp }) })),
  setHead: (head) => set({ head }),
}));
