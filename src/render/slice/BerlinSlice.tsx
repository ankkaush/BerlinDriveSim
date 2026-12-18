import { useEffect, useMemo } from 'react';
import type { District } from '../../content/maps/district';
import { inSlice } from './area';
import { Batch } from './batch';
import { house } from './houses';
import { street } from './street';

/** The detailed version of the first junction. Scenery only, apart from what the district lists as solid. */
export function BerlinSlice({ district }: { district: District }) {
  const parts = useMemo(() => {
    const batch = new Batch();
    district.buildings.filter(inSlice).forEach((b, i) => house(batch, b, i, district.buildings));
    street(batch, district);
    return batch.parts();
  }, [district]);
  useEffect(() => () => parts.forEach((part) => part.geometry.dispose()), [parts]);

  return (
    <group>
      {parts.map((part) => (
        <mesh
          key={part.geometry.uuid}
          geometry={part.geometry}
          material={part.material}
          castShadow={part.shadow}
          receiveShadow
        />
      ))}
    </group>
  );
}
