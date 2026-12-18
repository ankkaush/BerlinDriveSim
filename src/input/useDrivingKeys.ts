import { useEffect } from 'react';
import { indicate, lookAt, lookAway, reset, shift, toggleHandbrake } from '../app/actions';
import { GEAR_KEYS, GLANCE_KEYS, heldKeys } from './keyboard';
import { releaseVirtualInput } from './virtualInput';

const ACTIONS: Readonly<Record<string, () => void>> = {
  KeyQ: () => indicate('left'),
  KeyE: () => indicate('right'),
  Space: toggleHandbrake,
  Backspace: reset,
};

const USED = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  ...Object.keys(ACTIONS),
  ...Object.keys(GEAR_KEYS),
  ...Object.keys(GLANCE_KEYS),
]);

export function useDrivingKeys() {
  useEffect(() => {
    const release = () => {
      heldKeys.clear();
      releaseVirtualInput();
      lookAway();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      // Browser shortcuts stay with the browser. macOS also swallows key-ups while Cmd is held.
      if (event.metaKey || event.ctrlKey || event.altKey) return release();
      heldKeys.add(event.code);
      if (!USED.has(event.code)) return;
      event.preventDefault(); // stops Space pressing a focused button
      if (event.repeat) return;
      const gear = GEAR_KEYS[event.code];
      if (gear) shift(gear);
      const glance = GLANCE_KEYS[event.code];
      if (glance) lookAt(glance);
      ACTIONS[event.code]?.();
    };
    const onKeyUp = (event: KeyboardEvent) => {
      heldKeys.delete(event.code);
      const glance = GLANCE_KEYS[event.code];
      if (glance) lookAway(glance);
      if (event.code === 'Space') event.preventDefault();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', release);
    return () => {
      release();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', release);
    };
  }, []);
}
