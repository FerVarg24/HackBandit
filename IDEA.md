# IDEA · Merge Conflict

> Challenge: build & ship a working game · Event: Supabase x Claude Builder Day CDMX, 2026-12-10 18:53–20:23. Tags: **[Decided]** · **[Recommended]** · **[To validate]**.

## 0. Name and brand (fixed at T0)
- Name: **Merge Conflict** (provisional) · repo: FerVarg24/HackBandit · domain: Vercel [To validate] · tagline: "Pushea tus commits antes del DEMO TIME".
- Look: Crossy Road / Rubber Bandits / Minecraft — cubos de colores planos, cámara isométrica, paleta brillante. **[Decided]** Design lock SKIPPED by the human.

## 1. One line
For **la gente en un hackathon**, who **está 90 min mirando código sin nada que hacer juntos**, **Merge Conflict** lets them **jugar en una pantalla grande en segundos desde su laptop y sabotear desde el celular**, unlike **un party game cualquiera, que no sabe nada de tu repo**.
Edge: Claude lee tu repo de GitHub y tus pushes en el juego anuncian TUS features reales ("Luis subió login con Google 🚀").

## 2. Users
| Persona | Moment | Need | Flow step |
|---|---|---|---|
| Jugador (4 máx) | En el lobby, con su laptop | Entrar rápido con nombre + GitHub y jugar con teclado | 1–4 |
| Público | Viendo la pantalla grande | Participar sin jugar: lanzar eventos al líder | 5 |
| Host (Fer) | Proyectando | Abrir lobby, arrancar partida, mostrar ganador | 1, 6 |

## 3. Demo case
Fer en /host, un juez en /play con su GitHub real, el público en /crowd. 1 humano + 3 bots si no hay más gente.

## 4. Demo flow (≤ 6 steps, ≤ 3 min)
| # | User does | Sees on screen | API | Prio |
|---|---|---|---|---|
| 1 | Host abre /host | Lobby con URL de /play y /crowd + jugadores conectados | `insert matches` | P0 |
| 2 | Jugador entra a /play con nombre + GitHub | Aparece en el lobby; su laptop dice "Voltea a la pantalla grande 👀" | `rpc join_match` + Edge Fn `github-features` | P0 |
| 3 | Host arranca; jugador se mueve con WASD | Su personaje voxel se mueve en vivo, bots compitiendo | Realtime Broadcast `control:{id}` | P0 |
| 4 | Recoge commits y los lleva a su laptop | **Wow:** toast "Luis subió login con Google 🚀" con features que Claude sacó de su repo | engine `push` + `players.features` | P0 |
| 5 | Público toca "Lluvia de pizza" en /crowd | Sombra sobre el líder → cae → se le caen los commits | `rpc request_crowd_event` + Realtime postgres_changes | P1 |
| 6 | Llega DEMO TIME (2 min) | Pantalla de ganador | `insert results` | P0 |

- Wow in one sentence: tu push en el juego anuncia una feature real de tu repo, leída por Claude · seconds until the wow: ~30.
- Plan B: si la Edge Function o GitHub fallan → features de fallback hardcodeadas; si falla la red → `/host?local=1` con teclado.

---

# Anexo: diseño detallado (brief original del humano)
Supabase x Claude Builder Day CDMX — 90 minutos, individual, repo público + Vercel.

## El juego
- 4 jugadores en un mapa (sala de hackathon: mesas, laptops, enchufes, máquina de café).
- Aparecen monedas **commit**. Las recoges y las llevas a TU laptop para hacer **push** (puntos seguros).
- Si te golpean mientras cargas commits, se te caen y otros los pueden agarrar.
- Sabotajes (máx 2): **cortar internet** (su laptop no acepta push unos segundos) y **cerrar la Mac** (lo aturde / tiene que ir a abrirla). Golpe/empujón básico para tirar commits.
- **DEMO TIME** (~2 min): gana quien tenga más commits pusheados.
- Bots rellenan lugares vacíos (1 humano = 3 bots). Obligatorios.

## Pantallas
- **/host**: pantalla grande, corre el juego (autoritativo).
- **/play**: cada jugador desde su laptop: nombre + usuario GitHub, WASD/flechas + acción + sabotaje. Muestra "Voltea a la pantalla grande 👀" + info privada. Si pierde foco: suelta teclas + overlay "click para volver".
- **/crowd**: público dispara eventos: lluvia de pizza, se cae el wifi, juez congela, merge conflict. Se anuncian con sombra antes de caer; apuntan al líder por defecto. Cooldown ~15 s por persona; duplicados simultáneos se fusionan en uno más grande.

## Claude lee tu repo
- En el lobby, Edge Function: usuario GitHub → repo público más reciente → README + árbol → Claude saca 5–8 features → `players.features`.
- Cada push: toast "Luis subió login con Google 🚀".
- Repo vacío → features absurdas. Falla → fallback hardcodeado. NUNCA al iniciar partida.
- Secrets de la Edge Function: `GITHUB_TOKEN`, `ANTHROPIC_API_KEY`.

## Arquitectura (Realtime free: 100 msg/s, 200 conexiones)
- HOST autoritativo, único suscrito a inputs.
- Cada control: canal Broadcast propio, solo manda en keydown/keyup (~25–40 msg/s con 4).
- Host → controles: updates privados ~1–2/s. Nada de broadcast de estado completo.
- Eventos del público: tabla + RPC Postgres (cooldown + fusión); host escucha la tabla por Realtime.
- Tablas: matches, players, crowd_events, results. Una partida activa. Auth anónimo.
- Next.js en Vercel: /host, /play, /crowd.

## Arte
- Lógica 2D. three.js solo renderiza cubos planos, cámara isométrica fija, personajes de 3–6 cajas, paleta brillante. HUD en HTML.
- Regla de corte: si al min 40 el voxel no se ve bien → 2D (círculos + emojis) sin tocar lógica.

## Prioridades (se corta de abajo hacia arriba)
1. Partida jugable en /host con bots + 1 control remoto por Realtime.
2. Commits, push, golpes, DEMO TIME y ganador.
3. Deploy Vercel (primero ~min 15).
4. Eventos del público.
5. Features de Claude en toasts.
6. Sabotajes y pulido visual.

**NO**: roast final, >2 sabotajes, sabotajes secretos, cola, cuentas con email, landing, pitch, slides.
