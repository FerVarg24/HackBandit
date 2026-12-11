// Agente B — sabotajes: cortar internet de una laptop rival o cerrarle la Mac al rival más cercano.
import {
  CLOSE_MAC_STUN_MS, CUT_INTERNET_MS, LAPTOP_RADIUS, SABOTAGE_COOLDOWN_MS,
  type GameEvent, type GameState, type PlayerState, type Vec2,
} from '../shared/contract';

const dist2 = (a: Vec2, b: Vec2) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

export function sabotage(s: GameState, p: PlayerState, events: GameEvent[]) {
  if (s.now < p.sabotageCooldownUntil) return;
  const lap = s.laptops.find((l) => l.slot !== p.slot && dist2(l.pos, p.pos) <= LAPTOP_RADIUS * LAPTOP_RADIUS);
  if (lap) {
    lap.internetCutUntil = s.now + CUT_INTERNET_MS;
    p.sabotageCooldownUntil = s.now + SABOTAGE_COOLDOWN_MS;
    events.push({ type: 'sabotage', by: p.slot, target: lap.slot, kind: 'cut_internet' });
    return;
  }
  let target: PlayerState | null = null;
  for (const o of s.players) {
    if (o !== p && (!target || dist2(o.pos, p.pos) < dist2(target.pos, p.pos))) target = o;
  }
  if (!target) return;
  s.laptops[target.slot].closed = true;
  target.stunnedUntil = Math.max(target.stunnedUntil, s.now + CLOSE_MAC_STUN_MS);
  p.sabotageCooldownUntil = s.now + SABOTAGE_COOLDOWN_MS;
  events.push({ type: 'sabotage', by: p.slot, target: target.slot, kind: 'close_mac' });
}

/** El dueño toca su Mac cerrada: la abre (ese tick no pushea). Devuelve true si la abrió. */
export function reopenMac(s: GameState, p: PlayerState, events: GameEvent[]): boolean {
  const lap = s.laptops[p.slot];
  if (!lap.closed || dist2(lap.pos, p.pos) > LAPTOP_RADIUS * LAPTOP_RADIUS) return false;
  lap.closed = false;
  events.push({ type: 'mac_opened', slot: p.slot });
  return true;
}
