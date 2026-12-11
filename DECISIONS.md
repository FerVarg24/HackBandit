# DECISIONS

Coordination decisions on the claims branch.
Why: a reversible option after 15 min keeps work moving.
- 1796952175 | MC-001 | imports relativos ../shared/contract | Why: vitest sin config no resuelve @/
- 1796952236 | MC-001 | imports relativos | Why: vitest sin alias
- 1796952345 | MC-003 | obstaculos = esquina sup-izq + w×h; se queda voxel (no corte 2D) | Why: se ve bien antes de 19:33
- 1796952643 | MC-003 | colores/emojis WebGL marcados design-lint: ok | Why: three.js no lee variables CSS
- 1796952750 | extend MC-002 | cc-2 | +src/game/engine.ts | Why: Next step pide enganchar sabotage/crowd/bots desde engine.step/addCrowdEvent/botInput
- 1796952969 | MC-004 | 2D SVG board until MC-003 scene; HostView contract for MC-008 | Why: no scene or useHostGame yet
- 1796953036 | MC-002 | dropCarried compartido en crowd.ts; node_modules real (symlink rompe Turbopack) | Why: monedas dentro de obstáculos atoraban bots
- 1796953163 | MC-008 | logica pura exportada; hostNet por import dinamico | Why: vitest sin alias @/ y sin Supabase en tests
- 1796954021 | MC-007 | claude-opus-5-5 effort low + fallbacks default; imports relativos a src | Why: un solo parser compartido
- 1796955354 | deadline freeze/event/1796955180 | FREEZE_DEMO_FIXES_ONLY | New claims only with Freeze-Allowed: yes; respect authorization.
- 1796955859 | MC-009 | follow-up of MC-003 by cc-2: Estilo Minecraft: texturas pixeladas, bloques de pasto/tierra/madera y personajes tipo Steve | Why: same Paths, no scope change
- 1796955997 | allow | Fer | freeze exception: MC-009 | Why: restyle Minecraft pedido por Fer
- 1796956128 | extend MC-009 | cc-2 | +src/app/host/page.tsx | Why: montar la escena 3D en vez de Board2D
- 1796956634 | MC-009 | recorded INTEGRATED without a review by Fer | Why: merge humano post-freeze
