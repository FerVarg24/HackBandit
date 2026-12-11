// Agente B — eventos del público: sombra que sigue al objetivo y golpea a los CROWD_ANNOUNCE_MS.
import {
  CROWD_ANNOUNCE_MS, MAP_H, MAP_W, STUN_ON_HIT_MS,
  type CrowdEventIn, type GameEvent, type GameState, type Hazard, type PlayerState, type Slot, type Vec2,
} from '../shared/contract';
import { blocked } from './map';

const dist2 = (a: Vec2, b: Vec2) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
const radiusFor = (power: number) => 1.5 + 0.5 * (power - 1);

/** Quien más commits pusheados tiene (empate → slot menor). */
export function leaderSlot(s: GameState): Slot {
  return s.players.reduce((a, b) => (b.pushed > a.pushed ? b : a)).slot;
}

/** Tira al piso los commits que carga `p`, alrededor suyo. Devuelve cuántos tiró. */
export function dropCarried(s: GameState, p: PlayerState): number {
  const n = p.carrying;
  p.carrying = 0;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2;
    const pos = {
      x: Math.max(0.5, Math.min(MAP_W - 0.5, p.pos.x + Math.cos(a) * 1.2)),
      y: Math.max(0.5, Math.min(MAP_H - 0.5, p.pos.y + Math.sin(a) * 1.2)),
    };
    s.coins.push({ id: s.nextId++, pos: blocked(pos, s.obstacles, 0.5) ? { ...p.pos } : pos, dropped: true });
  }
  return n;
}

export function addHazard(s: GameState, ev: CrowdEventIn): GameEvent[] {
  const existing = s.hazards.find((h) => h.id === ev.id);
  if (existing) {
    existing.power = ev.power;
    existing.radius = radiusFor(ev.power);
    return [];
  }
  const target = s.players[ev.targetSlot ?? leaderSlot(s)];
  s.hazards.push({
    id: ev.id, kind: ev.kind, power: ev.power, targetSlot: ev.targetSlot, pos: { ...target.pos },
    radius: radiusFor(ev.power), strikeAt: s.now + CROWD_ANNOUNCE_MS, struck: false,
  });
  return [{ type: 'crowd_announce', hazardId: ev.id, kind: ev.kind, targetSlot: ev.targetSlot, power: ev.power }];
}

function strike(s: GameState, h: Hazard) {
  const inside = s.players.filter((p) => dist2(p.pos, h.pos) <= h.radius * h.radius);
  switch (h.kind) {
    case 'pizza_rain':
      for (const p of inside) { dropCarried(s, p); p.stunnedUntil = Math.max(p.stunnedUntil, s.now + STUN_ON_HIT_MS); }
      break;
    case 'wifi_down':
      s.wifiDownUntil = Math.max(s.wifiDownUntil, s.now + 3_000 * h.power);
      break;
    case 'judge_freeze':
      for (const p of inside) p.frozenUntil = Math.max(p.frozenUntil, s.now + 1_500 * h.power);
      break;
    case 'merge_conflict': {
      const leader = s.players[leaderSlot(s)];
      const others = s.players.filter((p) => p !== leader);
      const other = (h.targetSlot !== null && h.targetSlot !== leader.slot)
        ? s.players[h.targetSlot]
        : others.reduce((a, b) => (b.carrying > a.carrying ? b : a));
      [leader.carrying, other.carrying] = [other.carrying, leader.carrying];
      break;
    }
  }
}

/** Mueve las sombras con su objetivo y dispara las que llegaron a strikeAt. */
export function stepHazards(s: GameState, events: GameEvent[]) {
  s.hazards = s.hazards.filter((h) => !h.struck);
  for (const h of s.hazards) {
    h.radius = radiusFor(h.power);
    if (s.now < h.strikeAt) {
      h.pos = { ...s.players[h.targetSlot ?? leaderSlot(s)].pos };
      continue;
    }
    strike(s, h);
    h.struck = true;
    events.push({ type: 'crowd_strike', hazardId: h.id, kind: h.kind, targetSlot: h.targetSlot, power: h.power });
  }
}
