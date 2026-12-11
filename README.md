# Merge Conflict 🚀

Party game voxel para hackathons: junta monedas **commit**, llévalas a TU laptop para hacer **push** y gana quien tenga más commits cuando suene **DEMO TIME** (2 min). Golpea a quien cargue commits para tirárselos, córtale el internet o ciérrale la Mac. El público sabotea al líder desde su celular.

Hecho en el Supabase x Claude Builder Day CDMX (90 min).

**Jugar:** https://hack-bandit.vercel.app (pantalla grande: `/host` · jugadores: `/play` · público: `/crowd`)

## Cómo jugar
1. **Pantalla grande** → abre `/host`. Muestra el lobby con los links.
2. **Jugadores (hasta 4)** → desde su laptop abren `/play`, ponen nombre + usuario de GitHub. Bots rellenan los lugares vacíos.
   - `WASD` / flechas: moverse · `Espacio`: golpe · `E`: sabotaje (junto a la laptop de un rival = cortar internet; si no, cerrarle la Mac al más cercano).
3. **Público** → abre `/crowd` en el celular: 🍕 lluvia de pizza, 📶 se cae el wifi, 🧑‍⚖️ juez congela, 🔀 merge conflict. Apuntan al líder; si varios piden lo mismo a la vez, pega más fuerte. Cooldown 15 s.
4. Cada push muestra un toast con una feature real de tu repo: Claude lee tu GitHub en el lobby ("Fer subió login con Google 🚀").

Sin red: `/host?local=1` juega con el teclado de la misma pantalla contra 3 bots.

## Cómo usa Supabase
- **Realtime Broadcast**: cada control tiene su canal `control:{playerId}` y solo manda cambios de tecla; el host (autoritativo) corre la simulación y regresa updates privados a ≤ 2 Hz.
- **Realtime Postgres Changes**: el host escucha `players` (lobby) y `crowd_events` (eventos del público).
- **Database + RPC**: `join_match` asigna slots; `request_crowd_event` valida el cooldown por usuario y fusiona pedidos duplicados en un evento más fuerte.
- **Edge Functions**: `github-features` lee tu repo público más reciente (README + árbol) y le pide a Claude 5–8 features para los toasts.
- **Auth anónimo** para jugadores y público.

## Desarrollo
```bash
npm ci
cp .env.example .env.local   # URL + publishable key del proyecto Supabase
npm run dev                  # http://localhost:3000
npm test                     # vitest (motor del juego)
```
Esquema y RPC: `supabase/migrations/`. Contrato compartido: `src/shared/contract.ts`.
