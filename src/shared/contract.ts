/**
 * CONTRATO COMPARTIDO — Merge Conflict
 * Este archivo es la única fuente de verdad entre agentes.
 * NO lo cambies sin avisar a los demás (y commitea el cambio solo).
 * Coordenadas: plano 2D en "tiles". x → derecha, y → abajo (en three.js: y del contrato = z del mundo).
 */

// ---------- Constantes de juego ----------
export const MAX_PLAYERS = 4;
export const TICK_HZ = 20; // simulación del host
export const MATCH_DURATION_MS = 120_000; // DEMO TIME a los 2 min
export const MAP_W = 24;
export const MAP_H = 16;
export const PLAYER_SPEED = 5; // tiles/s
export const PLAYER_RADIUS = 0.4;
export const PICKUP_RADIUS = 0.7;
export const LAPTOP_RADIUS = 1.0; // distancia para pushear / sabotear laptop
export const HIT_RANGE = 1.2;
export const HIT_COOLDOWN_MS = 800;
export const SABOTAGE_COOLDOWN_MS = 10_000;
export const CUT_INTERNET_MS = 6_000;
export const CLOSE_MAC_STUN_MS = 1_500;
export const STUN_ON_HIT_MS = 700;
export const MAX_COINS_ON_MAP = 14;
export const COIN_SPAWN_EVERY_MS = 1_200;
export const CROWD_COOLDOWN_S = 15; // validado en Postgres (RPC)
export const CROWD_ANNOUNCE_MS = 2_000; // sombra/indicador antes de caer
export const CROWD_MERGE_WINDOW_S = 3; // pedidos iguales dentro de esta ventana se fusionan (power++)
export const PRIVATE_UPDATE_HZ = 2; // host → control, máx

export const SLOT_COLORS = ['#ff4d6d', '#3a86ff', '#06d6a0', '#ffbe0b'] as const;

// ---------- Tipos básicos ----------
export type Slot = 0 | 1 | 2 | 3;
export interface Vec2 { x: number; y: number }

export type Phase = 'lobby' | 'playing' | 'results';
export type SabotageKind = 'cut_internet' | 'close_mac';
export type CrowdEventKind = 'pizza_rain' | 'wifi_down' | 'judge_freeze' | 'merge_conflict';

// ---------- Input (control → host) ----------
export type InputKey = 'up' | 'down' | 'left' | 'right' | 'action' | 'sabotage';
export type InputSnapshot = Record<InputKey, boolean>;
export const EMPTY_INPUT: InputSnapshot = { up: false, down: false, left: false, right: false, action: false, sabotage: false };

/** Broadcast event 'input' en el canal `control:{playerId}`. Solo en keydown/keyup. */
export interface InputMsg { key: InputKey; down: boolean; seq: number }
/** Broadcast event 'release_all' (pérdida de foco). */
export interface ReleaseAllMsg { seq: number }

// ---------- Estado de juego (vive SOLO en el host) ----------
export interface PlayerState {
  id: string; // players.id (uuid) o 'bot-N'
  slot: Slot;
  name: string;
  github: string | null;
  isBot: boolean;
  features: string[];
  pos: Vec2;
  facing: Vec2; // vector unitario, último movimiento
  carrying: number; // commits en la mano (se caen al recibir golpe)
  pushed: number; // commits seguros (puntaje)
  stunnedUntil: number; // ms (state.now)
  frozenUntil: number;
  hitCooldownUntil: number;
  sabotageCooldownUntil: number;
}

export interface LaptopState {
  slot: Slot; // dueño
  pos: Vec2;
  internetCutUntil: number; // no acepta push
  closed: boolean; // Mac cerrada: no acepta push hasta que el dueño la toque
}

export interface CoinState { id: number; pos: Vec2; dropped: boolean }

export interface Obstacle { x: number; y: number; w: number; h: number; kind: 'desk' | 'coffee' | 'plug' | 'wall' }

/** Evento del público ya programado en el host (con sombra hasta strikeAt). */
export interface Hazard {
  id: number; // crowd_events.id
  kind: CrowdEventKind;
  power: number; // 1 + fusiones
  targetSlot: Slot | null;
  pos: Vec2; // donde se dibuja la sombra (sigue al target hasta strikeAt)
  radius: number;
  strikeAt: number;
  struck: boolean;
}

