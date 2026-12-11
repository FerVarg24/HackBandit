'use client';
import { MAP_H, MAP_W, PLAYER_RADIUS, SLOT_COLORS, type GameState } from '@/shared/contract';
import s from './hud.module.css';

/** Tablero plano (regla de corte de IDEA.md): misma lectura del estado que la escena voxel, sin three.js. */
export function Board2D({ state }: { state: GameState }) {
  return (
    <svg className={s.board} viewBox={`0 0 ${MAP_W} ${MAP_H}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label="Mapa de la partida">
      <rect x={0} y={0} width={MAP_W} height={MAP_H} className={s.floor} />
      {Array.from({ length: MAP_W / 2 }, (_, i) => (
        <rect key={i} x={i * 2} y={0} width={1} height={MAP_H} className={s.floorStripe} />
      ))}
      {state.obstacles.map((o, i) => (
        <rect key={i} x={o.x} y={o.y} width={o.w} height={o.h} rx={0.15} className={s[`ob_${o.kind}`] ?? s.ob_desk} />
      ))}
      {state.laptops.map((l) => (
        <g key={l.slot} transform={`translate(${l.pos.x} ${l.pos.y})`}>
          <rect x={-0.7} y={-0.45} width={1.4} height={0.9} rx={0.12}
            fill={l.closed ? 'var(--hud-muted)' : SLOT_COLORS[l.slot]} className={s.laptop} />
          {l.internetCutUntil > state.now && <text y={0.18} className={s.laptopIcon}>×</text>}
        </g>
      ))}
      {state.coins.map((c) => <circle key={c.id} cx={c.pos.x} cy={c.pos.y} r={0.28} className={s.coin} />)}
      {state.hazards.filter((h) => !h.struck).map((h) => (
        <circle key={h.id} cx={h.pos.x} cy={h.pos.y} r={h.radius} className={s.hazard} />
      ))}
      {state.players.map((p) => (
        <g key={p.slot} transform={`translate(${p.pos.x} ${p.pos.y})`}
          opacity={p.stunnedUntil > state.now || p.frozenUntil > state.now ? 0.55 : 1}>
          <rect x={-PLAYER_RADIUS} y={-PLAYER_RADIUS} width={PLAYER_RADIUS * 2} height={PLAYER_RADIUS * 2} rx={0.12}
            fill={SLOT_COLORS[p.slot]} className={s.player} />
          {p.carrying > 0 && <text y={-0.6} className={s.carry}>{p.carrying}</text>}
          <text y={0.95} className={s.playerName}>{p.name}</text>
        </g>
      ))}
    </svg>
  );
}
