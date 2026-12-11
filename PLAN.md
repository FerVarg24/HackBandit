# PLAN (sprint 90 min) — Merge Conflict

Inicio 18:53. Fin duro 20:23. Ver IDEA.md para el diseño y `src/shared/contract.ts` para el CONTRATO.

## Reglas para TODOS los agentes
1. Toca SOLO tus carpetas. Lo compartido (`src/shared/contract.ts`, `supabase/migrations/*`) se cambia avisando y en un commit propio.
2. Commits chicos y frecuentes (cada 10–15 min mínimo): `feat(game): ...`, `feat(net): ...`, `feat(render): ...`, `feat(claude): ...`. `git pull --rebase` antes de cada `git push`.
3. Nada de pitch/landing/slides/variantes de diseño.
4. `npm run build` debe pasar antes de pushear (Vercel redeploya desde main).

## Propiedad de carpetas
| Agente | Herramienta | Carpetas | Tareas (máx 2, ~40 min c/u) |
|---|---|---|---|
| **A — Supabase + red** | Claude Code #1 | `src/net/`, `src/app/play/`, `src/app/crowd/`, `src/lib/`, `supabase/migrations/` | A1: proyecto Supabase, migración, auth anónimo, `hostNet.ts` + `controlNet.ts` (canal `control:{playerId}`, solo keydown/keyup, release_all en blur). A2: `/play` (form nombre+GitHub → join_match → "Voltea a la pantalla grande 👀", overlay al perder foco) + `/crowd` (4 botones → rpc `request_crowd_event`, muestra cooldown). |
| **B — Lógica** | Cursor #1 | `src/game/` | B1: `engine.ts` completo según `GameEngine`: mapa (mesas/café/enchufes como `obstacles`), colisiones, monedas, recoger, push en tu laptop, golpe (tira `carrying` al piso como `dropped` coins), DEMO TIME + `winnerSlot`. Tests vitest. B2: 2 sabotajes, `addCrowdEvent` (sombra que sigue al líder si `targetSlot` null, strike tras `CROWD_ANNOUNCE_MS`, power escala radio/efecto), bots (ir a moneda más cercana → a su laptop; golpear si alguien con commits está cerca). |
| **C — Render + HUD** | Cursor #2 | `src/render/`, `src/app/host/` | C1: escena three.js voxel isométrica que dibuja `GameState` (piso, obstáculos, laptops de color del slot, monedas giratorias, personajes de 3–6 cajas, sombras de hazards). C2: HUD HTML (marcador, timer DEMO TIME, toasts de push, feed de público), pantalla de lobby (QR/URL de /play y /crowd + jugadores conectados) y pantalla de ganador. Integra `createHostNet` de A cuando exista. |
| **D — Claude + GitHub + deploy** | Claude Code #2 | `supabase/functions/`, `src/features/`, deploy | D1: deploy a Vercel ANTES del min 15 (19:08) con env vars de Supabase. Edge Function `github-features`: `{playerId}` → repo público más reciente → README + árbol → Claude (5–8 features cortas, JSON) → `players.features`, `features_status`. Fallback absurdo si no hay repo; fallback hardcodeado si falla. D2: `pushMessage`, llamada a la función desde /play tras `join_match` (coordinar con A: exportar `requestFeatures(playerId)` en `src/features/`), redeploys, README final. |

## Contrato de red (resumen)
- Control → host: Broadcast en `control:{playerId}`, evento `input` `{key, down, seq}` solo en cambios; `release_all` en blur.
- Host → control: mismo canal, evento `private` (`PrivateUpdate`) ≤ 2 Hz.
- Lobby: host escucha `players` (postgres_changes) filtrado por `match_id`.
- Público: `rpc('request_crowd_event', {p_kind, p_target_slot})` → host escucha INSERT/UPDATE de `crowd_events`, llama `engine.addCrowdEvent`.
- Host: `createGame` → loop a `TICK_HZ` con `step`; eventos `push` → toast con `pushMessage`.

## Timeline
- 18:53–19:03 scaffold + contrato (A) ✅
- 19:03–19:48 A/B/C/D en paralelo; deploy Vercel a las 19:08
- 19:48–20:03 integración en /host
- 20:03–20:13 bugs y bots
- 20:13–20:23 congelar, README cómo jugar + link, último deploy

## Corte
Si a las 19:33 el voxel no se ve bien → C cambia a 2D (canvas, círculos + emojis) sin tocar `src/game/`.
