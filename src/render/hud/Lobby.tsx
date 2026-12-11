'use client';
import { MAX_PLAYERS, SLOT_COLORS, type Slot } from '@/shared/contract';
import type { LobbyEntry } from './types';
import s from './hud.module.css';

const STATUS_LABEL: Record<LobbyEntry['featuresStatus'], string> = {
  pending: 'Claude lee su repo…',
  ready: 'features listas',
  fallback: 'features de reserva',
};

export function Lobby({ origin, players, local, onStart }: {
  origin: string;
  players: LobbyEntry[];
  local: boolean;
  onStart(): void;
}) {
  const bySlot = new Map(players.map((p) => [p.slot, p]));
  return (
    <div className={s.lobby}>
      <section className={s.lobbyHero}>
        <h1 className={s.display}>Merge Conflict</h1>
        <p className={s.lead}>Recoge commits, llévalos a tu laptop y pushea antes del DEMO TIME.</p>
        <div className={s.joinGrid}>
          <div className={s.join}>
            <span className={s.secondary}>Jugar desde tu laptop</span>
            <span className={s.url}>{origin}/play</span>
          </div>
          <div className={s.join}>
            <span className={s.secondary}>Sabotear desde el celular</span>
            <span className={s.url}>{origin}/crowd</span>
          </div>
        </div>
      </section>

      <aside className={s.panel}>
        <h2 className={s.panelTitle}>Jugadores</h2>
        <ul className={s.slots}>
          {Array.from({ length: MAX_PLAYERS }, (_, i) => {
            const p = bySlot.get(i as Slot);
            return (
              <li key={i} className={s.slotRow}>
                <span className={s.swatch} style={{ background: SLOT_COLORS[i] }} aria-hidden />
                {p ? (
                  <span className={s.slotText}>
                    <span className={s.slotName}>{p.name}{p.github && <span className={s.secondary}> @{p.github}</span>}</span>
                    <span className={`${s.chip} ${s[`chip_${p.featuresStatus}`]}`}>{STATUS_LABEL[p.featuresStatus]}</span>
                  </span>
                ) : (
                  <span className={s.slotText}>
                    <span className={s.slotEmpty}>Lugar libre</span>
                    <span className={s.secondary}>un bot juega si nadie entra</span>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        {local && <p className={s.secondary}>Modo local: juegas con WASD o flechas, espacio para golpear, E para sabotear.</p>}
        <button type="button" className={s.primary} onClick={onStart}>Empezar</button>
      </aside>
    </div>
  );
}
