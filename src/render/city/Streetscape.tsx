import { useEffect, useMemo } from 'react';
import type { District } from '../../content/maps/district';
import { Batch } from './batch';
import { house } from './houses';
import { kindAt } from './places';
import { street } from './street';

/** Houses, pavements and street furniture. Scenery only, apart from what the district lists as solid. */
export function Streetscape({ district }: { district: District }) {
  const parts = useMemo(() => {
    const batch = new Batch();
    // Shops are handed out in turn, so that neighbours run different businesses.
    let shop = 0;
    const nextShop = () => shop++;
    district.buildings.forEach((b, i) => {
      // A point in the road the house faces.
      const kind = kindAt(b.x + b.front.x * (b.width / 2 + 11), b.z + b.front.z * (b.depth / 2 + 11));
      house(batch, b, i, district.buildings, kind, nextShop);
    });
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
