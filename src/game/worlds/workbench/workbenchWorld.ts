import * as THREE from 'three/webgpu';
import type { SceneDefinition } from '../../../engine/scene/sceneManager';
import type { QualityProfile } from '../../../engine/quality/profiles';
import type { Stem } from '../../session/bouquetSession';
import { stemHeightCm, type VaseDef } from '../../items/flowerCatalog';
import type { TableclothId } from '../../items/tablecloths';
import { plantLengthM, PlantLibrary, plantVariant } from './plants/plantLibrary';
import { stemPose } from './stemLayout';
import { CLOTH_PATTERNS } from './clothPatterns';
import { createTablecloth } from './tablecloth';

const BASE_VASE_HEIGHT_CM = 22;

/** A tapered vase with soft ridges running down it: on a smooth one you could not see it turning. */
function flutedVase(topRadius: number, bottomRadius: number, height: number): THREE.BufferGeometry {
  const ridges = 14;
  const depth = 0.035;
  const geometry = new THREE.CylinderGeometry(topRadius, bottomRadius, height, ridges * 10);
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const n = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const angle = Math.atan2(z, x);
    const wave = 1 + depth * Math.cos(angle * ridges);
    position.setXYZ(i, x * wave, position.getY(i), z * wave);
    if (Math.abs(normal.getY(i)) > 0.9) continue; // the flat top and bottom
    const slope = depth * ridges * Math.sin(angle * ridges);
    n.set(Math.cos(angle) * wave - Math.sin(angle) * slope, (bottomRadius - topRadius) / height, Math.sin(angle) * wave + Math.cos(angle) * slope).normalize();
    normal.setXYZ(i, n.x, n.y, n.z);
  }
  return geometry;
}

/**
 * The cozy workbench: table, wall, vase, a few lights and the bouquet.
 * Everything is drawn from code; the plant models live in ./plants.
 * Placement and visuals only: the bouquet rules live in game/rules and game/session.
 */
export class WorkbenchWorld implements SceneDefinition {
  readonly id = 'workbench';
  readonly scene = new THREE.Scene();

  private readonly spinPivot = new THREE.Group();
  private readonly vase: THREE.Mesh;
  private readonly bouquetRoot = new THREE.Group();
  private readonly keyLight = new THREE.DirectionalLight(0xfff1d6, 2.2);
  private readonly plants = new PlantLibrary();
  /** Cloths are made the first time they are picked, then kept. */
  private readonly tablecloths = new Map<TableclothId, THREE.Group>();
  private swayTime = 0;
  private turn = 0;
  private spin = 0;
  private top = 0;
  private reducedMotion = false;

  constructor() {
    this.scene.background = new THREE.Color(0xf1e3cf);

    this.scene.add(new THREE.HemisphereLight(0xfff4e0, 0xb59a7a, 1.4));
    this.keyLight.position.set(0.8, 1.6, 1.2);
    this.keyLight.shadow.camera.near = 0.2;
    this.keyLight.shadow.camera.far = 6;
    this.keyLight.shadow.camera.left = -1;
    this.keyLight.shadow.camera.right = 1;
    this.keyLight.shadow.camera.top = 1;
    this.keyLight.shadow.camera.bottom = -1;
    // Petals are thin sheets: a small offset stops them from striping themselves with shadow.
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.002;
    this.scene.add(this.keyLight);

    // Deep enough that tall (portrait) screens never see the front edge of the table.
    const table = new THREE.Mesh(new THREE.BoxGeometry(8, 0.06, 6), new THREE.MeshStandardMaterial({ color: 0xb98a5b, roughness: 0.75 }));
    table.position.set(0, -0.03, 1.8);
    table.receiveShadow = true;
    this.scene.add(table);


    const wall = new THREE.Mesh(new THREE.PlaneGeometry(8, 4), new THREE.MeshStandardMaterial({ color: 0xe9d8c2, roughness: 1 }));
    wall.position.set(0, 1.4, -1.2);
    this.scene.add(wall);

    this.vase = new THREE.Mesh(flutedVase(0.05, 0.07, BASE_VASE_HEIGHT_CM / 100), new THREE.MeshStandardMaterial({ color: 0xcfe3e0, roughness: 0.25, metalness: 0.05 }));
    this.vase.position.y = BASE_VASE_HEIGHT_CM / 200;
    this.vase.castShadow = true;
    this.bouquetRoot.position.y = BASE_VASE_HEIGHT_CM / 100;
    this.spinPivot.add(this.vase, this.bouquetRoot);
    this.scene.add(this.spinPivot);
  }

