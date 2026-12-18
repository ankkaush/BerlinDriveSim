/**
 * Gathers many small static shapes and merges them into one mesh per material, so that a
 * detailed street costs few draw calls (the mirrors draw everything again).
 */
import { BoxGeometry, BufferAttribute, Color, Matrix4, type BufferGeometry, type Material } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface Part {
  geometry: BufferGeometry;
  material: Material;
  shadow: boolean;
}

/**
 * Marks a material that differs from others only in colour. Its shapes are painted vertex by
 * vertex and drawn together with the shared material.
 */
export interface Tint {
  base: Material;
  color: string;
}

export class Batch {
  private readonly groups = new Map<string, { material: Material; shadow: boolean; list: BufferGeometry[] }>();

  /** Takes ownership of the geometry. */
  add(material: Material, geometry: BufferGeometry, matrix?: Matrix4, shadow = false): void {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    if (matrix) flat.applyMatrix4(matrix);
    const tint = material.userData.tint as Tint | undefined;
    if (tint) {
      const { r, g, b } = new Color(tint.color);
      const count = flat.getAttribute('position').count;
      const colors = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) colors.set([r, g, b], i * 3);
      flat.setAttribute('color', new BufferAttribute(colors, 3));
      material = tint.base;
      // One shadow setting for all of them, so that they stay one mesh.
      shadow = true;
    }
    const key = `${material.uuid}:${shadow}`;
    let group = this.groups.get(key);
    if (!group) this.groups.set(key, (group = { material, shadow, list: [] }));
    group.list.push(flat);
  }

  box(material: Material, x: number, y: number, z: number, w: number, h: number, d: number, matrix?: Matrix4, shadow = false): void {
    const geometry = new BoxGeometry(w, h, d).translate(x, y, z);
    this.add(material, geometry, matrix, shadow);
  }

  parts(): Part[] {
    return [...this.groups.values()].map(({ material, shadow, list }) => ({
      geometry: mergeGeometries(list),
      material,
      shadow,
    }));
  }
}

/** A frame standing at (x, z) and turned about the vertical. */
export const frame = (x: number, z: number, turn: number) => new Matrix4().makeRotationY(turn).setPosition(x, 0, z);
