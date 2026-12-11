# Amended tasks (uak plan --amend)

Append-only; the last section of an ID replaces its section in the backlog. Why: Paths can grow before review.


## MC-002 · Sabotajes, eventos del público y bots

- **Type:** feature
- **Priority:** P0
- **Estimate:** 40 min
- **Rubric / Spec:** C1, C2 · `IDEA.md` §4 paso 5
- **Depends on:** MC-001
- **Uses contract:** src/shared/contract.ts
- **Paths:** src/game/sabotage.ts, src/game/crowd.ts, src/game/bots.ts, src/game/extras.test.ts, src/game/engine.ts
- **Reads:** src/shared/contract.ts, src/game/engine.ts
- **Freeze-Allowed:** no
- **Acceptance:** `sabotage` junto a la laptop de un rival → `internetCutUntil` (no acepta push `CUT_INTERNET_MS`); si no, cierra la Mac del rival más cercano (stun + `closed` hasta que el dueño la toque), `addCrowdEvent` crea un hazard con sombra que sigue al líder si `targetSlot` es null; golpea a los `CROWD_ANNOUNCE_MS`; un UPDATE del mismo id sube `power` (radio/efecto mayor), pizza_rain tira commits, wifi_down bloquea todo push, judge_freeze congela, merge_conflict intercambia `carrying` entre líder y otro, `botInput` va a la moneda más cercana, luego a su laptop, y golpea a quien cargue commits cerca
- **Tests:** cut_internet_blocks_push_at_rival_laptop, close_mac_blocks_push_until_owner_reopens, crowd_hazard_targets_leader_by_default, merged_crowd_event_increases_power, wifi_down_blocks_all_pushes, bot_walks_toward_nearest_coin
- **Verify:** `npx vitest run src/game`
- **Next step:** escribir `src/game/extras.test.ts`; enganchar los módulos desde `engine.step`/`engine.addCrowdEvent`/`engine.botInput`


## MC-009 · Estilo Minecraft: texturas pixeladas, bloques de pasto/tierra/madera y personajes tipo Steve (follow-up of MC-003)

- **Type:** follow-up
- **Priority:** P1
- **Depends on:** MC-003
- **Follow-up of:** MC-003
- **Paths:** src/render/scene.ts, src/render/models.ts, src/render/README.md, src/app/host/page.tsx
- **Freeze-Allowed:** no
- **Acceptance:** Estilo Minecraft: texturas pixeladas, bloques de pasto/tierra/madera y personajes tipo Steve
- **Verify:** `npm run build`
