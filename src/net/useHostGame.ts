'use client';
// Agente A — hook del host: lobby + red + motor + updates privados.
// Imports relativos: vitest no resuelve el alias @/. hostNet se carga dinámicamente (toca Supabase).
import { useCallback, useEffect, useRef, useState } from 'react';
import { engine } from '../game/engine';
import {
  EMPTY_INPUT, PRIVATE_UPDATE_HZ, SLOT_COLORS, TICK_HZ,
  type GameEvent, type GameState, type InputMsg, type InputSnapshot, type Phase, type PlayerRow,
  type PlayerState, type PrivateUpdate, type Slot,
} from '../shared/contract';
import type { HostNet, ResultIn } from './hostNet';

export interface LobbyEntry {
  id: string;
  slot: Slot;
  name: string;
  github: string | null;
  features: string[];
  featuresStatus: PlayerRow['features_status'];
}

export function toLobbyEntry(p: PlayerRow): LobbyEntry {
  return { id: p.id, slot: p.slot, name: p.name, github: p.github, features: p.features, featuresStatus: p.features_status };
}

export function applyInput(snap: InputSnapshot, msg: InputMsg): void {
  if (msg.key in snap) snap[msg.key] = msg.down;
}

export function releaseAllInput(snap: InputSnapshot): void {
  Object.assign(snap, EMPTY_INPUT);
}

/** Devuelve true como máximo una vez cada intervalMs por clave. */
export function createThrottle(intervalMs: number): (key: string, now: number) => boolean {
  const last = new Map<string, number>();
  return (key, now) => {
    const prev = last.get(key);
    if (prev !== undefined && now - prev < intervalMs) return false;
    last.set(key, now);
    return true;
  };
}

export function rankPlayers(state: GameState): PlayerState[] {
  return [...state.players].sort((a, b) => b.pushed - a.pushed || a.slot - b.slot);
}

export function buildResults(state: GameState): ResultIn[] {
  return rankPlayers(state).map((p, i) => ({
    slot: p.slot, name: p.name, github: p.github, pushed: p.pushed, rank: i + 1, is_bot: p.isBot,
  }));
}

export function buildPrivateUpdate(state: GameState, p: PlayerState, lastMsg?: string): PrivateUpdate {
  const laptop = state.laptops.find((l) => l.slot === p.slot);
  const status: PrivateUpdate['status'] =
    p.frozenUntil > state.now ? 'frozen'
      : p.stunnedUntil > state.now ? 'stunned'
        : laptop?.closed ? 'mac_closed'
          : laptop && laptop.internetCutUntil > state.now ? 'internet_cut'
            : 'ok';
  return {
    phase: state.phase,
    slot: p.slot,
    color: SLOT_COLORS[p.slot],
    carrying: p.carrying,
    pushed: p.pushed,
    rank: rankPlayers(state).findIndex((r) => r.slot === p.slot) + 1,
    hitReadyInMs: Math.max(0, p.hitCooldownUntil - state.now),
    sabotageReadyInMs: Math.max(0, p.sabotageCooldownUntil - state.now),
    status,
    timeLeftMs: Math.max(0, state.endsAt - state.now),
    ...(lastMsg ? { lastMsg } : {}),
  };
}

function messageFor(ev: GameEvent, slot: Slot): string | null {
  switch (ev.type) {
    case 'push': return ev.slot === slot ? `Pusheaste ${ev.amount} commits 🚀` : null; // design-lint: ok (texto del PrivateUpdate.lastMsg, como el ejemplo del contrato)
    case 'hit':
      if (ev.target === slot) return `Te tiraron ${ev.dropped} commits 😵`; // design-lint: ok (texto del PrivateUpdate.lastMsg, como el ejemplo del contrato)
      return ev.by === slot ? `Le tiraste ${ev.dropped} commits 💥` : null; // design-lint: ok (texto del PrivateUpdate.lastMsg, como el ejemplo del contrato)
    case 'sabotage': return ev.target === slot ? (ev.kind === 'close_mac' ? 'Te cerraron la Mac 💻' : 'Te cortaron el internet 📵') : null; // design-lint: ok (texto del PrivateUpdate.lastMsg, como el ejemplo del contrato)
    case 'push_blocked': return ev.slot === slot ? 'No puedes pushear ahora 🚫' : null; // design-lint: ok (texto del PrivateUpdate.lastMsg, como el ejemplo del contrato)
    case 'demo_time': return ev.winnerSlot === slot ? '¡Ganaste el DEMO TIME! 🏆' : 'DEMO TIME 🎤'; // design-lint: ok (texto del PrivateUpdate.lastMsg, como el ejemplo del contrato)
    default: return null;
  }
}

