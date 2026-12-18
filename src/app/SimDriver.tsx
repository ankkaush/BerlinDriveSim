import { useFrame } from '@react-three/fiber';
import { controlsFromKeys, heldKeys } from '../input/keyboard';
import { useHudStore } from './hudStore';
import { session } from './session';

/** Runs the simulation before anything is drawn (negative priority). */
export function SimDriver() {
  useFrame((_, delta) => {
    const hit = session.update(delta, controlsFromKeys(heldKeys));
    const hud = useHudStore.getState();
    if (hit) hud.show('collision');
    const speedKmh = Math.round(Math.abs(session.state.speed) * 3.6);
    const { gear, handbrake } = session.state;
    if (speedKmh !== hud.speedKmh || gear !== hud.gear || handbrake !== hud.handbrake) {
      useHudStore.setState({ speedKmh, gear, handbrake });
    }
  }, -1);
  return null;
}
