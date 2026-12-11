'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { engine } from '@/game/engine';
import {
  EMPTY_INPUT, FALLBACK_FEATURES, TICK_HZ,
  type GameEvent, type GameState, type InputKey, type InputSnapshot, type Phase, type Slot,
} from '@/shared/contract';
import type { HostView, LobbyEntry } from '@/render/hud/types';

const KEYMAP: Record<string, InputKey> = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right', Space: 'action', KeyE: 'sabotage',
};

const LOCAL_PLAYER: LobbyEntry = {
  id: 'local', slot: 0, name: 'Tú', github: null, features: FALLBACK_FEATURES, featuresStatus: 'fallback',
};

/** Partida en esta misma pantalla (sin Supabase): el slot 0 se juega con el teclado, el resto son bots. */
export function useLocalHost(): HostView {
  const [phase, setPhase] = useState<Phase>('lobby');
  const [state, setState] = useState<GameState | null>(null);
  const [events, setEvents] = useState<GameEvent[]>([]);
  const input = useRef<InputSnapshot>({ ...EMPTY_INPUT });

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const k = KEYMAP[e.code];
      if (!k) return;
      if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
      input.current[k] = true;
    };
    const up = (e: KeyboardEvent) => { const k = KEYMAP[e.code]; if (k) input.current[k] = false; };
    const blur = () => { input.current = { ...EMPTY_INPUT }; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, []);

  useEffect(() => {
    if (phase !== 'playing') return;
    const s = engine.createGame([LOCAL_PLAYER]);
    setState({ ...s });
    const id = setInterval(() => {
      const inputs = {} as Record<Slot, InputSnapshot>;
      for (const p of s.players) inputs[p.slot] = p.isBot ? engine.botInput(s, p.slot) : input.current;
      const batch = engine.step(s, inputs, 1000 / TICK_HZ);
      setState({ ...s, players: s.players.map((p) => ({ ...p })) });
      setEvents(batch);
      if (s.phase === 'results') { clearInterval(id); setPhase('results'); }
    }, 1000 / TICK_HZ);
    return () => clearInterval(id);
  }, [phase]);

  const start = useCallback(() => setPhase('playing'), []);
  const restart = useCallback(() => { setState(null); setEvents([]); setPhase('lobby'); }, []);

  return { phase, players: [LOCAL_PLAYER], state, events, start, restart };
}
