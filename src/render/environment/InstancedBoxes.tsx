import { Instanced, type Placement } from './Instanced';

export interface Box {
  position: [number, number, number];
  size: [number, number, number];
  heading?: number;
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
  const items: Placement[] = boxes.map((b) => ({
    position: b.position,
    scale: b.size,
    ...(b.heading !== undefined && { heading: b.heading }),
  }));
  return (
    <Instanced items={items} castShadow={castShadow}>
      <boxGeometry />
      <meshStandardMaterial color={color} roughness={roughness} />
    </Instanced>
  );
}
