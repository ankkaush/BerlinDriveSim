/**
 * Working mirrors: each has its own rear-facing camera fixed to the car, drawn to
 * a texture every frame. A fixed viewpoint, so the picture does not shift with the
 * driver's head as a real mirror would.
 *
 * The pictures are also laid over the screen, so that they can be seen in the outside
 * view and without turning the head: from the driver's seat the right mirror only, and
 * all three, larger, while in reverse.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import {
  Mesh,
  MeshBasicMaterial,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  WebGLRenderTarget,
  type WebGLRenderer,
  type Group,
  type PerspectiveCamera,
} from 'three';
import { session } from '../../app/session';
import { useViewStore } from '../../app/viewStore';
import { EYE, MIRRORS, mirrorViewRotation, type MirrorSpec } from '../../content/cars/compact';

const PIXELS_PER_METRE = 1800;
const HOUSING = '#22252a';
/** Screen pictures, CSS pixels on a 1440 px wide window. */
const SIDE_WIDTH = 230;
const CENTRE_WIDTH = 340;
const REVERSING_SCALE = 1.35;
/** Clear of the header readout and of the driving controls. */
const TOP = 232;
const BOTTOM = 165;
const EDGE = 12;
const FRAME = 4;

function facingDriver([x, y, z]: MirrorSpec['position']): [number, number, number, 'YXZ'] {
  const dx = EYE[0] - x;
  const dy = EYE[1] - y;
  const dz = EYE[2] - z;
  return [-Math.atan2(dy, Math.hypot(dx, dz)), Math.atan2(dx, dz), 0, 'YXZ'];
}

interface Screen {
  scene: Scene;
  camera: OrthographicCamera;
  panels: { back: Mesh; picture: Mesh }[];
}

/** The mirror pictures over the finished frame. */
function drawOnScreen(
  gl: WebGLRenderer,
  screen: Screen,
  size: { width: number; height: number },
  inside: boolean,
) {
  const reversing = session.view.gear === 'R';
  const scale =
    Math.min(1.25, Math.max(0.55, size.width / 1440)) * (reversing ? REVERSING_SCALE : 1);
  const { camera: flat, panels } = screen;
  flat.right = size.width;
  flat.top = size.height;
  flat.updateProjectionMatrix();
  panels.forEach(({ back, picture }, i) => {
    const { id, size: [mw, mh] } = MIRRORS[i]!;
    const w = (id === 'mirrorInterior' ? CENTRE_WIDTH : SIDE_WIDTH) * scale;
    const h = (w * mh) / mw;
    back.visible = picture.visible = !inside || reversing || id === 'mirrorRight';
    const x =
      id === 'mirrorLeft' ? EDGE + w / 2 : id === 'mirrorRight' ? size.width - EDGE - w / 2 : size.width / 2;
    const y = id === 'mirrorInterior' ? size.height - TOP - h / 2 : BOTTOM + h / 2;
    picture.position.set(x, y, 0);
    picture.scale.set(w, h, 1);
    back.position.set(x, y, 0);
    back.scale.set(w + FRAME * 2, h + FRAME * 2, 1);
  });
  const clear = gl.autoClear;
  gl.autoClear = false;
  gl.render(screen.scene, flat);
  gl.autoClear = clear;
}

/** `shell` is the outside of the car, which the interior mirror would otherwise see from within. */
export function Mirrors({ inside, shell }: { inside: boolean; shell: RefObject<Group | null> }) {
  const glass = useRef<Group>(null);
  const cameras = useRef<(PerspectiveCamera | null)[]>([]);
  const drawn = useRef(false);

  const targets = useMemo(
    () =>
      MIRRORS.map(({ size: [w, h] }) => {
        const target = new WebGLRenderTarget(
          Math.round(w * PIXELS_PER_METRE),
          Math.round(h * PIXELS_PER_METRE),
          { samples: 2 },
        );
        // A mirror shows left and right swapped compared with a camera.
        target.texture.repeat.x = -1;
        target.texture.offset.x = 1;
        return target;
      }),
    [],
  );
  useEffect(() => () => targets.forEach((t) => t.dispose()), [targets]);

  const screen = useMemo(() => {
    const plane = new PlaneGeometry(1, 1);
    const frame = new MeshBasicMaterial({ color: HOUSING, depthTest: false, depthWrite: false });
    const scene = new Scene();
    const panels = targets.map((target) => {
      const glass = new MeshBasicMaterial({ map: target.texture, depthTest: false, depthWrite: false });
      const back = new Mesh(plane, frame);
      const picture = new Mesh(plane, glass);
      back.renderOrder = 0;
      picture.renderOrder = 1;
      scene.add(back, picture);
      return { back, picture, glass };
    });
    return { scene, camera: new OrthographicCamera(0, 1, 1, 0, -1, 1), panels, plane, frame };
  }, [targets]);
  useEffect(
    () => () => {
      screen.plane.dispose();
      screen.frame.dispose();
      screen.panels.forEach((p) => p.glass.dispose());
    },
    [screen],
  );

  // After the car has moved (-0.8), before the main picture is drawn.
  useFrame(({ gl, scene }) => {
    const surfaces = glass.current;
    const shadows = gl.shadowMap.autoUpdate;
    // Reuse the shadow map after the first frame; recomputing it three times is waste.
    gl.shadowMap.autoUpdate = !drawn.current;
    if (surfaces) surfaces.visible = false;
    targets.forEach((target, i) => {
      const camera = cameras.current[i];
      if (!camera) return;
      const hidden = MIRRORS[i]!.id === 'mirrorInterior' ? shell.current : null;
      if (hidden) hidden.visible = false;
      gl.setRenderTarget(target);
      gl.render(scene, camera);
      if (hidden) hidden.visible = true;
    });
    gl.setRenderTarget(null);
    if (surfaces) surfaces.visible = true;
    gl.shadowMap.autoUpdate = shadows;
    drawn.current = true;
  }, -0.5);

  // A positive priority takes over drawing: the world first, then the mirror pictures.
  useFrame(({ gl, scene, camera, size }) => {
    gl.render(scene, camera);
    if (useViewStore.getState().screenMirrors) drawOnScreen(gl, screen, size, inside);
  }, 1);

  return (
    <group>
      {MIRRORS.map((mirror, i) => (
        <perspectiveCamera
          key={mirror.id}
          ref={(camera) => {
            cameras.current[i] = camera;
          }}
          position={[...mirror.position]}
          rotation={[...mirrorViewRotation(mirror), 'YXZ']}
          args={[mirror.fov, mirror.size[0] / mirror.size[1], 0.15, 250]}
        />
      ))}
      <group ref={glass} visible={inside}>
        {inside && MIRRORS.map(({ id, position, size: [w, h] }, i) => (
          <group key={id} position={[...position]} rotation={facingDriver(position)}>
            <mesh position-z={-0.018}>
              <boxGeometry args={[w + 0.022, h + 0.022, 0.03]} />
              <meshStandardMaterial color={HOUSING} roughness={0.6} />
            </mesh>
            <mesh>
              <planeGeometry args={[w, h]} />
              <meshBasicMaterial map={targets[i]!.texture} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
