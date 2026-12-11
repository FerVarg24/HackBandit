'use client';
import { SLOT_COLORS, type GameState } from '@/shared/contract';
import { ranking, winnerOf } from './feed';
import s from './hud.module.css';

export function Results({ state, onRestart }: { state: GameState; onRestart(): void }) {
  const winner = winnerOf(state);
  return (
    <div className={s.results}>
      <span className={s.secondary}>DEMO TIME</span>
      {winner ? (
        <h1 className={s.display}>
          <span style={{ color: SLOT_COLORS[winner.slot] }}>{winner.name}</span> gana
        </h1>
      ) : (
        <h1 className={s.display}>Empate</h1>
      )}
      <p className={s.lead}>{winner ? `${winner.pushed} commits pusheados a tiempo.` : 'Nadie pusheó más que los demás.'}</p>
      <ol className={s.podium}>
        {ranking(state).map((p, i) => (
          <li key={p.slot} className={s.scoreRow}>
            <span className={s.rank}>{i + 1}</span>
            <span className={s.swatch} style={{ background: SLOT_COLORS[p.slot] }} aria-hidden />
            <span className={s.slotText}>
              <span className={s.slotName}>{p.name}</span>
              <span className={s.secondary}>{p.isBot ? 'bot' : p.github ? `@${p.github}` : 'humano'}</span>
            </span>
            <span className={s.score}>{p.pushed}</span>
          </li>
        ))}
      </ol>
      <button type="button" className={s.primary} onClick={onRestart}>Otra partida</button>
    </div>
  );
}
