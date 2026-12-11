import { pushMessage } from '@/features/pushMessage';
import type { CrowdEventKind, GameEvent, GameState, Slot } from '@/shared/contract';

export type FeedTone = 'push' | 'crowd' | 'hit' | 'warn';
export interface FeedItem { id: number; tone: FeedTone; slot: Slot | null; text: string }

export const CROWD_LABEL: Record<CrowdEventKind, string> = {
  pizza_rain: 'Lluvia de pizza',
  wifi_down: 'Se cayó el wifi',
  judge_freeze: 'El juez congela',
  merge_conflict: 'Merge conflict',
};

const BLOCK_LABEL = { internet: 'sin internet', mac_closed: 'con la Mac cerrada', wifi_down: 'sin wifi' } as const;
const SABOTAGE_LABEL = { cut_internet: 'le cortó el internet a', close_mac: 'le cerró la Mac a' } as const;

/** Convierte eventos del motor en toasts (pushes) y líneas del feed (todo lo demás). */
export class EventLog {
  private nextId = 1;
  private pushCounts = new Map<Slot, number>();

  reset() { this.pushCounts.clear(); }

  ingest(state: GameState, events: GameEvent[]): { toasts: FeedItem[]; feed: FeedItem[] } {
    const toasts: FeedItem[] = [];
    const feed: FeedItem[] = [];
    const name = (slot: Slot | null) => (slot === null ? 'todos' : state.players.find((p) => p.slot === slot)?.name ?? `Jugador ${slot + 1}`);
    const add = (list: FeedItem[], tone: FeedTone, slot: Slot | null, text: string) => list.push({ id: this.nextId++, tone, slot, text });

    for (const ev of events) {
      switch (ev.type) {
        case 'push': {
          const p = state.players.find((pl) => pl.slot === ev.slot);
          const n = this.pushCounts.get(ev.slot) ?? 0;
          this.pushCounts.set(ev.slot, n + 1);
          add(toasts, 'push', ev.slot, pushMessage(p?.name ?? name(ev.slot), p?.features ?? [], n));
          break;
        }
        case 'push_blocked': add(feed, 'warn', ev.slot, `${name(ev.slot)} no pudo pushear ${BLOCK_LABEL[ev.reason]}`); break;
        case 'hit': if (ev.dropped > 0) add(feed, 'hit', ev.by, `${name(ev.by)} le tiró ${ev.dropped} commits a ${name(ev.target)}`); break;
        case 'sabotage': add(feed, 'hit', ev.by, `${name(ev.by)} ${SABOTAGE_LABEL[ev.kind]} ${name(ev.target)}`); break;
        case 'crowd_announce': add(feed, 'crowd', ev.targetSlot, `El público lanza ${CROWD_LABEL[ev.kind]}${ev.power > 1 ? ` x${ev.power}` : ''} sobre ${name(ev.targetSlot)}`); break;
        case 'crowd_strike': add(feed, 'crowd', ev.targetSlot, `${CROWD_LABEL[ev.kind]} cayó sobre ${name(ev.targetSlot)}`); break;
        default: break;
      }
    }
    return { toasts, feed };
  }
}

export function ranking(state: GameState) {
  return [...state.players].sort((a, b) => b.pushed - a.pushed || b.carrying - a.carrying || a.slot - b.slot);
}

export function winnerOf(state: GameState) {
  if (state.winnerSlot !== null) return state.players.find((p) => p.slot === state.winnerSlot) ?? null;
  const [first, second] = ranking(state);
  return first && (!second || first.pushed > second.pushed) ? first : null;
}

export function formatClock(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
