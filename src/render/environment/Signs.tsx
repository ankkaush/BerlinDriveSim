import { useEffect, useMemo } from 'react';
import { BackSide } from 'three';
import type { Sign, SignCode } from '../../content/maps/district';
import { drawSign } from './signArt';

const PLATE = 0.72;
const TOP = 2.5;

export function Signs({ signs }: { signs: Sign[] }) {
  const textures = useMemo(
    () => new Map([...new Set(signs.flatMap((s) => s.codes))].map((c) => [c, drawSign(c)])),
    [signs],
  );
  useEffect(() => () => textures.forEach((t) => t.dispose()), [textures]);
  const texture = (code: SignCode) => textures.get(code)!;

  return (
    <group>
      {signs.map((sign) => (
        <group
          key={`${sign.x}:${sign.z}:${sign.heading}`}
          position={[sign.x, 0, sign.z]}
          rotation-y={sign.heading}
        >
          <mesh position-y={TOP / 2} castShadow>
            <cylinderGeometry args={[0.035, 0.035, TOP, 8]} />
            <meshStandardMaterial color="#8b9095" metalness={0.4} roughness={0.5} />
          </mesh>
          {sign.codes.map((code, i) => (
            <group key={code} position={[0, TOP - i * PLATE, 0.05]}>
              <mesh>
                <planeGeometry args={[PLATE, PLATE]} />
                {/* Unlit and not tone mapped, so a sign is as legible from any side of the sun. */}
                <meshBasicMaterial map={texture(code)} alphaTest={0.5} color="#e8e8e8" toneMapped={false} />
              </mesh>
              {/* grey back */}
              <mesh>
                <planeGeometry args={[PLATE, PLATE]} />
                <meshBasicMaterial
                  map={texture(code)}
                  alphaTest={0.5}
                  side={BackSide}
                  color="#222426"
                />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}
