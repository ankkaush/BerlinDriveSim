import { useMemo } from 'react';
import type { Building } from '../../content/maps/district';
import { InstancedBoxes, type Box } from './InstancedBoxes';

const STOREY = 3.2;
const BAY = 2.4;

export function Buildings({ buildings }: { buildings: Building[] }) {
  const parts = useMemo(() => {
    const walls = new Map<string, Box[]>();
    const windows: Box[] = [];
    const frames: Box[] = [];
    const plinths: Box[] = [];
    const cornices: Box[] = [];
    for (const b of buildings) {
      const list = walls.get(b.color) ?? [];
      list.push({ position: [b.x, b.height / 2, b.z], size: [b.width, b.height, b.depth] });
      walls.set(b.color, list);

      // The street face, described as "along" it and "out" from it.
      const facesX = b.front.x !== 0;
      const length = facesX ? b.depth : b.width;
      const half = (facesX ? b.width : b.depth) / 2;
      const place = (along: number, y: number, out: number, w: number, h: number, d: number): Box => ({
        position: facesX
          ? [b.x + b.front.x * (half + out), y, b.z + along]
          : [b.x + along, y, b.z + b.front.z * (half + out)],
        size: facesX ? [d, h, w] : [w, h, d],
      });

      plinths.push(place(0, 1.6, 0.03, length - 0.15, 3.2, 0.06));
      cornices.push(place(0, b.height, 0.2, length, 0.35, 0.5));
      const columns = Math.floor((length - 1.2) / BAY);
      const first = -((columns - 1) * BAY) / 2;
      for (let y = 1.7; y < b.height - 1; y += STOREY) {
        for (let c = 0; c < columns; c++) {
          const along = first + c * BAY;
          frames.push(place(along, y, 0.08, 1.25, 1.85, 0.06));
          windows.push(place(along, y, 0.12, 1.05, 1.65, 0.04));
        }
      }
    }
    return { walls: [...walls], windows, frames, plinths, cornices };
  }, [buildings]);

  return (
    <group>
      {parts.walls.map(([color, boxes]) => (
        <InstancedBoxes key={color} boxes={boxes} color={color} roughness={0.95} castShadow />
      ))}
      <InstancedBoxes boxes={parts.plinths} color="#77716a" />
      <InstancedBoxes boxes={parts.cornices} color="#e6e1d6" castShadow />
      <InstancedBoxes boxes={parts.frames} color="#f0eee8" />
      <InstancedBoxes boxes={parts.windows} color="#2b3a47" roughness={0.25} />
    </group>
  );
}