  setReducedMotion(value: boolean): void {
    this.reducedMotion = value;
    if (value) this.bouquetRoot.rotation.set(0, 0, 0);
  }

  /** Lays the chosen cloth on the table, or none for the bare wooden bench. */
  setTablecloth(id: TableclothId): void {
    if (id !== 'none' && !this.tablecloths.has(id)) {
      const cloth = createTablecloth(CLOTH_PATTERNS[id]);
      this.tablecloths.set(id, cloth);
      this.scene.add(cloth);
    }
    for (const [clothId, cloth] of this.tablecloths) cloth.visible = clothId === id;
  }

  setVase(vase: VaseDef): void {
    const scale = vase.heightCm / BASE_VASE_HEIGHT_CM;
    this.vase.scale.y = scale;
    this.vase.position.y = (BASE_VASE_HEIGHT_CM / 200) * scale;
    this.bouquetRoot.position.y = vase.heightCm / 100;
  }

  /** Progress 0..1 of the finishing spin; one full turn. */
  setSpin(progress: number): void {
    this.spin = progress * Math.PI * 2;
    this.spinPivot.rotation.y = this.turn + this.spin;
  }

  /** How far the player has turned the vase, in radians. The finishing spin starts from here. */
  setTurn(radians: number): void {
    this.turn = radians;
    this.spinPivot.rotation.y = this.turn + this.spin;
  }

  /** Height of the tallest bloom above the table, in meters, so the camera can keep it in view. */
  get bouquetTopM(): number {
    return this.bouquetRoot.position.y + this.top;
  }

  syncStems(stems: readonly Stem[]): void {
    this.bouquetRoot.clear();
    this.top = 0;
    for (const stem of stems) {
      // Each stem keeps its own place, so taking one out leaves the rest where they were.
      const pose = stemPose(stem.slot);
      // Stems added one after another take turns between the flower's forms, so they never look copy-pasted.
      const nth = stem.id - 1;
      const lengthM = plantLengthM(stemHeightCm(stem.flower, stem.size));
      const plant = new THREE.Mesh(this.plants.geometry(stem.flower.id, lengthM, plantVariant(stem.flower, stem.color, nth)), this.plants.material);
      plant.rotation.y = pose.yaw;
      plant.castShadow = true;
      plant.receiveShadow = true;

      const group = new THREE.Group();
      group.position.set(pose.x, pose.lift - 0.06, pose.z);
      group.rotation.set(pose.tiltX, 0, pose.tiltZ);
      group.add(plant);
      this.bouquetRoot.add(group);
      const plantTop = plant.geometry.boundingBox?.max.y ?? lengthM;
      this.top = Math.max(this.top, group.position.y + plantTop * Math.cos(Math.hypot(pose.tiltX, pose.tiltZ)));
    }
  }

  update(stepSeconds: number): void {
    this.swayTime += stepSeconds;
    if (!this.reducedMotion) {
      this.bouquetRoot.rotation.z = Math.sin(this.swayTime * 0.8) * 0.01;
    }
  }

  applyProfile(profile: QualityProfile): void {
    const on = profile.shadows !== 'off';
    this.keyLight.castShadow = on;
    if (on && this.keyLight.shadow.mapSize.x !== profile.shadowMapSize) {
      this.keyLight.shadow.mapSize.set(profile.shadowMapSize, profile.shadowMapSize);
      this.keyLight.shadow.map?.dispose();
      this.keyLight.shadow.map = null;
    }
  }

  dispose(): void {
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) m.dispose();
      }
    });
    this.plants.dispose();
  }
}
