# Merge Conflict (nombre provisional)

Party game voxel estilo Rubber Bandits / Crossy Road ambientado en un hackathon.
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
