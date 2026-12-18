/** The car shape for moving traffic and the outside view. */
import { useMemo } from 'react';
import { contactGeometry, contactMaterial } from '../environment/contactShadows';
import { carParts, paintMaterial } from './carModel';

export function CarShell({ color }: { color: string }) {
  const paint = useMemo(() => paintMaterial(color), [color]);
  return (
    <group>
      {carParts().map((part) => (
        <mesh
          key={part.name}
          geometry={part.geometry}
          material={part.material ?? paint}
          castShadow={part.shadow}
          receiveShadow
        />
      ))}
      <mesh geometry={contactGeometry} material={contactMaterial()} position-y={0.016} scale={[2.5, 1, 5.1]} />
    </group>
  );
}
