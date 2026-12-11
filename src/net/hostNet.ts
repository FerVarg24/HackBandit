// Agente A — red del host.
import type { RealtimeChannel } from '@supabase/supabase-js';
import { ensureAnonSession, supabase } from '@/lib/supabase';
import {
  RT, controlChannel,
  type CrowdEventRow, type InputMsg, type MatchRow, type PlayerRow, type PrivateUpdate, type ReleaseAllMsg,
} from '@/shared/contract';

export interface HostNetHandlers {
  onPlayers(players: PlayerRow[]): void; // lista completa del lobby cada vez que cambia
  onInput(playerId: string, msg: InputMsg): void;
  onReleaseAll(playerId: string, msg: ReleaseAllMsg): void;
  onCrowdEvent(ev: CrowdEventRow): void; // INSERT y UPDATE (power++) de crowd_events
}

export interface ResultIn { slot: number; name: string; github: string | null; pushed: number; rank: number; is_bot: boolean }

export interface HostNet {
  readonly match: MatchRow;
  /** Abre un nuevo lobby (cierra el anterior). */
  openLobby(): Promise<MatchRow>;
  startMatch(): Promise<void>; // status → 'playing'
  endMatch(results: ResultIn[]): Promise<void>;
  sendPrivate(playerId: string, update: PrivateUpdate): void; // ≤ 2 Hz por jugador
  dispose(): void;
}

export async function createHostNet(h: HostNetHandlers): Promise<HostNet> {
  await ensureAnonSession();
  const sb = supabase();
  const controls = new Map<string, RealtimeChannel>();
  let match: MatchRow;

  const syncControls = (players: PlayerRow[]) => {
    const ids = new Set(players.map((p) => p.id));
    for (const [id, ch] of controls) if (!ids.has(id)) { sb.removeChannel(ch); controls.delete(id); }
    for (const p of players) {
      if (controls.has(p.id)) continue;
      const ch = sb.channel(controlChannel(p.id), { config: { broadcast: { self: false } } })
        .on('broadcast', { event: RT.INPUT }, ({ payload }) => h.onInput(p.id, payload as InputMsg))
        .on('broadcast', { event: RT.RELEASE_ALL }, ({ payload }) => h.onReleaseAll(p.id, payload as ReleaseAllMsg))
        .subscribe();
      controls.set(p.id, ch);
    }
  };

  const refreshPlayers = async () => {
    const { data } = await sb.from('players').select('*').eq('match_id', match.id).order('slot');
    const players = (data ?? []) as PlayerRow[];
    syncControls(players);
    h.onPlayers(players);
  };

  const openLobby = async () => {
    await sb.from('matches').update({ status: 'results', ended_at: new Date().toISOString() }).neq('status', 'results');
    const { data, error } = await sb.from('matches').insert({ status: 'lobby' }).select().single();
    if (error) throw error;
    match = data as MatchRow;
    for (const ch of controls.values()) sb.removeChannel(ch);
    controls.clear();
    h.onPlayers([]);
    return match;
  };

  await openLobby();

  const db = sb.channel('host-db')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'players' }, (payload) => {
      const row = (payload.new ?? payload.old) as Partial<PlayerRow>;
      if (!row.match_id || row.match_id === match.id) void refreshPlayers();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'crowd_events' }, (payload) => {
      const row = payload.new as CrowdEventRow;
      if (row?.match_id === match.id && match.status === 'playing') h.onCrowdEvent(row);
    })
    .subscribe();

  return {
    get match() { return match; },
    openLobby,
    async startMatch() {
      const { data } = await sb.from('matches').update({ status: 'playing', started_at: new Date().toISOString() })
        .eq('id', match.id).select().single();
      if (data) match = data as MatchRow;
    },
    async endMatch(results) {
      await sb.from('results').insert(results.map((r) => ({ ...r, match_id: match.id })));
      const { data } = await sb.from('matches').update({ status: 'results', ended_at: new Date().toISOString() })
        .eq('id', match.id).select().single();
      if (data) match = data as MatchRow;
    },
    sendPrivate(playerId, update) {
      void controls.get(playerId)?.send({ type: 'broadcast', event: RT.PRIVATE, payload: update });
    },
    dispose() {
      sb.removeChannel(db);
      for (const ch of controls.values()) sb.removeChannel(ch);
      controls.clear();
    },
  };
}
