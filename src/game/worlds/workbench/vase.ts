import * as THREE from 'three/webgpu';

/** Height of the vase, in meters, from the table to the top of the lip. */
export const VASE_HEIGHT_M = 0.222;
/** Inside radius at the very top: every stem passes inside it (see stemLayout). */
export const VASE_RIM_INNER_M = 0.0565;

const WALL = 0.005;
const SEGMENTS = 256;
const RIBS = 16;

const CLAY = new THREE.Color(0xeadfca);
const FOOT = new THREE.Color(0xc7a583);
const GLAZE = new THREE.Color(0x93b8ab);
const POOL = new THREE.Color(0x5f8b7f);
const DEEP = new THREE.Color(0x2c3d37);

/** The outside of the body, from just above the foot up to where the lip turns over. */
const BODY = new THREE.SplineCurve([
  [0.051, 0.012], [0.06, 0.03], [0.072, 0.065], [0.077, 0.1], [0.073, 0.135],
  [0.062, 0.165], [0.053, 0.188], [0.0515, 0.203], [0.055, 0.214], [0.0615, 0.221],
].map(([r, y]) => new THREE.Vector2(r, y)));

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** How strongly the soft ribs show at a height: only on the belly, fading out at foot and shoulder. */
const ribWeight = (y: number): number => smooth(0.03, 0.055, y) * (1 - smooth(0.145, 0.172, y));

/** Where the glaze stops on the way down, at an angle: a wavy dip line with a few drips. */
const DRIPS: readonly [number, number][] = [[0.4, 0.02], [1.35, 0.012], [2.1, 0.026], [3.05, 0.016], [3.8, 0.022], [4.7, 0.011], [5.5, 0.018]];
function glazeEdge(phi: number): number {
  let edge = 0.078 + 0.008 * Math.sin(3 * phi + 1) + 0.004 * Math.sin(7 * phi);
  for (const [at, length] of DRIPS) {
    const d = Math.atan2(Math.sin(phi - at), Math.cos(phi - at));
    edge -= length * Math.exp(-((d / 0.07) ** 2));
  }
  return edge;
}

/** The profile turned on the wheel: foot, body, rounded lip, then the inside wall back down. */
function profile(): { points: THREE.Vector2[]; insideFrom: number; lip: [number, number] } {
  const points = [new THREE.Vector2(0, 0), new THREE.Vector2(0.05, 0), new THREE.Vector2(0.053, 0.003), new THREE.Vector2(0.053, 0.008)];
  const body = BODY.getSpacedPoints(120);
  points.push(...body);
  const lipStart = points.length;
  points.push(new THREE.Vector2(0.063, 0.2208), new THREE.Vector2(0.0615, VASE_HEIGHT_M), new THREE.Vector2(0.0585, VASE_HEIGHT_M), new THREE.Vector2(0.057, 0.2212));
  const insideFrom = points.length;
  // The inside follows the outside one wall's thickness in, down to the floor of the vase.
  for (let i = body.length - 2; i >= 0; i--) {
    const p = body[i]!;
    if (p.y < 0.02) break;
    points.push(new THREE.Vector2(p.x - WALL, p.y));
  }
  points.push(new THREE.Vector2(0.03, 0.017), new THREE.Vector2(0, 0.016));
  return { points, insideFrom, lip: [lipStart, insideFrom] };
}

/**
 * A hand-thrown look: a rounded belly with soft ribs (so you can see it turn), a narrow neck and a
 * flared lip, dipped in a celadon glaze that stops partway down in drips, over pale clay.
 */
export function createVase(): THREE.Mesh {
  const { points, insideFrom, lip } = profile();
  const geometry = new THREE.LatheGeometry(points, SEGMENTS);
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const colors = new Float32Array(position.count * 3);
  const count = points.length;
  const n = new THREE.Vector3();
  const color = new THREE.Color();

  for (let i = 0; i <= SEGMENTS; i++) {
    const phi = (i / SEGMENTS) * Math.PI * 2;
    const sin = Math.sin(phi);
    const cos = Math.cos(phi);
    const edge = glazeEdge(phi);
    for (let j = 0; j < count; j++) {
      const v = i * count + j;
      const y = position.getY(v);
      const outside = j < insideFrom;

      const rib = outside ? 0.022 * ribWeight(y) : 0;
      if (rib > 0) {
        const wave = 1 + rib * Math.cos(RIBS * phi);
        position.setX(v, position.getX(v) * wave);
        position.setZ(v, position.getZ(v) * wave);
        // Tip the normal sideways along each rib, so the light rolls over it.
        n.set(normal.getX(v), normal.getY(v), normal.getZ(v));
        const across = (n.x * sin + n.z * cos) * rib * RIBS * Math.sin(RIBS * phi);
        n.x += cos * across;
        n.z -= sin * across;
        n.normalize();
        normal.setXYZ(v, n.x, n.y, n.z);
      }

      if (!outside) color.copy(GLAZE).lerp(DEEP, smooth(0.2, 0.06, y) * 0.85);
      else if (j >= lip[0] && j < lip[1]) color.copy(GLAZE).lerp(CLAY, 0.45); // glaze runs thin over the lip
      else if (y < 0.0125) color.copy(FOOT);
      else {
        // Thicker and darker where the glaze ends, then a soft step down onto the bare clay.
        color.copy(POOL).lerp(GLAZE, smooth(edge, edge + 0.012, y));
        color.lerp(CLAY, 1 - smooth(edge - 0.004, edge + 0.001, y));
      }
      colors.set([color.r, color.g, color.b], v * 3);
    }
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const material = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.18, side: THREE.DoubleSide });
  const vase = new THREE.Mesh(geometry, material);
  vase.castShadow = true;
  vase.receiveShadow = true;
  return vase;
}
