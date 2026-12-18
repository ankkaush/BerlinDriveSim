/** Tree crown and trunk shapes. */
import { BufferAttribute, Color, CylinderGeometry, IcosahedronGeometry, Vector3, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const noise = (x: number, y: number, z: number) => {
  const v = Math.sin(x * 12.99 + y * 78.23 + z * 37.72) * 43758.5453;
  return v - Math.floor(v);
};

/** Clumps of leaves as [x, y, z, radius] around the crown's centre. */
const CLUMPS: readonly [number, number, number, number][] = [
  [0, 0, 0, 0.95],
  [0.65, -0.15, 0.2, 0.68],
  [-0.6, -0.2, -0.3, 0.72],
  [0.1, 0.62, -0.15, 0.66],
  [-0.2, 0.1, 0.68, 0.64],
  [0.25, -0.05, -0.72, 0.62],
  [-0.5, 0.45, 0.25, 0.5],
  [0.5, 0.4, 0.35, 0.48],
];

/** Ragged clumps, darker underneath, so that a crown has depth of its own. */
export function crownGeometry(): BufferGeometry {
  const leaf = new Color();
  const centre = new Vector3();
  return mergeGeometries(
    CLUMPS.map(([cx, cy, cz, radius]) => {
      const clump = new IcosahedronGeometry(radius, 1);
      const position = clump.getAttribute('position') as BufferAttribute;
      const colors = new Float32Array(position.count * 3);
      for (let i = 0; i < position.count; i++) {
        const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
        // Shared corners move together, because the noise depends only on the point.
        const stretch = 0.78 + noise(x + cx, y + cy, z + cz) * 0.42;
        position.setXYZ(i, x * stretch + cx, y * stretch + cy, z * stretch + cz);
        const height = Math.min(1, Math.max(0, (y * stretch + cy + 1.2) / 2.4));
        leaf.setRGB(1, 1, 1).multiplyScalar(0.42 + height * 0.5 + noise(z, x, y) * 0.3);
        colors.set([leaf.r, leaf.g, leaf.b], i * 3);
      }
      clump.setAttribute('color', new BufferAttribute(colors, 3));
      // Normals point out from the clump, so the light rolls over it instead of showing facets.
      const normal = clump.getAttribute('normal') as BufferAttribute;
      const out = new Vector3();
      for (let i = 0; i < position.count; i++) {
        out.fromBufferAttribute(position, i).sub(centre.set(cx, cy, cz)).normalize();
        normal.setXYZ(i, out.x, out.y, out.z);
      }
      return clump;
    }),
  );
}

export function trunkGeometry(): BufferGeometry {
  const stem = new CylinderGeometry(0.11, 0.18, 3, 9).translate(0, 1.5, 0);
  const limbs = [
    [0.55, 0],
    [-0.5, 2.2],
    [0.45, 4.3],
  ].map(([lean, turn]) =>
    new CylinderGeometry(0.035, 0.08, 1.4, 6).translate(0, 0.7, 0).rotateZ(lean!).rotateY(turn!).translate(0, 2.5, 0),
  );
  return mergeGeometries([stem, ...limbs]);
}
