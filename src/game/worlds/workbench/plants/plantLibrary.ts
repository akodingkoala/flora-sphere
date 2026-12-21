import * as THREE from 'three/webgpu';
import { abs, attribute, float, fract, mix, smoothstep, vertexColor } from 'three/tsl';
import { colorCount, type FlowerDef } from '../../../items/flowerCatalog';
import { BIG_LEAF_BUILDERS } from './bigLeaves';
import { LEAFY_BUILDERS } from './branches';
import * as feathery from './feathery';
import * as open from './focalOpen';
import * as round from './focalRound';
import { buildBabyBreath, buildEucalyptus, buildFern, buildLavender } from './foliage';
import * as line from './lineFlowers';
import { MeshBuilder } from './meshKit';
import * as secondary from './secondary';
import * as more from './secondaryMore';
import { buildDahlia, buildRose, buildTulip } from './showstoppers';
import * as texture from './texture';

type PlantBuilder = (b: MeshBuilder, lengthM: number, variant: number) => void;

/** One entry per flower ID in game/items/flowerCatalog.ts (a test checks none is missing). */
const BUILDERS: Readonly<Record<string, PlantBuilder>> = {
  rose: buildRose,
  tulip: buildTulip,
  dahlia: buildDahlia,
  'garden-rose': round.buildGardenRose,
  carnation: round.buildCarnation,
  chrysanthemum: round.buildChrysanthemum,
  'spider-mum': round.buildSpiderMum,
  marigold: round.buildMarigold,
  scabiosa: round.buildScabiosa,
  pincushion: round.buildPincushion,
  hydrangea: round.buildHydrangea,
  strawflower: round.buildStrawflower,
  anemone: open.buildAnemone,
  gerbera: open.buildGerbera,
  sunflower: open.buildSunflower,
  poppy: open.buildPoppy,
  coneflower: open.buildConeflower,
  calla: open.buildCalla,
  lily: open.buildLily,
  anthurium: open.buildAnthurium,
  freesia: open.buildFreesia,
  'butterfly-ranunculus': open.buildButterflyRanunculus,
  lavender: buildLavender,
  'baby-breath': buildBabyBreath,
  eucalyptus: buildEucalyptus,
  fern: buildFern,
  snapdragon: line.buildSnapdragon,
  delphinium: line.buildDelphinium,
  larkspur: line.buildLarkspur,
  gladiolus: line.buildGladiolus,
  liatris: line.buildLiatris,
  stock: line.buildStock,
  'bells-of-ireland': line.buildBellsOfIreland,
  foxglove: line.buildFoxglove,
  lupine: line.buildLupine,
  amaranth: line.buildAmaranth,
  'spray-rose': secondary.buildSprayRose,
  'sweetheart-rose': secondary.buildSweetheartRose,
  ranunculus: secondary.buildRanunculus,
  lisianthus: secondary.buildLisianthus,
  'mini-carnation': secondary.buildMiniCarnation,
  'pompon-mum': secondary.buildPomponMum,
  'cushion-mum': secondary.buildCushionMum,
  'cremon-mum': secondary.buildCremonMum,
  'mini-gerbera': secondary.buildMiniGerbera,
  zinnia: secondary.buildZinnia,
  'mini-hydrangea': secondary.buildMiniHydrangea,
  agapanthus: secondary.buildAgapanthus,
  'green-trick': secondary.buildGreenTrick,
  stephanotis: secondary.buildStephanotis,
  boronia: secondary.buildBoronia,
  alstroemeria: more.buildAlstroemeria,
  aster: more.buildAster,
  'monte-casino': more.buildMonteCasino,
  kale: more.buildKale,
  cymbidium: more.buildCymbidium,
  'sword-fern': feathery.buildSwordFern,
  'leatherleaf-fern': feathery.buildLeatherleaf,
  'plumosa-fern': feathery.buildPlumosa,
  'sprengeri-fern': feathery.buildSprengeri,
  'tree-fern': feathery.buildTreeFern,
  pine: feathery.buildPine,
  cypress: feathery.buildCypress,
  cedar: feathery.buildCedar,
  'robellini-palm': feathery.buildRobelliniPalm,
  'fishtail-palm': feathery.buildFishtailPalm,
  'accordion-palm': feathery.buildAccordionPalm,
  'bear-grass': feathery.buildBearGrass,
  'lily-grass': feathery.buildLilyGrass,
  hypericum: texture.buildHypericum,
  'privet-berry': texture.buildPrivetBerry,
  'doll-cluster-eucalyptus': texture.buildDollCluster,
  bupleurum: texture.buildBupleurum,
  pennycress: texture.buildPennycress,
  rumex: texture.buildRumex,
  'hanging-amaranthus': texture.buildHangingAmaranthus,
  'scabiosa-pod': texture.buildScabiosaPod,
  'kangaroo-paw': texture.buildKangarooPaw,
  smilax: texture.buildSmilax,
  schefflera: texture.buildSchefflera,
  succulent: texture.buildSucculent,
  ...LEAFY_BUILDERS,
  ...BIG_LEAF_BUILDERS,
};

