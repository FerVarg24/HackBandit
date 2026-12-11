// Agente B — bots: moneda más cercana → su laptop; golpean a quien cargue commits cerca.
import {
  EMPTY_INPUT, HIT_RANGE, type GameState, type InputSnapshot, type Slot, type Vec2,
} from '../shared/contract';
import { blocked } from './map';

const dist2 = (a: Vec2, b: Vec2) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
const DEAD = 0.2;

export function botInput(s: GameState, slot: Slot): InputSnapshot {
  const me = s.players[slot];
  const input = { ...EMPTY_INPUT };

  input.action = s.players.some((o) => o !== me && o.carrying > 0 && dist2(o.pos, me.pos) <= HIT_RANGE * HIT_RANGE);

  let goal: Vec2 | null = null;
  if (me.carrying >= 3 || (me.carrying > 0 && s.coins.length === 0)) goal = s.laptops[slot].pos;
  else {
    for (const c of s.coins) if (!goal || dist2(c.pos, me.pos) < dist2(goal, me.pos)) goal = c.pos;
  }
  if (!goal) return input;

  const dx = goal.x - me.pos.x;
  const dy = goal.y - me.pos.y;
  input.right = dx > DEAD;
  input.left = dx < -DEAD;
  input.down = dy > DEAD;
  input.up = dy < -DEAD;

  // atorado contra una mesa en un eje: rodearla por el otro
  const step = 0.5;
  if ((input.right || input.left) && blocked({ x: me.pos.x + Math.sign(dx) * step, y: me.pos.y }, s.obstacles)
    && !input.up && !input.down) input.down = true;
  if ((input.up || input.down) && blocked({ x: me.pos.x, y: me.pos.y + Math.sign(dy) * step }, s.obstacles)
    && !input.left && !input.right) input.right = true;
  return input;
}
