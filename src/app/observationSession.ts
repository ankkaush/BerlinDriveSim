/** The driver's head and observation log. No React and no Three.js. */
import { GLANCE_AIMS } from '../content/cars/compact';
import { classifyGaze, DEFAULT_GAZE_ZONES, type HeadPose } from '../sim/observation/gaze';
import {
  returnHead,
  startGlance,
  stepGlance,
  type Glance,
  type GlanceTarget,
} from '../sim/observation/glance';
import {
  EMPTY_LOG,
  trackGaze,
  type DrivingContext,
  type ObservationLog,
} from '../sim/observation/tracker';

export class ObservationSession {
  log: ObservationLog = EMPTY_LOG;
  private glance: Glance | null = null;
  private source: 'glance' | 'freeLook' = 'freeLook';

  /** The zone a key or button is currently turning the head to. */
  get glancing(): GlanceTarget | null {
    return this.glance?.target ?? null;
  }

  look(target: GlanceTarget) {
    if (this.glance?.target === target && this.glance.held) return;
    this.glance = startGlance(target);
  }

  release(target?: GlanceTarget) {
    if (this.glance && (!target || this.glance.target === target)) {
      this.glance = { ...this.glance, held: false };
    }
  }

  /** Returns where the head is now. `watching` is false in the outside view. */
  update(
    head: HeadPose,
    dragging: boolean,
    watching: boolean,
    context: DrivingContext,
    dt: number,
  ): HeadPose {
    let next = head;
    if (!watching) this.glance = null;
    if (this.glance) {
      this.source = 'glance';
      const step = stepGlance(head, this.glance, GLANCE_AIMS[this.glance.target], dt);
      next = step.head;
      this.glance = step.glance;
    } else if (dragging) {
      this.source = 'freeLook';
    } else {
      next = returnHead(head, dt);
    }
    const gaze = watching ? classifyGaze(next, DEFAULT_GAZE_ZONES) : null;
    this.log = trackGaze(this.log, gaze, this.source, context, dt);
    return next;
  }

  reset() {
    this.log = EMPTY_LOG;
    this.glance = null;
  }
}
