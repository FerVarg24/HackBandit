// Agente B — motor del juego (puro, sin red, testeable con vitest).
import {
  COIN_SPAWN_EVERY_MS, EMPTY_INPUT, HIT_COOLDOWN_MS, HIT_RANGE, LAPTOP_RADIUS, MAP_H, MAP_W, MATCH_DURATION_MS,
  MAX_COINS_ON_MAP, MAX_PLAYERS, PICKUP_RADIUS, PLAYER_RADIUS, PLAYER_SPEED, STUN_ON_HIT_MS,
  type GameEngine, type GameEvent, type GameState, type InputSnapshot, type PlayerState, type Slot, type Vec2,
} from '../shared/contract';
import { blocked, freeSpot, LAPTOPS, OBSTACLES, SPAWNS } from './map';

const dist2 = (a: Vec2, b: Vec2) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
const clampX = (x: number) => Math.max(PLAYER_RADIUS, Math.min(MAP_W - PLAYER_RADIUS, x));
const clampY = (y: number) => Math.max(PLAYER_RADIUS, Math.min(MAP_H - PLAYER_RADIUS, y));

function move(s: GameState, p: PlayerState, i: InputSnapshot, dtMs: number) {
  const dx = (i.right ? 1 : 0) - (i.left ? 1 : 0);
  const dy = (i.down ? 1 : 0) - (i.up ? 1 : 0);
  if (!dx && !dy) return;
  const len = Math.hypot(dx, dy);
  p.facing = { x: dx / len, y: dy / len };
  const d = PLAYER_SPEED * dtMs / 1000;
  // eje por eje: se desliza contra mesas en vez de quedarse pegado
  const nx = clampX(p.pos.x + p.facing.x * d);
  if (!blocked({ x: nx, y: p.pos.y }, s.obstacles)) p.pos.x = nx;
  const ny = clampY(p.pos.y + p.facing.y * d);
  if (!blocked({ x: p.pos.x, y: ny }, s.obstacles)) p.pos.y = ny;
}

function spawnCoins(s: GameState) {
  while (s.now >= s.nextCoinAt) {
    s.nextCoinAt += COIN_SPAWN_EVERY_MS;
    if (s.coins.length >= MAX_COINS_ON_MAP) continue;
    const id = s.nextId++;
    s.coins.push({ id, pos: freeSpot(id * 7919, s.obstacles), dropped: false });
  }
}

function hit(s: GameState, p: PlayerState, events: GameEvent[]) {
  p.hitCooldownUntil = s.now + HIT_COOLDOWN_MS;
  let target: PlayerState | null = null;
  let best = HIT_RANGE * HIT_RANGE;
  for (const o of s.players) {
    if (o === p) continue;
    const d = dist2(p.pos, o.pos);
    if (d <= best) { best = d; target = o; }
  }
  if (!target) return;
  const dropped = target.carrying;
  target.carrying = 0;
  target.stunnedUntil = s.now + STUN_ON_HIT_MS;
  // los commits salen volando alrededor del golpeado
  for (let k = 0; k < dropped; k++) {
    const a = (k / dropped) * Math.PI * 2;
    const pos = { x: clampX(target.pos.x + Math.cos(a) * 1.2), y: clampY(target.pos.y + Math.sin(a) * 1.2) };
    s.coins.push({ id: s.nextId++, pos: blocked(pos, s.obstacles, 0.3) ? { ...target.pos } : pos, dropped: true });
  }
  events.push({ type: 'hit', by: p.slot, target: target.slot, dropped });
}

export const engine: GameEngine = {
  createGame(humans) {
    const players = Array.from({ length: MAX_PLAYERS }, (_, i): PlayerState => {
      const h = humans.find((p) => p.slot === i);
      return {
        id: h?.id ?? `bot-${i}`, slot: i as Slot, name: h?.name ?? `Bot ${i + 1}`, github: h?.github ?? null,
        isBot: !h, features: h?.features ?? [], pos: { ...SPAWNS[i] }, facing: { x: 0, y: 1 },
        carrying: 0, pushed: 0, stunnedUntil: 0, frozenUntil: 0, hitCooldownUntil: 0, sabotageCooldownUntil: 0,
      };
    });
    return {
      phase: 'playing', now: 0, endsAt: MATCH_DURATION_MS, players,
      laptops: LAPTOPS.map((pos, i) => ({ slot: i as Slot, pos: { ...pos }, internetCutUntil: 0, closed: false })),
      coins: [], obstacles: OBSTACLES.map((o) => ({ ...o })), hazards: [], wifiDownUntil: 0,
      nextCoinAt: 0, nextId: 1, winnerSlot: null,
    };
  },

  step(state, inputs, dtMs) {
    const events: GameEvent[] = [];
    if (state.phase !== 'playing') return events;
    state.now += dtMs;
    spawnCoins(state);

    for (const p of state.players) {
      if (state.now < p.stunnedUntil || state.now < p.frozenUntil) continue;
      move(state, p, inputs[p.slot] ?? EMPTY_INPUT, dtMs);

      const before = state.coins.length;
      state.coins = state.coins.filter((c) => dist2(c.pos, p.pos) > PICKUP_RADIUS * PICKUP_RADIUS);
      if (state.coins.length < before) {
        p.carrying += before - state.coins.length;
        events.push({ type: 'pickup', slot: p.slot, carrying: p.carrying });
      }

      const lap = state.laptops[p.slot];
      if (p.carrying > 0 && dist2(lap.pos, p.pos) <= LAPTOP_RADIUS * LAPTOP_RADIUS) {
        const reason = state.now < state.wifiDownUntil ? 'wifi_down'
          : state.now < lap.internetCutUntil ? 'internet' : lap.closed ? 'mac_closed' : null;
        if (reason) events.push({ type: 'push_blocked', slot: p.slot, reason });
        else {
          const amount = p.carrying;
          p.pushed += amount;
          p.carrying = 0;
          events.push({ type: 'push', slot: p.slot, amount, pushed: p.pushed });
        }
      }
    }

    // golpes al final: las monedas tiradas no se recogen en el mismo tick
    for (const p of state.players) {
      const i = inputs[p.slot] ?? EMPTY_INPUT;
      if (i.action && state.now >= p.hitCooldownUntil && state.now >= p.stunnedUntil && state.now >= p.frozenUntil) {
        hit(state, p, events);
      }
    }

    if (state.now >= state.endsAt) {
      state.phase = 'results';
      const top = Math.max(...state.players.map((p) => p.pushed));
      const leaders = state.players.filter((p) => p.pushed === top);
      state.winnerSlot = top > 0 && leaders.length === 1 ? leaders[0].slot : null;
      events.push({ type: 'demo_time', winnerSlot: state.winnerSlot });
    }
    return events;
  },

  botInput(): InputSnapshot { return { ...EMPTY_INPUT }; },
  addCrowdEvent() { return []; },
};
