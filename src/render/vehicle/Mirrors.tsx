/**
 * Working mirrors: each has its own rear-facing camera fixed to the car, drawn to
 * a texture every frame. A fixed viewpoint, so the picture does not shift with the
 * driver's head as a real mirror would.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { WebGLRenderTarget, type Group, type PerspectiveCamera } from 'three';
import { EYE, MIRRORS, mirrorViewRotation, type MirrorSpec } from '../../content/cars/compact';

const PIXELS_PER_METRE = 1800;
const HOUSING = '#22252a';

function facingDriver([x, y, z]: MirrorSpec['position']): [number, number, number, 'YXZ'] {
  const dx = EYE[0] - x;
  const dy = EYE[1] - y;
  const dz = EYE[2] - z;
  return [-Math.atan2(dy, Math.hypot(dx, dz)), Math.atan2(dx, dz), 0, 'YXZ'];
}

export function Mirrors() {
  const glass = useRef<Group>(null);
  const cameras = useRef<(PerspectiveCamera | null)[]>([]);
  const drawn = useRef(false);

  const targets = useMemo(
    () =>
      MIRRORS.map(({ size: [w, h] }) => {
        const target = new WebGLRenderTarget(
          Math.round(w * PIXELS_PER_METRE),
          Math.round(h * PIXELS_PER_METRE),
          { samples: 2 },
        );
        // A mirror shows left and right swapped compared with a camera.
        target.texture.repeat.x = -1;
        target.texture.offset.x = 1;
        return target;
      }),
    [],
  );
  useEffect(() => () => targets.forEach((t) => t.dispose()), [targets]);

  // After the car has moved (-0.8), before the main picture is drawn.
  useFrame(({ gl, scene }) => {
    const surfaces = glass.current;
    if (!surfaces) return;
    const shadows = gl.shadowMap.autoUpdate;
    // Reuse the shadow map after the first frame; recomputing it three times is waste.
    gl.shadowMap.autoUpdate = !drawn.current;
    surfaces.visible = false;
    targets.forEach((target, i) => {
      const camera = cameras.current[i];
      if (!camera) return;
      gl.setRenderTarget(target);
      gl.render(scene, camera);
    });
    gl.setRenderTarget(null);
    surfaces.visible = true;
    gl.shadowMap.autoUpdate = shadows;
    drawn.current = true;
  }, -0.5);

  return (
    <group>
      {MIRRORS.map((mirror, i) => (
        <perspectiveCamera
          key={mirror.id}
          ref={(camera) => {
            cameras.current[i] = camera;
          }}
          position={[...mirror.position]}
          rotation={[...mirrorViewRotation(mirror), 'YXZ']}
          args={[mirror.fov, mirror.size[0] / mirror.size[1], 0.15, 250]}
        />
      ))}
      <group ref={glass}>
        {MIRRORS.map(({ id, position, size: [w, h] }, i) => (
          <group key={id} position={[...position]} rotation={facingDriver(position)}>
            <mesh position-z={-0.018}>
              <boxGeometry args={[w + 0.022, h + 0.022, 0.03]} />
              <meshStandardMaterial color={HOUSING} roughness={0.6} />
            </mesh>
            <mesh>
              <planeGeometry args={[w, h]} />
              <meshBasicMaterial map={targets[i]!.texture} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