export interface GameState {
  phase: Phase;
  now: number; // ms desde inicio de partida (lo avanza step)
  endsAt: number; // = MATCH_DURATION_MS
  players: PlayerState[];
  laptops: LaptopState[];
  coins: CoinState[];
  obstacles: Obstacle[];
  hazards: Hazard[];
  wifiDownUntil: number; // nadie puede pushear
  nextCoinAt: number;
  nextId: number;
  winnerSlot: Slot | null;
}

// ---------- Eventos de juego (salida de step, para HUD/toasts/sonidos) ----------
export type GameEvent =
  | { type: 'pickup'; slot: Slot; carrying: number }
  | { type: 'push'; slot: Slot; amount: number; pushed: number }
  | { type: 'push_blocked'; slot: Slot; reason: 'internet' | 'mac_closed' | 'wifi_down' }
  | { type: 'hit'; by: Slot; target: Slot; dropped: number }
  | { type: 'sabotage'; by: Slot; target: Slot; kind: SabotageKind }
  | { type: 'mac_opened'; slot: Slot }
  | { type: 'crowd_announce'; hazardId: number; kind: CrowdEventKind; targetSlot: Slot | null; power: number }
  | { type: 'crowd_strike'; hazardId: number; kind: CrowdEventKind; targetSlot: Slot | null; power: number }
  | { type: 'demo_time'; winnerSlot: Slot | null };

// ---------- API del motor (src/game, Agente B) ----------
export interface LobbyPlayer { id: string; name: string; github: string | null; features: string[]; slot: Slot; isBot: boolean }
export interface CrowdEventIn { id: number; kind: CrowdEventKind; power: number; targetSlot: Slot | null }

export interface GameEngine {
  /** Rellena con bots hasta MAX_PLAYERS. */
  createGame(humans: Omit<LobbyPlayer, 'isBot'>[], seed?: number): GameState;
  /** Avanza dtMs. Muta state. inputs incluye a TODOS (bots ya resueltos por botInput). */
  step(state: GameState, inputs: Record<Slot, InputSnapshot>, dtMs: number): GameEvent[];
  botInput(state: GameState, slot: Slot): InputSnapshot;
  /** Programa un hazard (sombra) o, si ya existe con ese id, actualiza su power. */
  addCrowdEvent(state: GameState, ev: CrowdEventIn): GameEvent[];
}

// ---------- Host → control (privado, ≤ PRIVATE_UPDATE_HZ) ----------
/** Broadcast event 'private' en el canal `control:{playerId}`. */
export interface PrivateUpdate {
  phase: Phase;
  slot: Slot;
  color: string;
  carrying: number;
  pushed: number;
  rank: number; // 1..4
  hitReadyInMs: number;
  sabotageReadyInMs: number;
  status: 'ok' | 'stunned' | 'frozen' | 'internet_cut' | 'mac_closed';
  timeLeftMs: number;
  lastMsg?: string; // ej. "Te tiraron 3 commits 😵"
}

// ---------- Realtime: nombres de canales/eventos ----------
export const controlChannel = (playerId: string) => `control:${playerId}`;
export const RT = { INPUT: 'input', RELEASE_ALL: 'release_all', PRIVATE: 'private' } as const;

// ---------- Filas de DB (ver supabase/migrations) ----------
export interface MatchRow { id: string; status: Phase; created_at: string; started_at: string | null; ended_at: string | null }
export interface PlayerRow {
  id: string; match_id: string; user_id: string; name: string; github: string | null; slot: Slot;
  features: string[]; features_status: 'pending' | 'ready' | 'fallback'; created_at: string;
}
export interface CrowdEventRow {
  id: number; match_id: string; kind: CrowdEventKind; target_slot: Slot | null; power: number;
  requested_by: string[]; created_at: string; updated_at: string;
}
export interface ResultRow { id: number; match_id: string; slot: Slot; name: string; github: string | null; pushed: number; rank: number; is_bot: boolean }

// ---------- Features / toasts (src/features, Agente D) ----------
export const FALLBACK_FEATURES = [
  'login con Google', 'dark mode', 'un botón que no hace nada', 'IA que pide perdón',
  'blockchain para el café', 'README con emojis', 'tests (mentira)', 'deploy un viernes',
];
