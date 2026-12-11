# Lessons (uak learn)

Append-only. Format: - N | epoch | agent | task | paths | text. `uak recall` and `uak next` show the ones for your paths.

- 1 | 1796952170 | cc-2 | MC-001 | src/game/engine.ts,src/game/map.ts,src/game/engine.test.ts | npx vitest falla: vite (peer de vitest 5) no está en package.json/lock, y sin vitest.config el alias @/ no resuelve · src/**/*.test.ts · npm i --no-save vite@^8 e imports relativos (o que el dueño de package.json agregue vite + vitest.config con alias)
- 2 | 1796952302 | cursor-4 | MC-004 | src/app/host/,src/render/hud/ | next dev still appends upgrade notes to AGENTS.md despite agentRules:false · next.config.ts · add experimental.agentUpgrade:false, meanwhile git checkout -- AGENTS.md before committing
