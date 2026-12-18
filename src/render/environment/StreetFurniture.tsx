import { useMemo } from 'react';
import type { District } from '../../content/maps/district';
import { textures } from '../materials/textures';
import { crownGeometry, trunkGeometry } from './foliage';
import { Instanced, type Placement } from './Instanced';
import { InstancedBoxes, type Box } from './InstancedBoxes';

const LEAVES = ['#6d9a46', '#7fa64e', '#5c8a40', '#8aa552', '#668f48'];

export function StreetFurniture({ district }: { district: District }) {
  const parts = useMemo(() => {
    const at = (list: { x: number; z: number }[], y: number): Placement[] =>
      list.map((p) => ({ position: [p.x, y, p.z] }));
    // Lamp heads reach from the post towards the road.
    const heads: Box[] = district.lamps.map((l) => ({
      position: [l.x - Math.cos(l.heading) * 0.35, 5.5, l.z + Math.sin(l.heading) * 0.35],
      size: [0.8, 0.14, 0.3],
      heading: l.heading,
    }));
    const stripes: Box[] = [];
    const boards: Box[] = district.barriers.map((b) => ({
      position: [b.x, 0.8, b.z],
      size: [b.width, 0.5, b.depth],
    }));
    for (const b of district.barriers) {
      const alongX = b.width > b.depth;
      for (let o = -4.5; o <= 4.5; o += 1.8) {
        stripes.push({
          position: [b.x + (alongX ? o : 0), 0.8, b.z + (alongX ? 0 : o)],
          size: alongX ? [0.9, 0.52, b.depth + 0.02] : [b.width + 0.02, 0.52, 0.9],
        });
      }
    }
    return {
      trunks: at(district.trees, 0),
      // Each tree is turned and sized a little differently.
      crowns: district.trees.map((t, i): Placement => {
        const scale = 1.05 + ((i * 37) % 11) / 40;
        return {
          position: [t.x, 3.95 + ((i * 13) % 5) / 14, t.z],
          heading: i * 2.4,
          scale: [scale, scale * (0.95 + ((i * 7) % 4) / 20), scale],
          tint: LEAVES[(i * 3) % LEAVES.length]!,
        };
      }),
      posts: at(district.lamps, 2.75),
      heads,
      boards,
      stripes,
    };
  }, [district]);

  const crown = useMemo(() => crownGeometry(), []);
  const trunk = useMemo(() => trunkGeometry(), []);

  return (
    <group>
      <Instanced items={parts.trunks} castShadow>
        <primitive object={trunk} attach="geometry" />
        <meshStandardMaterial color="#6e5844" map={textures.plaster()} />
      </Instanced>
      <Instanced items={parts.crowns} castShadow>
        <primitive object={crown} attach="geometry" />
        <meshStandardMaterial vertexColors roughness={1} />
      </Instanced>
      <Instanced items={parts.posts} castShadow>
        <cylinderGeometry args={[0.07, 0.1, 5.5, 8]} />
        <meshStandardMaterial color="#3d4247" metalness={0.5} roughness={0.5} />
      </Instanced>
      <InstancedBoxes boxes={parts.heads} color="#3d4247" />
      <InstancedBoxes boxes={parts.boards} color="#f2f2ee" castShadow />
      <InstancedBoxes boxes={parts.stripes} color="#c8281e" />
    </group>
  );
}
