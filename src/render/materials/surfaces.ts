/**
 * Textured materials for boxes and planes of any size. The texture is laid out in
 * world metres, so a long wall and a short one show stones of the same size.
 */
import { MeshStandardMaterial, type CanvasTexture } from 'three';
import { textures } from './textures';

interface Options {
  color: string;
  map: CanvasTexture;
  /** Metres covered by one repeat of the texture. */
  tile: number;
  roughness?: number;
  bump?: number;
}

function surface({ color, map, tile, roughness = 0.95, bump = 0 }: Options): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    color,
    map,
    roughness,
    ...(bump > 0 && { bumpMap: map, bumpScale: bump }),
  });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      {
        vec4 wp = vec4(transformed, 1.0);
        vec3 wn = objectNormal;
        #ifdef USE_INSTANCING
          wp = instanceMatrix * wp;
          wn = mat3(instanceMatrix) * wn;
        #endif
        wp = modelMatrix * wp;
        wn = abs(normalize(mat3(modelMatrix) * wn));
        vec2 worldUv = (wn.y > 0.5 ? wp.xz : wn.x > 0.5 ? wp.zy : wp.xy) / ${tile.toFixed(3)};
        #ifdef USE_MAP
          vMapUv = worldUv;
        #endif
        #ifdef USE_BUMPMAP
          vBumpMapUv = worldUv;
        #endif
      }`,
    );
  };
  material.customProgramCacheKey = () => `world-${tile}`;
  return material;
}

const cache = new Map<string, MeshStandardMaterial>();
const once = (key: string, options: () => Options) => {
  let material = cache.get(key);
  if (!material) cache.set(key, (material = surface(options())));
  return material;
};

export const surfaces = {
  asphalt: () => once('asphalt', () => ({ color: '#6c6b6a', map: textures.asphalt(), tile: 5, bump: 0.6 })),
  pavement: () => once('pavement', () => ({ color: '#b4b0a8', map: textures.slabs(), tile: 3.2, bump: 1.2 })),
  cycle: () => once('cycle', () => ({ color: '#a8574a', map: textures.setts(), tile: 2, bump: 0.8 })),
  kerb: () => once('kerb', () => ({ color: '#cfccc4', map: textures.granite(), tile: 2, roughness: 0.8 })),
  gutter: () => once('gutter', () => ({ color: '#77756f', map: textures.setts(), tile: 1.4, bump: 0.8 })),
  marking: () => once('marking', () => ({ color: '#f4f3ec', map: textures.worn(), tile: 2.5, roughness: 0.6 })),
  wall: (color: string) => {
    const material = once(`wall${color}`, () => ({ color, map: textures.plaster(), tile: 6, bump: 0.4 }));
    // Lets merged scenery draw every plaster colour in one go.
    const base = once('wall-any', () => ({ color: '#ffffff', map: textures.plaster(), tile: 6, bump: 0.4 }));
    base.vertexColors = true;
    material.userData.tint = { base, color };
    return material;
  },
  mosaic: () => once('mosaic', () => ({ color: '#a39c90', map: textures.mosaic(), tile: 2.2, bump: 1 })),
  granite: () => once('granite', () => ({ color: '#c3bdb1', map: textures.slabs(), tile: 2.6, bump: 0.8 })),
  brick: () => once('brick', () => ({ color: '#a05a43', map: textures.brick(), tile: 1.7, bump: 1 })),
  plinth: () => once('plinth', () => ({ color: '#8d857a', map: textures.slabs(), tile: 2.2, bump: 1.5 })),
  stone: () => once('stone', () => ({ color: '#ece6da', map: textures.plaster(), tile: 3 })),
  roof: (color: string) => once(`roof${color}`, () => ({ color, map: textures.roof(), tile: 3, bump: 1 })),
};
