import { useFrame } from '@react-three/fiber';
import { controlsFromKeys, heldKeys } from '../input/keyboard';
import { mergeControls, virtualInput } from '../input/virtualInput';
import type { GlanceTarget } from '../sim/observation/glance';
import { secondsSinceCheck } from '../sim/observation/tracker';
import { indicatorLit } from '../sim/vehicle/indicators';
import { demoPilot } from './demo';
import { useHudStore } from './hudStore';
import { observation, session, world } from './session';
import { useViewStore } from './viewStore';

/** How long a zone stays marked as checked on screen. A display choice, not a rule. */
const SHOW_CHECKED_SECONDS = 4;
const TARGETS: GlanceTarget[] = [
  'shoulderLeft',
  'mirrorLeft',
  'mirrorInterior',
  'mirrorRight',
  'shoulderRight',
];
const round = (v: number) => Math.round(v * 100) / 100;

/** Runs the simulation before anything is drawn (negative priority). */
export function SimDriver() {
  useFrame((_, delta) => {
    const hit = session.update(delta, mergeControls(controlsFromKeys(heldKeys), virtualInput));
    const state = session.state;

    const view = useViewStore.getState();
    const head = observation.update(
      view.head,
      view.looking,
      view.cameraMode === 'cockpit',
      { speed: state.speed, gear: state.gear, indicator: state.indicator },
      Math.min(delta, 0.1),
    );
    if (head !== view.head && (head.yaw !== view.head.yaw || head.pitch !== view.head.pitch)) {
      view.setHead(head);
    }

    // The demo driver turns its head into corners, so that the film is not a fixed stare ahead.
    const pilot = demoPilot();
    if (pilot?.running) useViewStore.setState({ head: { yaw: pilot.lookYaw, pitch: 0 }, looking: true });

    const hud = useHudStore.getState();
    if (hit) hud.show('collision');
    if (world.events !== hud.events) useHudStore.setState({ events: world.events });
    const recentlyChecked = Object.fromEntries(
      TARGETS.map((t) => {
        const age = secondsSinceCheck(observation.log, t);
        return [t, age !== null && age < SHOW_CHECKED_SECONDS];
      }),
    );
    const next = {
      speedKmh: Math.round(Math.abs(state.speed) * 3.6),
      gear: state.gear,
      handbrake: state.handbrake,
      indicator: state.indicator,
      indicatorLit: indicatorLit(state),
      throttle: round(state.throttle),
      brake: round(state.brake),
      steering: round(state.steering),
    };
    const changed = (Object.keys(next) as (keyof typeof next)[]).some((k) => next[k] !== hud[k]);
    const checksChanged = TARGETS.some((t) => recentlyChecked[t] !== !!hud.recentlyChecked[t]);
    if (changed || checksChanged) {
      useHudStore.setState(checksChanged ? { ...next, recentlyChecked } : next);
    }
  }, -1);
  return null;
}