const emptyInputs = (): Record<Slot, InputSnapshot> => ({
  0: { ...EMPTY_INPUT }, 1: { ...EMPTY_INPUT }, 2: { ...EMPTY_INPUT }, 3: { ...EMPTY_INPUT },
});

export interface HostGame {
  phase: Phase;
  players: LobbyEntry[]; // lobby
  state: GameState | null;
  events: GameEvent[]; // lote del último tick (arreglo nuevo en cada tick)
  matchId: string | null;
  error: string | null; // red caída: start() igual juega con bots
  start(): void;
  restart(): void;
}

export function useHostGame(): HostGame {
  const [phase, setPhase] = useState<Phase>('lobby');
  const [players, setPlayers] = useState<LobbyEntry[]>([]);
  const [state, setState] = useState<GameState | null>(null);
  const [events, setEvents] = useState<GameEvent[]>([]);
  const [matchId, setMatchId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const net = useRef<HostNet | null>(null);
  const game = useRef<GameState | null>(null);
  const lobby = useRef<PlayerRow[]>([]);
  const slotById = useRef(new Map<string, Slot>());
  const inputs = useRef(emptyInputs());
  const pendingMsg = useRef(new Map<Slot, string>());
  const crowdEvents = useRef<GameEvent[]>([]);
  const loop = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopLoop = () => {
    if (loop.current) clearInterval(loop.current);
    loop.current = null;
  };

  useEffect(() => {
    let disposed = false;
    import('./hostNet')
      .then(({ createHostNet }) => createHostNet({
        onPlayers(ps) {
          lobby.current = ps;
          slotById.current = new Map(ps.map((p) => [p.id, p.slot]));
          setPlayers(ps.map(toLobbyEntry));
        },
        onInput(id, msg) {
          const slot = slotById.current.get(id);
          if (slot !== undefined) applyInput(inputs.current[slot], msg);
        },
        onReleaseAll(id) {
          const slot = slotById.current.get(id);
          if (slot !== undefined) releaseAllInput(inputs.current[slot]);
        },
        onCrowdEvent(row) {
          const g = game.current;
          if (!g || g.phase !== 'playing') return;
          const evs = engine.addCrowdEvent(g, { id: row.id, kind: row.kind, power: row.power, targetSlot: row.target_slot });
          crowdEvents.current.push(...evs);
        },
      }))
      .then((n) => {
        if (disposed) { n.dispose(); return; }
        net.current = n;
        setMatchId(n.match.id);
      })
      .catch((e: unknown) => { if (!disposed) setError(e instanceof Error ? e.message : String(e)); });
    return () => {
      disposed = true;
      stopLoop();
      net.current?.dispose();
      net.current = null;
    };
  }, []);

  const start = useCallback(() => {
    stopLoop();
    const humans = lobby.current.map((p) => ({ id: p.id, name: p.name, github: p.github, features: p.features, slot: p.slot }));
    const g = engine.createGame(humans);
    game.current = g;
    inputs.current = emptyInputs();
    pendingMsg.current.clear();
    crowdEvents.current = [];
    const allow = createThrottle(1000 / PRIVATE_UPDATE_HZ);
    void net.current?.startMatch();
    setEvents([]);
    setPhase('playing');
    setState({ ...g });

    loop.current = setInterval(() => {
      const per = {} as Record<Slot, InputSnapshot>;
      for (const p of g.players) per[p.slot] = p.isBot ? engine.botInput(g, p.slot) : inputs.current[p.slot];
      const evs = engine.step(g, per, 1000 / TICK_HZ);
      for (const ev of evs) {
        for (const p of g.players) {
          const m = messageFor(ev, p.slot);
          if (m) pendingMsg.current.set(p.slot, m);
        }
      }
      const batch = [...crowdEvents.current, ...evs];
      crowdEvents.current = [];
      setEvents(batch);

      const over = g.phase !== 'playing';
      const now = Date.now();
      for (const p of g.players) {
        if (p.isBot || !net.current) continue;
        if (!over && !allow(p.id, now)) continue;
        net.current.sendPrivate(p.id, buildPrivateUpdate(g, p, pendingMsg.current.get(p.slot)));
        pendingMsg.current.delete(p.slot);
      }
      setState({ ...g });
      if (over) {
        stopLoop();
        setPhase('results');
        void net.current?.endMatch(buildResults(g));
      }
    }, 1000 / TICK_HZ);
  }, []);

  const restart = useCallback(() => {
    stopLoop();
    game.current = null;
    setState(null);
    setEvents([]);
    setPhase('lobby');
    const n = net.current;
    if (n) void n.openLobby().then((m) => setMatchId(m.id)).catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, []);

  return { phase, players, state, events, matchId, error, start, restart };
}
