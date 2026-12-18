import { useFrame } from '@react-three/fiber';
import { MathUtils, PerspectiveCamera, Vector3 } from 'three';
import { EYE, VIEW_PITCH } from '../../content/cars/compact';
import { useViewStore } from '../../app/viewStore';
import { observation, session } from '../../app/session';

const EYE_POSITION = new Vector3(...EYE);
/** Vertical field of view, and the narrowest the horizontal one may get. */
const FOV = 62;
const MIN_HORIZONTAL_FOV = 75;
const MAX_FOV = 95;
/** Narrower while glancing at a mirror, like the eye concentrating on it. */
const MIRROR_FOV = 30;
const CHASE = new Vector3(0, 3, 8.5);
const CHASE_TARGET = new Vector3(0, 0.8, -6);
const UP = new Vector3(0, 1, 0);
const scratch = new Vector3();
const origin = new Vector3();

export function CameraRig() {
  useFrame(({ camera }, delta) => {
    const pose = session.view;
    const { cameraMode, head } = useViewStore.getState();
    // Tall, narrow windows would otherwise cut off the sides of the road.
    if (camera instanceof PerspectiveCamera) {
      const needed = MathUtils.radToDeg(
        2 * Math.atan(Math.tan(MathUtils.degToRad(MIN_HORIZONTAL_FOV / 2)) / camera.aspect),
      );
      const mirror = cameraMode === 'cockpit' && observation.glancing?.startsWith('mirror');
      const goal = mirror ? MIRROR_FOV : Math.min(MAX_FOV, Math.max(FOV, needed));
      if (Math.abs(camera.fov - goal) > 0.01) {
        camera.fov = MathUtils.damp(camera.fov, goal, 10, delta);
        camera.updateProjectionMatrix();
      }
    }
    const toWorld = (local: Vector3) =>
      scratch.copy(local).applyAxisAngle(UP, pose.heading).add(origin.set(pose.x, 0, pose.z));

    if (cameraMode === 'chase') {
      camera.position.copy(toWorld(CHASE));
      camera.lookAt(toWorld(CHASE_TARGET));
      return;
    }

    camera.position.copy(toWorld(EYE_POSITION));
    camera.rotation.set(
      MathUtils.degToRad(head.pitch + VIEW_PITCH),
      pose.heading + MathUtils.degToRad(head.yaw),
      0,
      'YXZ',
    );
  });
  return null;
}
