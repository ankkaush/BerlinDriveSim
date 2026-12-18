import { useEffect } from 'react';
import { useHudStore } from '../app/hudStore';
import { session } from '../app/session';
import { GEAR_KEYS, heldKeys } from './keyboard';

const USED = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'Backspace', ...Object.keys(GEAR_KEYS)]);

export function useDrivingKeys() {
  useEffect(() => {
    const release = () => heldKeys.clear();
    const onKeyDown = (event: KeyboardEvent) => {
      // Browser shortcuts stay with the browser. macOS also swallows key-ups while Cmd is held.
      if (event.metaKey || event.ctrlKey || event.altKey) return release();
      heldKeys.add(event.code);
      if (!USED.has(event.code)) return;
      event.preventDefault(); // stops Space pressing a focused button
      if (event.repeat) return;
      const gear = GEAR_KEYS[event.code];
      if (gear) {
        const refused = session.shift(gear);
        if (refused) useHudStore.getState().show(refused);
      }
      if (event.code === 'Space') session.toggleHandbrake();
      if (event.code === 'Backspace') session.reset();
    };
    const onKeyUp = (event: KeyboardEvent) => {
      heldKeys.delete(event.code);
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
