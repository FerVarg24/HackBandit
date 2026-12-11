import { describe, expect, it } from 'vitest';
import { EMPTY_INPUT, type GameState, type InputSnapshot, type Slot } from '../shared/contract';
import { engine } from './engine';

const HUMAN = { id: 'h-1', name: 'Ana', github: null, features: [], slot: 0 as Slot };

function idle(over: Partial<Record<Slot, Partial<InputSnapshot>>> = {}): Record<Slot, InputSnapshot> {
  const r = {} as Record<Slot, InputSnapshot>;
  for (const s of [0, 1, 2, 3] as Slot[]) r[s] = { ...EMPTY_INPUT, ...over[s] };
  return r;
}

/** Juego sin monedas aleatorias, para controlar cada caso. */
function quietGame(): GameState {
  const s = engine.createGame([HUMAN], 1);
  s.coins = [];
  s.nextCoinAt = Number.MAX_SAFE_INTEGER;
  return s;
}

describe('engine', () => {
  it('spawns_three_bots_for_one_human', () => {
    const s = engine.createGame([HUMAN], 1);
    expect(s.players).toHaveLength(4);
    expect(s.players.filter((p) => p.isBot)).toHaveLength(3);
    expect(s.players[0]).toMatchObject({ id: 'h-1', isBot: false, slot: 0 });
    expect(s.laptops).toHaveLength(4);
    const kinds = new Set(s.obstacles.map((o) => o.kind));
    expect(kinds).toContain('desk');
    expect(kinds).toContain('coffee');
    expect(kinds).toContain('plug');
  });

  it('picks_up_coin_on_touch', () => {
    const s = quietGame();
    const p = s.players[0];
    s.coins = [{ id: 99, pos: { ...p.pos }, dropped: false }];
    const evs = engine.step(s, idle(), 50);
    expect(p.carrying).toBe(1);
    expect(s.coins).toHaveLength(0);
    expect(evs).toContainEqual({ type: 'pickup', slot: 0, carrying: 1 });
  });

  it('pushes_carried_commits_at_own_laptop', () => {
    const s = quietGame();
    const p = s.players[0];
    p.carrying = 3;
    p.pos = { ...s.laptops[0].pos };
    const evs = engine.step(s, idle(), 50);
    expect(p.carrying).toBe(0);
    expect(p.pushed).toBe(3);
    expect(evs).toContainEqual({ type: 'push', slot: 0, amount: 3, pushed: 3 });
  });

  it('does_not_push_at_rival_laptop', () => {
    const s = quietGame();
    const p = s.players[0];
    p.carrying = 2;
    p.pos = { ...s.laptops[1].pos };
    const evs = engine.step(s, idle(), 50);
    expect(p.carrying).toBe(2);
    expect(p.pushed).toBe(0);
    expect(evs.some((e) => e.type === 'push')).toBe(false);
  });

  it('hit_drops_carried_commits_as_coins', () => {
    const s = quietGame();
    const [a, b] = s.players;
    b.pos = { x: a.pos.x + 1, y: a.pos.y };
    b.carrying = 3;
    a.facing = { x: 1, y: 0 };
    const evs = engine.step(s, idle({ 0: { action: true } }), 50);
    expect(b.carrying).toBe(0);
    expect(s.coins.filter((c) => c.dropped)).toHaveLength(3);
    expect(b.stunnedUntil).toBeGreaterThan(s.now);
    expect(evs).toContainEqual({ type: 'hit', by: 0, target: 1, dropped: 3 });
  });

  it('ends_at_demo_time_with_top_pusher_as_winner', () => {
    const s = quietGame();
    s.players[2].pushed = 5;
    s.players[1].pushed = 2;
    s.now = s.endsAt - 10;
    const evs = engine.step(s, idle(), 50);
    expect(s.phase).toBe('results');
    expect(s.winnerSlot).toBe(2);
    expect(evs).toContainEqual({ type: 'demo_time', winnerSlot: 2 });
  });
});
