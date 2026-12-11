import { describe, expect, it } from 'vitest';
import { CROWD_ANNOUNCE_MS, EMPTY_INPUT, type GameState, type InputSnapshot, type Slot } from '../shared/contract';
import { engine } from './engine';

const HUMAN = { id: 'h-1', name: 'Ana', github: null, features: [], slot: 0 as Slot };

function idle(over: Partial<Record<Slot, Partial<InputSnapshot>>> = {}): Record<Slot, InputSnapshot> {
  const r = {} as Record<Slot, InputSnapshot>;
  for (const s of [0, 1, 2, 3] as Slot[]) r[s] = { ...EMPTY_INPUT, ...over[s] };
  return r;
}

function quietGame(): GameState {
  const s = engine.createGame([HUMAN], 1);
  s.coins = [];
  s.nextCoinAt = Number.MAX_SAFE_INTEGER;
  return s;
}

describe('sabotajes, público y bots', () => {
  it('cut_internet_blocks_push_at_rival_laptop', () => {
    const s = quietGame();
    const [a, b] = s.players;
    a.pos = { ...s.laptops[1].pos };
    const evs = engine.step(s, idle({ 0: { sabotage: true } }), 50);
    expect(evs).toContainEqual({ type: 'sabotage', by: 0, target: 1, kind: 'cut_internet' });
    expect(s.laptops[1].internetCutUntil).toBeGreaterThan(s.now);
    b.pos = { ...s.laptops[1].pos };
    b.carrying = 2;
    const evs2 = engine.step(s, idle(), 50);
    expect(b.pushed).toBe(0);
    expect(b.carrying).toBe(2);
    expect(evs2).toContainEqual({ type: 'push_blocked', slot: 1, reason: 'internet' });
  });

  it('close_mac_blocks_push_until_owner_reopens', () => {
    const s = quietGame();
    const [a, b] = s.players;
    a.pos = { x: 6, y: 2 };
    b.pos = { x: 7, y: 2 };
    const evs = engine.step(s, idle({ 0: { sabotage: true } }), 50);
    expect(evs).toContainEqual({ type: 'sabotage', by: 0, target: 1, kind: 'close_mac' });
    expect(s.laptops[1].closed).toBe(true);
    expect(b.stunnedUntil).toBeGreaterThan(s.now);
    b.stunnedUntil = 0;
    b.pos = { ...s.laptops[1].pos };
    b.carrying = 2;
    const evs2 = engine.step(s, idle(), 50);
    expect(b.pushed).toBe(0);
    expect(s.laptops[1].closed).toBe(false);
    expect(evs2).toContainEqual({ type: 'mac_opened', slot: 1 });
    engine.step(s, idle(), 50);
    expect(b.pushed).toBe(2);
  });

  it('crowd_hazard_targets_leader_by_default', () => {
    const s = quietGame();
    const leader = s.players[2];
    leader.pushed = 4;
    const evs = engine.addCrowdEvent(s, { id: 7, kind: 'judge_freeze', power: 1, targetSlot: null });
    expect(evs).toContainEqual({ type: 'crowd_announce', hazardId: 7, kind: 'judge_freeze', targetSlot: null, power: 1 });
    expect(s.hazards).toHaveLength(1);
    leader.pos = { x: 4, y: 10 };
    engine.step(s, idle(), 50);
    expect(s.hazards[0].pos).toEqual(leader.pos);
  });

  it('merged_crowd_event_increases_power', () => {
    const s = quietGame();
    engine.addCrowdEvent(s, { id: 7, kind: 'pizza_rain', power: 1, targetSlot: 1 });
    const r1 = s.hazards[0].radius;
    engine.addCrowdEvent(s, { id: 7, kind: 'pizza_rain', power: 3, targetSlot: 1 });
    expect(s.hazards).toHaveLength(1);
    expect(s.hazards[0].power).toBe(3);
    engine.step(s, idle(), 50);
    expect(s.hazards[0].radius).toBeGreaterThan(r1);
  });

  it('wifi_down_blocks_all_pushes', () => {
    const s = quietGame();
    engine.addCrowdEvent(s, { id: 9, kind: 'wifi_down', power: 1, targetSlot: null });
    const evs = engine.step(s, idle(), CROWD_ANNOUNCE_MS);
    expect(evs.some((e) => e.type === 'crowd_strike' && e.hazardId === 9)).toBe(true);
    const p = s.players[0];
    p.pos = { ...s.laptops[0].pos };
    p.carrying = 2;
    const evs2 = engine.step(s, idle(), 50);
    expect(p.pushed).toBe(0);
    expect(evs2).toContainEqual({ type: 'push_blocked', slot: 0, reason: 'wifi_down' });
  });

  it('bot_walks_toward_nearest_coin', () => {
    const s = quietGame();
    const bot = s.players[1];
    s.coins = [
      { id: 1, pos: { x: 10, y: bot.pos.y }, dropped: false },
      { id: 2, pos: { x: bot.pos.x, y: bot.pos.y + 3 }, dropped: false },
    ];
    const i = engine.botInput(s, 1);
    expect(i.down).toBe(true);
    expect(i.up).toBe(false);
    expect(i.left).toBe(false);
  });
});
