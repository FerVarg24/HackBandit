// Agente B — motor del juego (puro, sin red, testeable con vitest).
// STUB mínimo para que C pueda renderizar desde ya: crea estado y mueve jugadores. B lo reemplaza.
import {
  EMPTY_INPUT, MAP_H, MAP_W, MATCH_DURATION_MS, MAX_PLAYERS, PLAYER_SPEED,
  type GameEngine, type GameState, type InputSnapshot, type Slot,
} from '@/shared/contract';

const SPAWNS = [{ x: 3, y: 3 }, { x: MAP_W - 4, y: 3 }, { x: 3, y: MAP_H - 4 }, { x: MAP_W - 4, y: MAP_H - 4 }];

export const engine: GameEngine = {
  createGame(humans) {
    const players = Array.from({ length: MAX_PLAYERS }, (_, i) => {
      const h = humans.find((p) => p.slot === i);
      return {
        id: h?.id ?? `bot-${i}`, slot: i as Slot, name: h?.name ?? `Bot ${i + 1}`, github: h?.github ?? null,
        isBot: !h, features: h?.features ?? [], pos: { ...SPAWNS[i] }, facing: { x: 0, y: 1 },
        carrying: 0, pushed: 0, stunnedUntil: 0, frozenUntil: 0, hitCooldownUntil: 0, sabotageCooldownUntil: 0,
      };
    });
    const state: GameState = {
      phase: 'playing', now: 0, endsAt: MATCH_DURATION_MS, players,
      laptops: SPAWNS.map((p, i) => ({ slot: i as Slot, pos: { x: p.x, y: p.y - 1.5 }, internetCutUntil: 0, closed: false })),
      coins: [], obstacles: [], hazards: [], wifiDownUntil: 0, nextCoinAt: 0, nextId: 1, winnerSlot: null,
    };
    return state;
  },
  step(state, inputs, dtMs) {
    state.now += dtMs;
    for (const p of state.players) {
      const i = inputs[p.slot] ?? EMPTY_INPUT;
      const dx = (i.right ? 1 : 0) - (i.left ? 1 : 0);
      const dy = (i.down ? 1 : 0) - (i.up ? 1 : 0);
      p.pos.x = Math.max(0.5, Math.min(MAP_W - 0.5, p.pos.x + dx * PLAYER_SPEED * dtMs / 1000));
      p.pos.y = Math.max(0.5, Math.min(MAP_H - 0.5, p.pos.y + dy * PLAYER_SPEED * dtMs / 1000));
    }
    if (state.now >= state.endsAt) state.phase = 'results';
    return [];
  },
  botInput(): InputSnapshot { return { ...EMPTY_INPUT }; },
  addCrowdEvent() { return []; },
};
