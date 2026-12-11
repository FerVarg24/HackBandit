'use client';
// Agente C es dueño de esta página (render + HUD). Integración de red: hostNet (A). Motor: engine (B).
// ?local=1 → juegas el slot 0 con el teclado de esta misma pantalla (sin Supabase), para probar B + C.
import { useEffect, useRef, useState } from 'react';
import { engine } from '@/game/engine';
import { EMPTY_INPUT, TICK_HZ, type GameState, type InputKey, type InputSnapshot, type Slot } from '@/shared/contract';

const KEYMAP: Record<string, InputKey> = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right', Space: 'action', KeyE: 'sabotage',
};

export default function HostPage() {
  const [state, setState] = useState<GameState | null>(null);
  const localInput = useRef<InputSnapshot>({ ...EMPTY_INPUT });

  useEffect(() => {
    const s = engine.createGame([{ id: 'local', slot: 0, name: 'Tú', github: null, features: [] }]);
    const down = (e: KeyboardEvent) => { const k = KEYMAP[e.code]; if (k) localInput.current[k] = true; };
    const up = (e: KeyboardEvent) => { const k = KEYMAP[e.code]; if (k) localInput.current[k] = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    const id = setInterval(() => {
      if (s.phase !== 'playing') return;
      const inputs = {} as Record<Slot, InputSnapshot>;
      for (const p of s.players) inputs[p.slot] = p.isBot ? engine.botInput(s, p.slot) : localInput.current;
      engine.step(s, inputs, 1000 / TICK_HZ);
      setState({ ...s });
    }, 1000 / TICK_HZ);
    return () => { clearInterval(id); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  if (!state) return null;
  return (
    <main style={{ fontFamily: 'monospace', padding: 16 }}>
      <h2>HOST (debug) — {Math.ceil((state.endsAt - state.now) / 1000)}s</h2>
      <pre>{state.players.map((p) => `${p.name} (${p.pos.x.toFixed(1)}, ${p.pos.y.toFixed(1)}) carry=${p.carrying} pushed=${p.pushed}`).join('\n')}</pre>
    </main>
  );
}
