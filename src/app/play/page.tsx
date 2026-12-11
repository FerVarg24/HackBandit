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
  ok: '', stunned: '😵 Aturdido', frozen: '🧊 Congelado por el juez', internet_cut: '📡 Te cortaron el internet', mac_closed: '💻 Te cerraron la Mac: ve a abrirla', // design-lint: ok (paleta y emoji del brief; sin design-lock por decisión del humano)
};

const C = { idle: '#222', bg: '#14141f', err: '#ff8fa3', paper: '#fff', cta: '#ffbe0b', veil: 'rgba(0,0,0,.85)' }; // design-lint: ok (paleta y emoji del brief; sin design-lock por decisión del humano)
const E = { pad: '🎮', look: '👀', flag: '🏁', box: '📦', rocket: '🚀', fist: '👊', plug: '🔌', clock: '⏱️', back: '👆' }; // design-lint: ok (paleta y emoji del brief; sin design-lock por decisión del humano)

function readSaved(key: string): string {
  if (typeof window === 'undefined') return '';
  try { return localStorage.getItem(key) ?? ''; } catch { return ''; }
}

export default function PlayPage() {
  const [name, setName] = useState('');
  const [github, setGithub] = useState('');
  const [net, setNet] = useState<ControlNet | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [focused, setFocused] = useState(true);
  const [info, setInfo] = useState<PrivateUpdate | null>(null);
  const pressed = useRef(new Set<InputKey>());

  // localStorage solo en el cliente y después de hidratar: con un inicializador perezoso
  // el HTML del servidor dejaba el botón Entrar `disabled` y React no lo corregía.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setName(readSaved('mc_name'));
    setGithub(readSaved('mc_github'));
  }, []);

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

  const color = info?.color ?? (net ? SLOT_COLORS[net.player.slot] : C.idle);

  if (!net) {
    return (
      <main style={wrap(C.bg)}>
        <h1 style={{ fontSize: 40, margin: 0 }}>{E.pad} Merge Conflict</h1>
        <form onSubmit={join} style={{ display: 'grid', gap: 12, width: 'min(360px, 100%)' }}>
          <input style={inp} placeholder="Tu nombre" maxLength={24} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          <input style={inp} placeholder="Usuario de GitHub (opcional)" value={github} onChange={(e) => setGithub(e.target.value)} />
          <button style={btn} disabled={busy || !name.trim()}>{busy ? 'Entrando…' : 'Entrar'}</button>
          {err && <p style={{ color: C.err, margin: 0 }}>{err}</p>}
        </form>
        <p style={{ opacity: 0.6 }}>Controles: WASD / flechas · Espacio = golpe · E = sabotaje</p>
      </main>
    );
  }

  return (
    <main style={wrap(color)} onClick={() => setFocused(true)}>
      <p style={{ fontSize: 22, margin: 0 }}>{net.player.name} · Jugador {net.player.slot + 1}</p>
      <h1 style={{ fontSize: 56, margin: 0, textAlign: 'center' }}>Voltea a la pantalla grande {E.look}</h1>
      {info ? (
        <div style={{ display: 'grid', gap: 8, fontSize: 24, textAlign: 'center' }}>
          {info.phase === 'lobby' && <div>Esperando a que empiece la partida…</div>}
          {info.phase === 'results' && <div>{E.flag} ¡DEMO TIME! Quedaste #{info.rank}</div>}
          {info.phase === 'playing' && <>
            <div>{E.box} En la mano: <b>{info.carrying}</b> · {E.rocket} Pusheados: <b>{info.pushed}</b> · #{info.rank}</div>
            <div>{E.fist} Golpe {info.hitReadyInMs > 0 ? `${(info.hitReadyInMs / 1000).toFixed(1)}s` : 'listo'} · {E.plug} Sabotaje {info.sabotageReadyInMs > 0 ? `${Math.ceil(info.sabotageReadyInMs / 1000)}s` : 'listo'}</div>
            <div>{E.clock} {Math.ceil(info.timeLeftMs / 1000)}s</div>
            {info.status !== 'ok' && <div style={{ fontWeight: 700 }}>{STATUS_TEXT[info.status]}</div>}
          </>}
          {info.lastMsg && <div style={{ fontWeight: 700 }}>{info.lastMsg}</div>}
        </div>
      ) : <div style={{ fontSize: 22 }}>Conectado. Esperando a la pantalla grande…</div>}
      <p style={{ opacity: 0.75 }}>WASD / flechas · Espacio = golpe · E = sabotaje</p>
      {!focused && (
        <div style={{ position: 'fixed', inset: 0, background: C.veil, display: 'grid', placeItems: 'center', fontSize: 40, cursor: 'pointer' }}>
          {E.back} Click para volver al juego
        </div>
      )}
    </main>
  );
}

const wrap = (bg: string): React.CSSProperties => ({
  minHeight: '100vh', background: bg, color: C.paper, display: 'flex', flexDirection: 'column', alignItems: 'center',
  justifyContent: 'center', gap: 24, padding: 16, fontFamily: 'system-ui, sans-serif', userSelect: 'none',
});
const inp: React.CSSProperties = { fontSize: 20, padding: '12px 14px', borderRadius: 10, border: 'none' };
const btn: React.CSSProperties = { fontSize: 22, padding: '12px 14px', borderRadius: 10, border: 'none', background: C.cta, fontWeight: 700, cursor: 'pointer' };
