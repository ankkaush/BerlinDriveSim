/** Everything a key or an on-screen button can do, so both behave identically. */
import { releaseVirtualInput } from '../input/virtualInput';
import type { GlanceTarget } from '../sim/observation/glance';
import type { Gear } from '../sim/vehicle/vehicle';
import { useExamStore } from './examStore';
import { useHudStore } from './hudStore';
import { observation, session } from './session';
import { useViewStore } from './viewStore';

export function shift(gear: Gear) {
  const refused = session.shift(gear);
  if (refused) useHudStore.getState().show(refused);
}

export const toggleHandbrake = () => session.toggleHandbrake();

export const indicate = (side: 'left' | 'right') => session.toggleIndicator(side);

export function lookAt(target: GlanceTarget) {
  if (useViewStore.getState().cameraMode !== 'cockpit') useViewStore.getState().toggleCamera();
  observation.look(target);
}

export const lookAway = (target?: GlanceTarget) => observation.release(target);

export function reset() {
  // An exam cannot be restarted part-way; it can only be abandoned.
  if (useExamStore.getState().phase !== 'off') return;
  releaseVirtualInput();
  observation.reset();
  session.reset();
}
