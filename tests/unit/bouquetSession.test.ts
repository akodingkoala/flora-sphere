import { describe, expect, it } from 'vitest';
import { FLOWERS, STEM_SIZES, VASES, getFlower, stemHeightCm } from '../../src/game/items/flowerCatalog';
import { BouquetSession } from '../../src/game/session/bouquetSession';
import { stemPose } from '../../src/game/worlds/workbench/stemLayout';

const rose = getFlower('rose')!;
const fern = getFlower('fern')!;

describe('BouquetSession', () => {
  it('adds, removes and undoes stems, always reversibly', () => {
    const s = new BouquetSession(VASES[0]!);
    const a = s.add(rose);
    s.add(fern);
    expect(s.currentStems).toHaveLength(2);
    expect(s.remove(a.id)).toBe(true);
    expect(s.remove(a.id)).toBe(false);
    expect(s.undo()).toBe(true); // puts the rose back
    expect(s.currentStems.map((x) => x.id)).toEqual([a.id, a.id + 1]);
    expect(s.undo()).toBe(true); // takes the fern out
    expect(s.undo()).toBe(true); // and the rose
    expect(s.undo()).toBe(false);
    expect(s.currentStems).toHaveLength(0);
  });

  it('remembers the height chosen for each stem, medium unless told otherwise', () => {
    const s = new BouquetSession(VASES[0]!);
    s.add(rose, 'short');
    s.add(rose);
    s.add(rose, 'tall');
    expect(s.currentStems.map((x) => x.size)).toEqual(['short', 'medium', 'tall']);
  });

  it('keeps every other stem in its place when one is taken out, and Undo puts it back', () => {
    const s = new BouquetSession(VASES[0]!);
    const [a, b, c] = [s.add(rose), s.add(rose, 'tall'), s.add(rose, 'short')];
    expect([a.slot, b.slot, c.slot]).toEqual([0, 1, 2]);
    expect(s.remove(b.id)).toBe(true);
    expect(s.remove(b.id)).toBe(false);
    expect(s.currentStems).toEqual([a, c]);
    expect(s.undo()).toBe(true);
    expect(s.currentStems).toEqual([a, b, c]); // same place in the list and in the vase
    s.remove(a.id);
    expect(s.add(rose).slot).toBe(0); // a new stem fills the gap
    s.clear();
    expect(s.canUndo).toBe(false);
    expect(s.undo()).toBe(false);
  });

  it('remembers the color chosen for each stem, the first one unless told otherwise', () => {
    const s = new BouquetSession(VASES[0]!);
    s.add(rose);
    s.add(rose, 'tall', 3);
    expect(s.currentStems.map((x) => x.color)).toEqual([0, 3]);
  });

  it('makes every flower clearly different at each height', () => {
    for (const f of FLOWERS) {
      const [short, medium, tall] = STEM_SIZES.map((size) => stemHeightCm(f, size)) as [number, number, number];
      expect(medium).toBe(f.heightCm);
      expect(medium - short).toBeGreaterThan(5);
      expect(tall - medium).toBeGreaterThan(5);
    }
  });

  it('notifies listeners with fresh guidance', () => {
    const s = new BouquetSession(VASES[0]!);
    const seen: string[][] = [];
    s.events.on('changed', ({ guidance }) => seen.push([...guidance]));
    s.add(rose);
    expect(seen[0]).toEqual(['add-greenery', 'add-filler']);
  });

  it('gives each stem a unique id', () => {
    const s = new BouquetSession(VASES[0]!);
    const ids = new Set([s.add(rose).id, s.add(rose).id, s.add(rose).id]);
    expect(ids.size).toBe(3);
  });
});

describe('flower catalog', () => {
  it('has unique ids and every role represented', () => {
    expect(new Set(FLOWERS.map((f) => f.id)).size).toBe(FLOWERS.length);
    expect(new Set(FLOWERS.map((f) => f.role))).toEqual(new Set(['showstopper', 'filler', 'greenery']));
  });
});

describe('stemPose', () => {
  it('is deterministic and keeps the first stem centered', () => {
    expect(stemPose(0)).toMatchObject({ x: 0, z: 0, tiltX: 0, tiltZ: -0 });
    expect(stemPose(5)).toEqual(stemPose(5));
  });
  it('fans stems outward without overlapping positions', () => {
    const poses = Array.from({ length: 12 }, (_, i) => stemPose(i));
    const keys = new Set(poses.map((p) => `${p.x.toFixed(4)},${p.z.toFixed(4)}`));
    expect(keys.size).toBe(12);
  });
  it('keeps every stem inside the 5 cm vase rim', () => {
    for (let i = 0; i < 40; i++) {
      const p = stemPose(i);
      const atRim = Math.hypot(p.x, p.z) + Math.tan(Math.hypot(p.tiltX, p.tiltZ)) * (0.06 - p.lift);
      expect(atRim).toBeLessThan(0.05);
    }
  });
});
