import { describe, expect, it } from 'vitest';
import { OrbitControl } from '../../src/engine/camera/orbitControl';

const FRAME = 1 / 60;
const settle = (o: OrbitControl, seconds = 4) => {
  for (let t = 0; t < seconds; t += FRAME) o.update(FRAME);
};

describe('OrbitControl', () => {
  it('turns all the way around, as many times as you like, in both directions', () => {
    const o = new OrbitControl();
    o.start();
    o.drag(1500, 0);
    expect(o.turn).toBeGreaterThan(Math.PI * 4);
    o.drag(-3000, 0);
    expect(o.turn).toBeLessThan(-Math.PI * 4);
  });

  it('keeps the up-and-down view within its limits', () => {
    const o = new OrbitControl();
    o.start();
    o.drag(0, 5000);
    expect(o.tilt).toBe(1);
    o.drag(0, -9000);
    expect(o.tilt).toBe(-1);
  });

  it('glides after a flick and then comes to rest', () => {
    const o = new OrbitControl();
    o.start();
    for (let i = 0; i < 10; i++) {
      o.drag(10, 0);
      o.update(FRAME);
    }
    o.end();
    const released = o.turn;
    settle(o);
    const rested = o.turn;
    expect(rested).toBeGreaterThan(released + 0.1);
    settle(o);
    expect(o.turn).toBeCloseTo(rested, 5);
  });

  it('does not fling the bouquet around when a frame arrives late', () => {
    const o = new OrbitControl();
    o.start();
    o.drag(300, 0);
    o.update(FRAME);
    o.end();
    const released = o.turn;
    settle(o);
    expect(o.turn - released).toBeLessThan(Math.PI * 0.6);
  });

  it('stays where you left it if you pause before letting go', () => {
    const o = new OrbitControl();
    o.start();
    o.drag(200, 0);
    settle(o, 1);
    o.end();
    const released = o.turn;
    settle(o);
    expect(o.turn).toBeCloseTo(released, 3);
  });

  it('never glides with reduced motion, but drags and arrow keys still work', () => {
    const o = new OrbitControl();
    o.setReducedMotion(true);
    o.start();
    o.drag(100, 0);
    o.update(FRAME);
    o.end();
    const released = o.turn;
    expect(released).toBeGreaterThan(0);
    settle(o);
    expect(o.turn).toBe(released);
    o.nudge(1, 0);
    expect(o.turn).toBeGreaterThan(released);
  });

  it('arrow keys move by the same step whether it is animated or not', () => {
    const smooth = new OrbitControl();
    const instant = new OrbitControl();
    instant.setReducedMotion(true);
    smooth.nudge(1, 1);
    instant.nudge(1, 1);
    settle(smooth);
    expect(smooth.turn).toBeCloseTo(instant.turn, 3);
    expect(smooth.tilt).toBeCloseTo(instant.tilt, 3);
  });

  it('adds up quick arrow-key taps', () => {
    const once = new OrbitControl();
    const twice = new OrbitControl();
    once.nudge(1, 0);
    twice.nudge(1, 0);
    twice.nudge(1, 0);
    settle(once);
    settle(twice);
    expect(twice.turn).toBeCloseTo(once.turn * 2, 3);
  });
});
