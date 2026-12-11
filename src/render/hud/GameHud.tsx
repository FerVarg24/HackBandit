'use client';
import { SLOT_COLORS, type GameState } from '@/shared/contract';
import { formatClock, ranking, type FeedItem } from './feed';
import s from './hud.module.css';

export function GameHud({ state, feed }: { state: GameState; feed: FeedItem[] }) {
  const left = state.endsAt - state.now;
  return (
    <aside className={s.panel}>
      <div className={s.timerBlock}>
        <span className={s.secondary}>DEMO TIME en</span>
        <span className={`${s.timer} ${left <= 15_000 ? s.timerHot : ''}`}>{formatClock(left)}</span>
        {state.wifiDownUntil > state.now && <span className={`${s.chip} ${s.chip_pending}`}>Wifi caído: nadie pushea</span>}
      </div>

      <ol className={s.scores}>
        {ranking(state).map((p, i) => (
          <li key={p.slot} className={s.scoreRow}>
            <span className={s.rank}>{i + 1}</span>
            <span className={s.swatch} style={{ background: SLOT_COLORS[p.slot] }} aria-hidden />
            <span className={s.slotText}>
              <span className={s.slotName}>{p.name}</span>
              <span className={s.secondary}>{p.isBot ? 'bot' : p.github ? `@${p.github}` : 'humano'} · carga {p.carrying}</span>
            </span>
            <span className={s.score}>{p.pushed}</span>
          </li>
        ))}
      </ol>

      <section className={s.feedBlock} aria-live="polite">
        <h2 className={s.panelTitle}>Público y golpes</h2>
        {feed.length === 0 ? (
          <p className={s.secondary}>Abre /crowd en tu celular para lanzarle algo al líder.</p>
        ) : (
          <ul className={s.feed}>
            {feed.map((f) => (
              <li key={f.id} className={`${s.feedRow} ${s[`tone_${f.tone}`]}`}>
                <span className={s.dot} style={{ background: f.slot === null ? 'var(--hud-muted)' : SLOT_COLORS[f.slot] }} aria-hidden />
                {f.text}
              </li>
            ))}
          </ul>
        )}
      </section>
    </aside>
  );
}

export function Toasts({ items }: { items: FeedItem[] }) {
  return (
    <div className={s.toasts} aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={s.toast} style={{ borderColor: t.slot === null ? undefined : SLOT_COLORS[t.slot] }}>
          {t.text}
        </div>
      ))}
    </div>
  );
}
