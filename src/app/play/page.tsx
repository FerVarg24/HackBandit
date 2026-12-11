'use client';
// Agente A — control del jugador. Solo manda keydown/keyup; al perder foco suelta todo.
import { useEffect, useRef, useState } from 'react';
import { joinAsControl, type ControlNet } from '@/net/controlNet';
import { supabase } from '@/lib/supabase';
import { SLOT_COLORS, type InputKey, type PrivateUpdate } from '@/shared/contract';

const KEYMAP: Record<string, InputKey> = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right', Space: 'action', KeyJ: 'action', KeyE: 'sabotage', KeyK: 'sabotage',
};

const STATUS_TEXT: Record<PrivateUpdate['status'], string> = {
  ok: '', stunned: '😵 Aturdido', frozen: '🧊 Congelado por el juez', internet_cut: '📡 Te cortaron el internet', mac_closed: '💻 Te cerraron la Mac: ve a abrirla',
};

function readSaved(key: string): string {
  if (typeof window === 'undefined') return '';
  try { return localStorage.getItem(key) ?? ''; } catch { return ''; }
}

export default function PlayPage() {
  const [name, setName] = useState(() => readSaved('mc_name'));
  const [github, setGithub] = useState(() => readSaved('mc_github'));
  const [net, setNet] = useState<ControlNet | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [focused, setFocused] = useState(true);
  const [info, setInfo] = useState<PrivateUpdate | null>(null);
  const pressed = useRef(new Set<InputKey>());

  useEffect(() => {
    if (!net) return;
    const release = () => { if (pressed.current.size) { pressed.current.clear(); net.releaseAll(); } };
    const down = (e: KeyboardEvent) => {
      const k = KEYMAP[e.code]; if (!k) return;
      e.preventDefault();
      if (pressed.current.has(k)) return; // ignora auto-repeat
      pressed.current.add(k); net.sendKey(k, true);
    };
    const up = (e: KeyboardEvent) => {
      const k = KEYMAP[e.code]; if (!k) return;
      e.preventDefault();
      if (!pressed.current.delete(k)) return;
      net.sendKey(k, false);
    };
    const blur = () => { release(); setFocused(false); };
    const vis = () => { if (document.hidden) blur(); };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    document.addEventListener('visibilitychange', vis);
    net.onPrivate(setInfo);
    return () => {
      window.removeEventListener('keydown', down); window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur); document.removeEventListener('visibilitychange', vis);
    };
  }, [net]);

  async function join(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true); setErr('');
    try {
      try { localStorage.setItem('mc_name', name.trim()); localStorage.setItem('mc_github', github.trim()); } catch {}
      const n = await joinAsControl(name.trim(), github.trim().replace(/^@/, ''));
      // Claude lee tu repo en el lobby (Edge Function de D). Fire-and-forget: si falla hay fallback.
      void supabase().functions.invoke('github-features', { body: { playerId: n.player.id } }).catch(() => {});
      setNet(n);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setErr(msg.includes('no lobby') ? 'Todavía no hay lobby abierto en la pantalla grande.' : msg.includes('full') ? 'La partida está llena (4/4).' : msg);
    } finally { setBusy(false); }
  }

  const color = info?.color ?? (net ? SLOT_COLORS[net.player.slot] : '#222');

  if (!net) {
    return (
      <main style={wrap('#14141f')}>
        <h1 style={{ fontSize: 40, margin: 0 }}>🎮 Merge Conflict</h1>
        <form onSubmit={join} style={{ display: 'grid', gap: 12, width: 'min(360px, 100%)' }}>
          <input suppressHydrationWarning style={inp} placeholder="Tu nombre" maxLength={24} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          <input suppressHydrationWarning style={inp} placeholder="Usuario de GitHub (opcional)" value={github} onChange={(e) => setGithub(e.target.value)} />
          <button style={btn} disabled={busy || !name.trim()}>{busy ? 'Entrando…' : 'Entrar'}</button>
          {err && <p style={{ color: '#ff8fa3', margin: 0 }}>{err}</p>}
        </form>
        <p style={{ opacity: 0.6 }}>Controles: WASD / flechas · Espacio = golpe · E = sabotaje</p>
      </main>
    );
  }

  return (
    <main style={wrap(color)} onClick={() => setFocused(true)}>
      <p style={{ fontSize: 22, margin: 0 }}>{net.player.name} · Jugador {net.player.slot + 1}</p>
      <h1 style={{ fontSize: 56, margin: 0, textAlign: 'center' }}>Voltea a la pantalla grande 👀</h1>
      {info ? (
        <div style={{ display: 'grid', gap: 8, fontSize: 24, textAlign: 'center' }}>
          {info.phase === 'lobby' && <div>Esperando a que empiece la partida…</div>}
          {info.phase === 'results' && <div>🏁 ¡DEMO TIME! Quedaste #{info.rank}</div>}
          {info.phase === 'playing' && <>
            <div>📦 En la mano: <b>{info.carrying}</b> · 🚀 Pusheados: <b>{info.pushed}</b> · #{info.rank}</div>
            <div>👊 Golpe {info.hitReadyInMs > 0 ? `${(info.hitReadyInMs / 1000).toFixed(1)}s` : 'listo'} · 🔌 Sabotaje {info.sabotageReadyInMs > 0 ? `${Math.ceil(info.sabotageReadyInMs / 1000)}s` : 'listo'}</div>
            <div>⏱️ {Math.ceil(info.timeLeftMs / 1000)}s</div>
            {info.status !== 'ok' && <div style={{ fontWeight: 700 }}>{STATUS_TEXT[info.status]}</div>}
          </>}
          {info.lastMsg && <div style={{ fontWeight: 700 }}>{info.lastMsg}</div>}
        </div>
      ) : <div style={{ fontSize: 22 }}>Conectado. Esperando a la pantalla grande…</div>}
      <p style={{ opacity: 0.75 }}>WASD / flechas · Espacio = golpe · E = sabotaje</p>
      {!focused && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.85)', display: 'grid', placeItems: 'center', fontSize: 40, cursor: 'pointer' }}>
          👆 Click para volver al juego
        </div>
      )}
    </main>
  );
}

const wrap = (bg: string): React.CSSProperties => ({
  minHeight: '100vh', background: bg, color: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center',
  justifyContent: 'center', gap: 24, padding: 16, fontFamily: 'system-ui, sans-serif', userSelect: 'none',
});
const inp: React.CSSProperties = { fontSize: 20, padding: '12px 14px', borderRadius: 10, border: 'none' };
const btn: React.CSSProperties = { fontSize: 22, padding: '12px 14px', borderRadius: 10, border: 'none', background: '#ffbe0b', fontWeight: 700, cursor: 'pointer' };
