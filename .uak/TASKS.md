# TASKS · Merge Conflict (sprint 90 min)

State lives on the `claims` branch (`uak status`); this file holds only tasks.
Setup + Contract are already on main (scaffold Next.js, `src/shared/contract.ts`, `supabase/migrations/`, `src/net/` tested against the live Supabase project). Design lock skipped by the human.
Rubric: C1 ¿Funciona? · C2 ¿Se lo enseñarías a un amigo? · C3 ¿Se entiende en segundos?

## MC-001 · Motor del juego: mover, recoger commits, pushear, golpear, DEMO TIME

- **Type:** feature
- **Priority:** P0
- **Estimate:** 40 min
- **Rubric / Spec:** C1, C3 · `IDEA.md` §4 pasos 3, 4, 6
- **Depends on:** None
- **Uses contract:** src/shared/contract.ts
- **Paths:** src/game/engine.ts, src/game/map.ts, src/game/engine.test.ts
- **Reads:** src/shared/contract.ts
- **Freeze-Allowed:** no
- **Acceptance:**
  - `engine.createGame` con 1 humano devuelve 4 jugadores (3 bots), 4 laptops y obstáculos de sala de hackathon (mesas, café, enchufes)
  - jugadores no atraviesan obstáculos ni salen del mapa; monedas aparecen cada `COIN_SPAWN_EVERY_MS` hasta `MAX_COINS_ON_MAP`
  - tocar una moneda sube `carrying`; llegar a TU laptop pasa `carrying` → `pushed` y emite `push`
  - `action` cerca de un rival con commits los tira al piso como monedas `dropped`, lo aturde y emite `hit`
  - al llegar a `endsAt` la fase es `results` y `winnerSlot` es quien más `pushed` tiene
- **Tests:** spawns_three_bots_for_one_human, picks_up_coin_on_touch, pushes_carried_commits_at_own_laptop, does_not_push_at_rival_laptop, hit_drops_carried_commits_as_coins, ends_at_demo_time_with_top_pusher_as_winner
- **Verify:** `npx vitest run src/game`
- **Next step:** escribir `src/game/engine.test.ts` con los Tests y reemplazar el stub de `src/game/engine.ts`

## MC-002 · Sabotajes, eventos del público y bots

- **Type:** feature
- **Priority:** P0
- **Estimate:** 40 min
- **Rubric / Spec:** C1, C2 · `IDEA.md` §4 paso 5
- **Depends on:** MC-001
- **Uses contract:** src/shared/contract.ts
- **Paths:** src/game/sabotage.ts, src/game/crowd.ts, src/game/bots.ts, src/game/extras.test.ts
- **Reads:** src/shared/contract.ts, src/game/engine.ts
- **Freeze-Allowed:** no
- **Acceptance:**
  - `sabotage` junto a la laptop de un rival → `internetCutUntil` (no acepta push `CUT_INTERNET_MS`); si no, cierra la Mac del rival más cercano (stun + `closed` hasta que el dueño la toque)
  - `addCrowdEvent` crea un hazard con sombra que sigue al líder si `targetSlot` es null; golpea a los `CROWD_ANNOUNCE_MS`; un UPDATE del mismo id sube `power` (radio/efecto mayor)
  - pizza_rain tira commits, wifi_down bloquea todo push, judge_freeze congela, merge_conflict intercambia `carrying` entre líder y otro
  - `botInput` va a la moneda más cercana, luego a su laptop, y golpea a quien cargue commits cerca
- **Tests:** cut_internet_blocks_push_at_rival_laptop, close_mac_blocks_push_until_owner_reopens, crowd_hazard_targets_leader_by_default, merged_crowd_event_increases_power, wifi_down_blocks_all_pushes, bot_walks_toward_nearest_coin
- **Verify:** `npx vitest run src/game`
- **Next step:** escribir `src/game/extras.test.ts`; enganchar los módulos desde `engine.step`/`engine.addCrowdEvent`/`engine.botInput`

