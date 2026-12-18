import type { GlanceTarget } from '../sim/observation/glance';
import type { ControlInput, Gear } from '../sim/vehicle/vehicle';

/** Physical key codes (`KeyboardEvent.code`), so the layout does not matter. */
export const heldKeys = new Set<string>();

export const GEAR_KEYS: Readonly<Record<string, Gear>> = {
  Digit1: 'P',
  Digit2: 'R',
  Digit3: 'N',
  Digit4: 'D',
  Numpad1: 'P',
  Numpad2: 'R',
  Numpad3: 'N',
  Numpad4: 'D',
};

/** Hold to look. Mirrors are on the arrow keys, shoulder checks just beside them. */
export const GLANCE_KEYS: Readonly<Record<string, GlanceTarget>> = {
  ArrowUp: 'mirrorInterior',
  ArrowLeft: 'mirrorLeft',
  ArrowRight: 'mirrorRight',
  Comma: 'shoulderLeft',
  Period: 'shoulderRight',
};

/** How far a key presses a pedal; holding Shift presses it fully. */
export const KEY_PEDAL = { throttle: 0.55, brake: 0.6, full: 1 } as const;

export function controlsFromKeys(keys: ReadonlySet<string>): ControlInput {
  const full = keys.has('ShiftLeft') || keys.has('ShiftRight');
  return {
    throttle: keys.has('KeyW') ? (full ? KEY_PEDAL.full : KEY_PEDAL.throttle) : 0,
    brake: keys.has('KeyS') ? (full ? KEY_PEDAL.full : KEY_PEDAL.brake) : 0,
    steer: (keys.has('KeyA') ? 1 : 0) - (keys.has('KeyD') ? 1 : 0),
  };
}
