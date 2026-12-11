// Agente A — red del control (/play).
import { ensureAnonSession, supabase } from '@/lib/supabase';
import { RT, controlChannel, type InputKey, type PlayerRow, type PrivateUpdate } from '@/shared/contract';

export interface ControlNet {
  player: PlayerRow;
  sendKey(key: InputKey, down: boolean): void; // solo en cambios
  releaseAll(): void;
  onPrivate(cb: (u: PrivateUpdate) => void): void;
  dispose(): void;
}

export async function joinAsControl(name: string, github: string): Promise<ControlNet> {
  await ensureAnonSession();
  const sb = supabase();
  const { data, error } = await sb.rpc('join_match', { p_name: name, p_github: github });
  if (error) throw error;
  const player = data as PlayerRow;
  const listeners: ((u: PrivateUpdate) => void)[] = [];
  let seq = 0;
  const ch = sb.channel(controlChannel(player.id), { config: { broadcast: { self: false } } })
    .on('broadcast', { event: RT.PRIVATE }, ({ payload }) => listeners.forEach((cb) => cb(payload as PrivateUpdate)))
    .subscribe();
  return {
    player,
    sendKey(key, down) { void ch.send({ type: 'broadcast', event: RT.INPUT, payload: { key, down, seq: ++seq } }); },
    releaseAll() { void ch.send({ type: 'broadcast', event: RT.RELEASE_ALL, payload: { seq: ++seq } }); },
    onPrivate(cb) { listeners.push(cb); },
    dispose() { sb.removeChannel(ch); },
  };
}