## MC-003 · Escena three.js voxel isométrica

- **Type:** feature
- **Priority:** P0
- **Estimate:** 40 min
- **Rubric / Spec:** C2, C3
- **Depends on:** None
- **Uses contract:** src/shared/contract.ts
- **Paths:** src/render/scene.ts, src/render/models.ts, src/render/README.md
- **Reads:** src/shared/contract.ts
- **Freeze-Allowed:** no
- **Acceptance:**
  - `mountScene(el)` devuelve `{ render(state: GameState), dispose() }`; solo LEE el estado
  - piso, obstáculos, laptops del color del slot (gris si cerrada, ícono si sin internet), monedas giratorias, personajes de 3–6 cajas con commits apilados encima, sombras de hazards que crecen con `power`
  - cámara isométrica fija que encuadra `MAP_W × MAP_H`, paleta brillante, 60 fps con interpolación
  - regla de corte: si a las 19:33 no se ve bien → canvas 2D (círculos + emojis) con la misma firma
- **Test-First:** no (render visual; se valida a ojo en `/host?local=1`)
- **Verify:** `npm run build`
- **Next step:** crear `src/render/scene.ts` con `mountScene` y probar con el stub del motor

## MC-004 · Pantalla /host: lobby, HUD, toasts, ganador

- **Type:** feature
- **Priority:** P0
- **Estimate:** 40 min
- **Rubric / Spec:** C1, C2, C3 · `IDEA.md` §4 pasos 1, 4, 6
- **Depends on:** None
- **Uses contract:** src/shared/contract.ts, MC-003, MC-008
- **Paths:** src/app/host/, src/render/hud/
- **Reads:** src/shared/contract.ts, src/game/engine.ts, src/features/pushMessage.ts
- **Freeze-Allowed:** no
- **Acceptance:**
  - lobby: URL grande de `/play` y `/crowd`, jugadores conectados con su slot/color y estado de features, botón "Empezar"
  - en partida: marcador, timer DEMO TIME, toasts de push con `pushMessage(name, features, n)`, feed de eventos del público
  - pantalla de ganador al terminar y botón "Otra partida"
  - `?local=1` sigue funcionando sin Supabase
  - Recipe: map + panel · Hero: escena voxel del juego
- **Test-First:** no (pantalla; se valida con el demo flow)
- **Verify:** `npm run build`
- **Next step:** separar `src/app/host/page.tsx` en Lobby / Game / Results usando `useHostGame` (MC-008) o el loop local mientras tanto

## MC-005 · Páginas /play (control) y /crowd (público)

- **Type:** feature
- **Priority:** P0
- **Estimate:** 30 min
- **Rubric / Spec:** C1, C2 · `IDEA.md` §4 pasos 2, 5
- **Depends on:** None
- **Uses contract:** src/shared/contract.ts
- **Paths:** src/app/play/, src/app/crowd/
- **Reads:** src/shared/contract.ts, src/net/controlNet.ts, src/lib/supabase.ts
- **Freeze-Allowed:** no
- **Acceptance:**
  - /play: nombre + GitHub → `joinAsControl` → "Voltea a la pantalla grande 👀" con commits/cooldowns del `PrivateUpdate`
  - solo manda keydown/keyup (ignora auto-repeat); en blur/visibilitychange suelta todo + overlay "click para volver"
  - /crowd: 4 botones → `rpc('request_crowd_event')`, muestra cooldown restante y "¡Combo xN!" al fusionarse
  - Recipe: flow · Hero: "Voltea a la pantalla grande 👀" / botones de eventos
  - hay un borrador en `git stash` ("A2 borrador") que se puede recuperar
- **Test-First:** no (UI de red; validado contra Supabase real con el smoke de MC-008)
- **Verify:** `npm run build && npx eslint src/app/play src/app/crowd`
- **Next step:** `git stash pop` del borrador A2, arreglar los 3 errores de `react-hooks/set-state-in-effect`

