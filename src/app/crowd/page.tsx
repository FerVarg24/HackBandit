'use client';
// Agente A — público. Llama rpc('request_crowd_event'); el cooldown y la fusión los valida Postgres.
import { useEffect, useState } from 'react';
import { ensureAnonSession, supabase } from '@/lib/supabase';
import { CROWD_COOLDOWN_S, SLOT_COLORS, type CrowdEventKind } from '@/shared/contract';

const EVENTS: { kind: CrowdEventKind; emoji: string; label: string; desc: string; bg: string }[] = [
  { kind: 'pizza_rain', emoji: '🍕', label: 'Lluvia de pizza', desc: 'Le cae encima al líder y le tira commits', bg: SLOT_COLORS[0] }, // design-lint: ok (emoji del brief; sin design-lock por decisión del humano)
  { kind: 'wifi_down', emoji: '📶', label: 'Se cae el wifi', desc: 'Nadie puede pushear unos segundos', bg: SLOT_COLORS[1] }, // design-lint: ok (emoji del brief; sin design-lock por decisión del humano)
  { kind: 'judge_freeze', emoji: '🧑‍⚖️', label: 'Juez congela', desc: 'Congela al líder', bg: SLOT_COLORS[2] }, // design-lint: ok (emoji del brief; sin design-lock por decisión del humano)
  { kind: 'merge_conflict', emoji: '🔀', label: 'Merge conflict', desc: 'Intercambia commits entre dos jugadores', bg: SLOT_COLORS[3] }, // design-lint: ok (emoji del brief; sin design-lock por decisión del humano)
];

const BG = '#14141f'; // design-lint: ok (fondo del brief, sin tokens)
const PAPER = '#fff'; // design-lint: ok (paleta y emoji del brief; sin design-lock por decisión del humano)
const INK = '#111'; // design-lint: ok (texto sobre colores de slot)
const T = { title: '🍿 Público', wait: '⏳ Espera', combo: '🔥', go: '👀' }; // design-lint: ok (emoji del brief; sin design-lock por decisión del humano)

const secondsFromNow = (s: number) => Date.now() + s * 1000;

export default function CrowdPage() {
  const [ready, setReady] = useState(false);
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [now, setNow] = useState(0);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    ensureAnonSession().then(() => setReady(true)).catch((e) => setMsg(String(e?.message ?? e)));
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);

  const left = Math.max(0, Math.ceil((cooldownUntil - now) / 1000));

  async function fire(kind: CrowdEventKind) {
    if (left > 0 || !ready) return;
    setMsg('');
    const { data, error } = await supabase().rpc('request_crowd_event', { p_kind: kind, p_target_slot: null });
    if (error) {
      const m = error.message.match(/cooldown:(\d+)/);
      if (m) { setCooldownUntil(secondsFromNow(Number(m[1]))); return; }
      setMsg(error.message.includes('no match') ? 'No hay partida en curso. ¡Espera a la siguiente!' : error.message);
      return;
    }
    setCooldownUntil(secondsFromNow(CROWD_COOLDOWN_S));
    setMsg(data?.power > 1 ? `¡Combo x${data.power}! Se juntó con otros ${T.combo}` : `¡Lanzado! Mira la pantalla grande ${T.go}`);
  }

  return (
    <main style={{ minHeight: '100vh', background: BG, color: PAPER, padding: 16, fontFamily: 'system-ui, sans-serif', display: 'grid', gap: 12, alignContent: 'start', maxWidth: 520, margin: '0 auto' }}>
      <h1 style={{ margin: '8px 0 0' }}>{T.title}</h1>
      <p style={{ margin: 0, opacity: 0.7 }}>Sabotea a quien va ganando. Si varios lo piden a la vez, ¡pega más fuerte!</p>
      {EVENTS.map((e) => (
        <button key={e.kind} onClick={() => fire(e.kind)} disabled={left > 0 || !ready}
          style={{ background: e.bg, opacity: left > 0 ? 0.4 : 1, border: 'none', borderRadius: 16, padding: '18px 16px', color: INK, textAlign: 'left', cursor: 'pointer' }}>
          <div style={{ fontSize: 28, fontWeight: 800 }}>{e.emoji} {e.label}</div>
          <div style={{ fontSize: 16 }}>{e.desc}</div>
        </button>
      ))}
      <div style={{ fontSize: 22, textAlign: 'center', minHeight: 30 }}>{left > 0 ? `${T.wait} ${left}s` : ready ? 'Elige un evento' : 'Conectando…'}</div>
      {msg && <div style={{ textAlign: 'center' }}>{msg}</div>}
    </main>
  );
}
