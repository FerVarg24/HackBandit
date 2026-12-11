'use client';
// Animación de golpe: estrella de cómic + onda + commits volando + "-N" sobre el golpeado, y temblor del escenario.
// Solo lee GameState/GameEvent; `project` convierte una posición del mapa a píxeles del contenedor.
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { SLOT_COLORS, type GameEvent, type GameState, type Vec2 } from '@/shared/contract';
import s from './HitFx.module.css';

const FX_MS = 950;
const MAX_FX = 8;
const MAX_FLYING = 6;
const WORDS = ['¡PUM!', '¡ZAS!', '¡BONK!', '¡CRASH!', '¡GIT PUSH -F!', '¡REBASE!', '¡PAF!'];
// Estrella de 12 puntas, radio 1 (el SVG de cada golpe mide 6×6 unidades).
const STAR = Array.from({ length: 24 }, (_, i) => {
  const a = (Math.PI * i) / 12;
  const r = i % 2 ? 0.78 : 1.25;
  return `${(Math.cos(a) * r).toFixed(3)},${(Math.sin(a) * r).toFixed(3)}`;
}).join(' ');

interface Fx { id: string; x: number; y: number; color: string; dropped: number; word: string; tilt: number }

interface Props {
  state: GameState;
  events: GameEvent[];
  project: (pos: Vec2) => Vec2 | null;
  children: ReactNode;
}

export function HitFx({ state, events, project, children }: Props) {
  const [fx, setFx] = useState<Fx[]>([]);
  const [shakes, setShakes] = useState(0);

  useEffect(() => {
    const hits = events.filter((e): e is Extract<GameEvent, { type: 'hit' }> => e.type === 'hit');
    if (!hits.length) return;
    const stamp = Date.now();
    const add: Fx[] = hits.flatMap((h, i) => {
      const target = state.players.find((p) => p.slot === h.target);
      const at = target && project(target.pos);
      if (!at) return [];
      return [{
        id: `${stamp}-${i}`, x: at.x, y: at.y, color: SLOT_COLORS[h.by], dropped: h.dropped,
        word: WORDS[Math.floor(Math.random() * WORDS.length)], tilt: Math.round(Math.random() * 30 - 15),
      }];
    });
    if (!add.length) return;
    // Los golpes llegan como eventos del tick: esta es la suscripción a ese flujo.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFx((f) => [...f, ...add].slice(-MAX_FX));
    setShakes((n) => n + 1);
    const ids = new Set(add.map((a) => a.id));
    setTimeout(() => setFx((f) => f.filter((x) => !ids.has(x.id))), FX_MS);
  }, [events, state, project]);

  // Alternar entre dos clases idénticas reinicia la animación sin remontar la escena.
  const shakeClass = shakes === 0 ? '' : shakes % 2 ? s.shakeA : s.shakeB;

  return (
    <div className={`${s.wrap} ${shakeClass}`}>
      {children}
      {fx.map((f) => {
        const flying = Math.min(f.dropped, MAX_FLYING);
        return (
          <svg key={f.id} className={s.hit} viewBox="-3 -3 6 6" aria-hidden
            style={{ left: f.x, top: f.y, '--c': f.color } as CSSProperties}>
            <circle r={1} className={s.ring} />
            <g className={s.burst} style={{ '--tilt': `${f.tilt}deg` } as CSSProperties}>
              <polygon points={STAR} className={s.star} />
              <text className={s.word} y={0.22}>{f.word}</text>
            </g>
            {Array.from({ length: flying }, (_, k) => {
              const a = (Math.PI * 2 * k) / flying - Math.PI / 2;
              return (
                <circle key={k} r={0.26} className={s.flying}
                  style={{ '--dx': `${Math.cos(a) * 2.2}px`, '--dy': `${Math.sin(a) * 2.2}px` } as CSSProperties} />
              );
            })}
            {f.dropped > 0 && <text className={s.minus} y={-1.5}>-{f.dropped}</text>}
          </svg>
        );
      })}
    </div>
  );
}