/** Each plant grows in this many slightly different forms, so a bouquet never looks copy-pasted. */
export const PLANT_VARIANTS = 4;
/** Flowers with colors have this many forms in every color. */
const FORMS_PER_COLOR = 2;

/** The variant to draw for the nth stem of a flower (from 0). Models repeat their palette, so the color stays the same across forms. */
export function plantVariant(flower: FlowerDef, color: number, nth: number): number {
  const colors = colorCount(flower);
  return colors === 1 ? nth % PLANT_VARIANTS : color + colors * (nth % FORMS_PER_COLOR);
}

/** How long a stem is drawn, from the part hidden in the vase to the bloom. Shorter than life, because stems are cut to fit. */
export const plantLengthM = (heightCm: number) => (heightCm / 100) * 0.55;

/** Builds one plant from its root at y = 0 up to about `lengthM`. */
export function buildPlantGeometry(flowerId: string, lengthM: number, variant: number): THREE.BufferGeometry {
  const build = BUILDERS[flowerId];
  if (!build) throw new Error(`No plant model for flower "${flowerId}". Add one in plants/plantLibrary.ts.`);
  const b = new MeshBuilder();
  build(b, lengthM, variant);
  return b.build();
}

/** Vertex colors plus leaf veins that are drawn by the material, so they stay crisp without extra triangles. */
export function createPlantMaterial(): THREE.MeshStandardNodeMaterial {
  const material = new THREE.MeshStandardNodeMaterial({ roughness: 0.62, side: THREE.DoubleSide });
  const vein = attribute<'vec3'>('vein', 'vec3');
  const across = abs(vein.x);
  const midrib = smoothstep(0.09, 0.02, across);
  const branches = smoothstep(0.1, 0.02, abs(fract(vein.y.mul(7).sub(across.mul(1.3))).sub(0.5))).mul(0.45);
  const strength = midrib.max(branches).mul(vein.z);
  const base = vertexColor();
  const color = mix(base.rgb, base.rgb.mul(1.5).add(0.03), strength.mul(float(0.7)));
  material.colorNode = color;
  // Petals and leaves are thin enough to glow a little with the light behind them.
  material.emissiveNode = color.mul(0.16);
  return material;
}

/** Caches plant shapes: each flower variant and height is built once, then shared by every stem that uses it. */
export class PlantLibrary {
  readonly material = createPlantMaterial();
  private readonly geometries = new Map<string, THREE.BufferGeometry>();

  geometry(flowerId: string, lengthM: number, variant: number): THREE.BufferGeometry {
    const key = `${flowerId}:${variant}:${lengthM.toFixed(3)}`;
    let g = this.geometries.get(key);
    if (!g) {
      g = buildPlantGeometry(flowerId, lengthM, variant);
      this.geometries.set(key, g);
    }
    return g;
  }

  dispose(): void {
    for (const g of this.geometries.values()) g.dispose();
    this.geometries.clear();
    this.material.dispose();
  }
}
