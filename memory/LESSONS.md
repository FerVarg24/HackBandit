# Lessons (uak learn)

Append-only. Format: - N | epoch | agent | task | paths | text. `uak recall` and `uak next` show the ones for your paths.

- 1 | 1796952170 | cc-2 | MC-001 | src/game/engine.ts,src/game/map.ts,src/game/engine.test.ts | npx vitest falla: vite (peer de vitest 5) no está en package.json/lock, y sin vitest.config el alias @/ no resuelve · src/**/*.test.ts · npm i --no-save vite@^8 e imports relativos (o que el dueño de package.json agregue vite + vitest.config con alias)
- 2 | 1796952302 | cursor-4 | MC-004 | src/app/host/,src/render/hud/ | next dev still appends upgrade notes to AGENTS.md despite agentRules:false · next.config.ts · add experimental.agentUpgrade:false, meanwhile git checkout -- AGENTS.md before committing
- 3 | 1796952311 | cursor-3 | MC-003 | src/render/scene.ts,src/render/models.ts,src/render/README.md | next dev appends upgrade notes to AGENTS.md · repo root AGENTS.md · git restore AGENTS.md before committing, or set experimental.agentUpgrade: false in next.config.ts
- 4 | 1796953151 | cc-2 | MC-002 | src/game/sabotage.ts,src/game/crowd.ts,src/game/bots.ts,src/game/extras.test.ts,src/game/engine.ts | node_modules como symlink fuera del worktree rompe next build/dev (Turbopack: Could not find next/package.json) y el smoke · worktrees en HackBandit-wt/* · npm ci real en cada worktree + npm i --no-save vite@^8
- 5 | 1796953346 | cursor-4 | - | * | vitest 5 needs vite but vite is not in package-lock: npx vitest fails ERR_MODULE_NOT_FOUND on a fresh npm ci · package.json · add vite to devDependencies; meanwhile npm i --no-save vite
