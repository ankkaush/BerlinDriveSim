import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { Color, InstancedMesh, Object3D } from 'three';

export interface Placement {
  position: [number, number, number];
  /** Radians around y. */
  heading?: number;
  /** Radians around the object's own z axis. */
  roll?: number;
  scale?: [number, number, number];
  /** Multiplies the material colour, for variety between copies. */
  tint?: string;
}

/** Many copies of one shape and material in a single draw call. */
export function Instanced({
  items,
  castShadow = false,
  children,
}: {
  items: Placement[];
  castShadow?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new Object3D();
    dummy.rotation.order = 'YXZ';
    items.forEach((item, i) => {
      dummy.position.set(...item.position);
      dummy.rotation.set(0, item.heading ?? 0, item.roll ?? 0);
      dummy.scale.set(...(item.scale ?? [1, 1, 1]));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      if (item.tint) mesh.setColorAt(i, new Color(item.tint));
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [items]);

  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, items.length]}
      castShadow={castShadow}
      receiveShadow
    >
      {children}
    </instancedMesh>
  );
}
