import * as THREE from 'three/webgpu';
import { CLOTH, INK, paintTablecloth, TILE_M, TILE_PX } from './tableclothPattern';

const SIZE = { width: 1.6, depth: 3 };

/** The pattern as a repeating texture; plain cloth where there is no canvas to paint on (tests). */
function clothMaterial(): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
  const canvas = typeof document === 'undefined' ? null : document.createElement('canvas');
  const ctx = canvas?.getContext('2d') ?? null;
  if (!canvas || !ctx) {
    material.color.set(CLOTH);
    return material;
  }
  canvas.width = TILE_PX.width;
  canvas.height = TILE_PX.height;
  paintTablecloth(ctx);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8; // stays crisp where the table runs away from the camera
  texture.repeat.set(SIZE.width / TILE_M.width, SIZE.depth / TILE_M.height);
  material.map = texture;
  return material;
}

/**
 * A patterned cloth laid on the table under the vase, with a blue hem. It is narrower than the table,
 * so the wood shows at its sides and it reads as cloth. It stays put while the bouquet turns.
 */
export function createTablecloth(): THREE.Group {
  const group = new THREE.Group();
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(SIZE.width, SIZE.depth), clothMaterial());
  const hem = new THREE.Mesh(new THREE.PlaneGeometry(SIZE.width + 0.03, SIZE.depth + 0.03), new THREE.MeshStandardMaterial({ color: INK, roughness: 0.95 }));
  for (const [mesh, lift] of [[hem, 0.0008], [cloth, 0.0012]] as const) {
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(0, lift, 0.4);
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
