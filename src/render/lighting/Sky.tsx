/**
 * A painted sky: blue above, hazy at the horizon, a sun and drifting cloud shapes.
 * Drawn at the far plane around whichever camera is looking, mirrors included.
 */
import { BackSide, Color, ShaderMaterial, SphereGeometry, Vector3 } from 'three';

export const HORIZON = '#c9d8e6';
const ZENITH = '#5b8fcb';
/** Towards the sun. Shared with the light, so shadows agree with the picture. */
export const SUN_DIRECTION = new Vector3(0.52, 0.66, 0.46).normalize();

export const skyGeometry = new SphereGeometry(1, 32, 16);
export const skyMaterial = new ShaderMaterial({
  side: BackSide,
  depthWrite: false,
  fog: false,
  uniforms: {
    zenith: { value: new Color(ZENITH) },
    horizon: { value: new Color(HORIZON) },
    sun: { value: SUN_DIRECTION },
  },
  vertexShader: `
    varying vec3 direction;
    void main() {
      direction = position;
      vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
      gl_Position = clip.xyww;
    }`,
  fragmentShader: `
    uniform vec3 zenith;
    uniform vec3 horizon;
    uniform vec3 sun;
    varying vec3 direction;

    float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
    }
    float fbm(vec2 p) {
      float sum = 0.0, amplitude = 0.5;
      for (int i = 0; i < 5; i++) { sum += amplitude * noise(p); p *= 2.03; amplitude *= 0.5; }
      return sum;
    }

    void main() {
      vec3 d = normalize(direction);
      float up = max(d.y, 0.0);
      vec3 color = mix(horizon, zenith, pow(up, 0.55));
      vec2 p = d.xz / (up + 0.18);
      float cloud = smoothstep(0.48, 0.78, fbm(p * 1.4)) * smoothstep(0.02, 0.22, up);
      color = mix(color, vec3(0.97, 0.97, 0.98), cloud * 0.85);
      float facing = max(dot(d, sun), 0.0);
      color += vec3(1.0, 0.92, 0.72) * (pow(facing, 900.0) * 2.0 + pow(facing, 12.0) * 0.18);
      gl_FragColor = vec4(color, 1.0);
      #include <colorspace_fragment>
    }`,
});

export function Sky() {
  return <mesh geometry={skyGeometry} material={skyMaterial} frustumCulled={false} renderOrder={-1} />;
}
