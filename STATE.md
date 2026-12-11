# STATE

Phase: feature freeze; authorized fixes, rehearsal and submission only
Updated: 1796955354
AVAILABLE: -
CLAIMED: MC-006 
BLOCKED: -
REVIEW: MC-002 MC-003 MC-004 MC-005 MC-007 MC-008 
INTEGRATED: MC-001 
CANCELLED: -

Claims (first 24; status --task ID shows detail):
MC-002 | REVIEW | cc-2 | until 1796967776
MC-003 | REVIEW | cursor-3 | until 1796967830
MC-004 | REVIEW | cursor-4 | until 1796967369
MC-005 | REVIEW | cc-1 | until 1796967518
MC-006 | CLAIMED | cc-1 | until 1796958054
MC-007 | REVIEW | cc-2 | until 1796968421
MC-008 | REVIEW | cursor-3 | until 1796968256

Blockers: BLOCKED tasks; use status --task ID --summary.
Current decisions (last 5):
- 1796952969 | MC-004 | 2D SVG board until MC-003 scene; HostView contract for MC-008 | Why: no scene or useHostGame yet
- 1796953036 | MC-002 | dropCarried compartido en crowd.ts; node_modules real (symlink rompe Turbopack) | Why: monedas dentro de obstáculos atoraban bots
- 1796953163 | MC-008 | logica pura exportada; hostNet por import dinamico | Why: vitest sin alias @/ y sin Supabase en tests
- 1796954021 | MC-007 | claude-opus-5-5 effort low + fallbacks default; imports relativos a src | Why: un solo parser compartido
- 1796955354 | deadline freeze/event/1796955180 | FREEZE_DEMO_FIXES_ONLY | New claims only with Freeze-Allowed: yes; respect authorization.

Global next step: available P0; else review PRs, tests, demo, rehearsal.
Why: bounded snapshot to resume without rereading history.
