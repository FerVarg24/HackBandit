import type { GameEvent, GameState, Phase, Slot } from '@/shared/contract';

export interface LobbyEntry {
  id: string;
  slot: Slot;
  name: string;
  github: string | null;
  features: string[];
  featuresStatus: 'pending' | 'ready' | 'fallback';
}

/** Lo que la pantalla /host necesita del juego: lo cumple el loop local y `useHostGame` (MC-008). */
export interface HostView {
  phase: Phase;
  players: LobbyEntry[];
  state: GameState | null;
  /** Lote de eventos del último tick (arreglo nuevo en cada tick). */
  events: GameEvent[];
  start(): void;
  restart(): void;
}
