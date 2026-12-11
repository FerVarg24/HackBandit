# STATE

Phase: execution
Updated: 1796953738
AVAILABLE: -
CLAIMED: MC-006 MC-007 
BLOCKED: -
REVIEW: MC-002 MC-003 MC-004 MC-005 MC-008 
INTEGRATED: MC-001 
CANCELLED: -

Claims (first 24; status --task ID shows detail):
MC-002 | REVIEW | cc-2 | until 1796967776
MC-003 | REVIEW | cursor-3 | until 1796967830
MC-004 | REVIEW | cursor-4 | until 1796967369
MC-005 | REVIEW | cc-1 | until 1796967518
MC-006 | CLAIMED | cc-1 | until 1796955803
MC-007 | CLAIMED | cc-2 | until 1796956438
MC-008 | REVIEW | cursor-3 | until 1796967563

Blockers: BLOCKED tasks; use status --task ID --summary.
Current decisions (last 5):
- 1796952643 | MC-003 | colores/emojis WebGL marcados design-lint: ok | Why: three.js no lee variables CSS
- 1796952750 | extend MC-002 | cc-2 | +src/game/engine.ts | Why: Next step pide enganchar sabotage/crowd/bots desde engine.step/addCrowdEvent/botInput
- 1796952969 | MC-004 | 2D SVG board until MC-003 scene; HostView contract for MC-008 | Why: no scene or useHostGame yet
- 1796953036 | MC-002 | dropCarried compartido en crowd.ts; node_modules real (symlink rompe Turbopack) | Why: monedas dentro de obstáculos atoraban bots
- 1796953163 | MC-008 | logica pura exportada; hostNet por import dinamico | Why: vitest sin alias @/ y sin Supabase en tests

Global next step: available P0; else review PRs, tests, demo, rehearsal.
Why: bounded snapshot to resume without rereading history.