## MC-006 · Deploy en Vercel (antes de las 19:20) + README cómo jugar

- **Type:** setup
- **Priority:** P0
- **Estimate:** 20 min
- **Rubric / Spec:** C1 (entrega: link de Vercel)
- **Depends on:** None
- **Paths:** README.md, vercel.json, package.json, package-lock.json, .env.example
- **Freeze-Allowed:** yes
- **Acceptance:**
  - proyecto Vercel enlazado al repo con `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` (valores en `.env.example`)
  - la URL de producción abre `/`, `/host`, `/play`, `/crowd`; cada merge a main redeploya
  - README corto: qué es, cómo jugar (host / play / crowd), link de Vercel, stack Supabase Realtime + DB + Edge Functions
- **Test-First:** no (config de deploy)
- **Verify:** `npm run build`
- **Next step:** `npm i -g vercel && vercel link && vercel env add ...` (el humano hace `vercel login`)

## MC-007 · Edge Function: Claude lee tu repo de GitHub → features

- **Type:** feature
- **Priority:** P1
- **Estimate:** 40 min
- **Rubric / Spec:** C2 · `IDEA.md` §4 pasos 2, 4
- **Depends on:** None
- **Uses contract:** src/shared/contract.ts
- **Paths:** supabase/functions/github-features/, src/features/
- **Reads:** src/shared/contract.ts
- **Freeze-Allowed:** no
- **Acceptance:**
  - POST `{ playerId }` → repo público más reciente del `github` del jugador → README + árbol → Claude devuelve 5–8 features cortas en español → `players.features`, `features_status='ready'`
  - sin usuario / repo vacío → Claude inventa features absurdas; cualquier fallo → `FALLBACK_FEATURES`, `features_status='fallback'`; nunca deja `pending`
  - secrets `GITHUB_TOKEN` y `ANTHROPIC_API_KEY` vía `supabase secrets set` (los pone el humano); desplegada con `supabase functions deploy github-features`
  - `/play` ya la invoca tras `join_match` (en el borrador de MC-005); `pushMessage` rota features sin repetir
- **Tests:** uses_fallback_features_when_list_is_empty, rotates_features_across_pushes, parses_feature_list_from_claude_text
- **Verify:** `npx vitest run src/features`
- **Next step:** extraer el parseo a `src/features/parseFeatures.ts` con tests; luego `supabase/functions/github-features/index.ts`

## MC-008 · Hook useHostGame: red del host + motor + updates privados

- **Type:** integration
- **Priority:** P0
- **Estimate:** 35 min
- **Rubric / Spec:** C1 · `IDEA.md` §4 pasos 1–6
- **Depends on:** None
- **Uses contract:** src/shared/contract.ts, MC-001
- **Paths:** src/net/useHostGame.ts, src/net/useHostGame.test.ts, src/net/hostNet.ts
- **Reads:** src/game/engine.ts, src/shared/contract.ts
- **Freeze-Allowed:** no
- **Acceptance:**
  - `useHostGame()` abre lobby, expone `{ phase, players, state, events, start(), restart() }`
  - inputs remotos (keydown/keyup, release_all) → `InputSnapshot` por slot; bots vía `engine.botInput`; loop a `TICK_HZ`
  - `crowd_events` INSERT/UPDATE → `engine.addCrowdEvent`; `PrivateUpdate` a cada control ≤ 2 Hz
  - al terminar: `endMatch(results)` guarda `results`
- **Tests:** applies_keydown_and_keyup_to_slot_input, release_all_clears_slot_input, private_updates_throttled_to_two_per_second
- **Verify:** `npx vitest run src/net`
- **Next step:** extraer la lógica pura (inputs por slot, throttle) a funciones testeables en `useHostGame.ts`
