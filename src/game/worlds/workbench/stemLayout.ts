const GOLDEN_ANGLE = 2.399963229728653;

export interface StemPose {
  x: number;
  z: number;
  /** Extra height in meters: stems at the back stand taller so the front ones do not hide them. */
  lift: number;
  /** Turn around the stem's own axis. Small, so blooms face the player but not all identically. */
  yaw: number;
  /** Rotation about X and Z (radians) that leans the stem outward from the bouquet center. */
  tiltX: number;
  tiltZ: number;
}

/**
 * Deterministic placement of the Nth stem in the vase mouth: a sunflower-style spiral, so the
 * bouquet fans out evenly and the same stems always land in the same places.
 */
export function stemPose(index: number): StemPose {
  const angle = index * GOLDEN_ANGLE;
  // Stems meet near the middle of the vase and fan out, so wide blooms get room at the top while
  // every stem still passes inside the 5 cm rim.
  const radius = Math.min(0.005 * Math.sqrt(index), 0.009);
  const tilt = 0.64 * (1 - Math.exp(-0.45 * Math.sqrt(index)));
  return {
    x: Math.cos(angle) * radius,
    z: Math.sin(angle) * radius,
    lift: index === 0 ? 0.015 : Math.max(0, -Math.sin(angle)) * 0.035,
    yaw: Math.sin(index * 2.1) * 0.8,
    tiltX: Math.sin(angle) * tilt,
    tiltZ: -Math.cos(angle) * tilt,
  };
}
