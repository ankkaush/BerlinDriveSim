import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { MIRRORS, mirrorViewRotation, type MirrorId } from '../../content/cars/compact';

/** Where a point (car coordinates) appears in the mirror: -1 left edge .. 1 right edge. */
function seenAt(id: MirrorId, point: [number, number, number]): number | null {
  const mirror = MIRRORS.find((m) => m.id === id)!;
  const camera = new PerspectiveCamera(mirror.fov, mirror.size[0] / mirror.size[1], 0.15, 250);
  camera.position.set(...mirror.position);
  camera.rotation.set(...mirrorViewRotation(mirror), 'YXZ');
  camera.updateMatrixWorld();
  const p = new Vector3(...point).project(camera);
  const visible = Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1 && p.z < 1;
  return visible ? -p.x : null; // the picture is flipped, as in a real mirror
}

describe('mirror views', () => {
  it('keeps right on the right in the rear-view mirror', () => {
    expect(seenAt('mirrorInterior', [2, 0.8, 20])).toBeGreaterThan(0);
    expect(seenAt('mirrorInterior', [-2, 0.8, 20])).toBeLessThan(0);
  });

  it('shows traffic behind on its own side only', () => {
    expect(seenAt('mirrorLeft', [-3.5, 0.8, 15])).not.toBeNull();
    expect(seenAt('mirrorLeft', [3.5, 0.8, 15])).toBeNull();
    expect(seenAt('mirrorRight', [3.5, 0.8, 15])).not.toBeNull();
    expect(seenAt('mirrorRight', [-3.5, 0.8, 15])).toBeNull();
  });

  it('leaves a blind spot alongside, which needs a shoulder check', () => {
    const alongside: [number, number, number] = [-3.25, 0.8, 1.2];
    for (const mirror of MIRRORS) expect(seenAt(mirror.id, alongside)).toBeNull();
  });
});
