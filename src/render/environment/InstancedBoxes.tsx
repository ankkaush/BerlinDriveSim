import { useLayoutEffect, useRef } from 'react';
import { InstancedMesh, Object3D } from 'three';

export interface Box {
  position: [number, number, number];
  size: [number, number, number];
}

/** Many boxes of one material in a single draw call. */
export function InstancedBoxes({
  boxes,
  color,
  roughness = 0.9,
  castShadow = false,
}: {
  boxes: Box[];
  color: string;
  roughness?: number;
  castShadow?: boolean;
}) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new Object3D();
    boxes.forEach((box, i) => {
      dummy.position.set(...box.position);
      dummy.scale.set(...box.size);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [boxes]);

  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, boxes.length]}
      castShadow={castShadow}
      receiveShadow
    >
      <boxGeometry />
      <meshStandardMaterial color={color} roughness={roughness} />
    </instancedMesh>
  );
}
