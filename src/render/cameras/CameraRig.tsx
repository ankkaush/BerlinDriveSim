import { useFrame } from '@react-three/fiber';
import { MathUtils, Vector3 } from 'three';
import { useViewStore } from '../../app/viewStore';
import type { VehiclePose } from '../../sim/vehicle/pose';

/** Driver's eye in car coordinates: left-hand drive. */
const EYE = new Vector3(-0.36, 1.27, 0.2);
const CHASE = new Vector3(0, 3, 8.5);
const CHASE_TARGET = new Vector3(0, 0.8, -6);
const UP = new Vector3(0, 1, 0);
const scratch = new Vector3();
const origin = new Vector3();

export function CameraRig({ pose }: { pose: VehiclePose }) {
  useFrame(({ camera }, delta) => {
    const { cameraMode, head, looking, setHead } = useViewStore.getState();
    const toWorld = (local: Vector3) =>
      scratch.copy(local).applyAxisAngle(UP, pose.heading).add(origin.set(pose.x, 0, pose.z));

    if (cameraMode === 'chase') {
      camera.position.copy(toWorld(CHASE));
      camera.lookAt(toWorld(CHASE_TARGET));
      return;
    }

    if (!looking && (head.yaw !== 0 || head.pitch !== 0)) {
      const keep = Math.exp(-8 * delta);
      const next = { yaw: head.yaw * keep, pitch: head.pitch * keep };
      setHead(Math.abs(next.yaw) + Math.abs(next.pitch) < 0.1 ? { yaw: 0, pitch: 0 } : next);
    }
    camera.position.copy(toWorld(EYE));
    camera.rotation.set(
      MathUtils.degToRad(head.pitch - 4),
      pose.heading + MathUtils.degToRad(head.yaw),
      0,
      'YXZ',
    );
  });
  return null;
}
