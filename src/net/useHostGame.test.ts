import { describe, expect, it } from 'vitest';
import { EMPTY_INPUT, PRIVATE_UPDATE_HZ } from '../shared/contract';
import { applyInput, createThrottle, releaseAllInput } from './useHostGame';

describe('useHostGame (lógica pura)', () => {
  it('applies_keydown_and_keyup_to_slot_input', () => {
    const snap = { ...EMPTY_INPUT };
    applyInput(snap, { key: 'left', down: true, seq: 1 });
    applyInput(snap, { key: 'action', down: true, seq: 2 });
    expect(snap.left).toBe(true);
    expect(snap.action).toBe(true);
    applyInput(snap, { key: 'left', down: false, seq: 3 });
    expect(snap.left).toBe(false);
    expect(snap.action).toBe(true);
  });

  it('release_all_clears_slot_input', () => {
    const snap = { ...EMPTY_INPUT, up: true, right: true, sabotage: true };
    releaseAllInput(snap);
    expect(snap).toEqual(EMPTY_INPUT);
  });

  it('private_updates_throttled_to_two_per_second', () => {
    const allow = createThrottle(1000 / PRIVATE_UPDATE_HZ);
    let sentA = 0;
    let sentB = 0;
    for (let t = 0; t < 1000; t += 50) {
      if (allow('a', t)) sentA++;
      if (allow('b', t)) sentB++;
    }
    expect(sentA).toBe(2);
    expect(sentB).toBe(2);
  });
});
