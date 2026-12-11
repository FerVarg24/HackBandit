Agente C — escena three.js voxel + HUD.

```ts
import { mountScene } from '@/render/scene';
const scene = mountScene(el);   // el: HTMLElement con tamaño (la escena llena el contenedor y sigue su resize)
scene.render(state);            // llamar en cada tick (TICK_HZ); solo LEE GameState, nunca lo muta
scene.dispose();                // en el cleanup del useEffect
```

- El dibujo corre a 60 fps con `requestAnimationFrame` e interpola posiciones y orientación entre ticks; un salto mayor a 3 tiles se dibuja como teletransporte.
- Cámara ortográfica isométrica fija que encuadra `MAP_W × MAP_H` en cualquier aspecto.
- Dibuja: piso en damero, obstáculos (`desk`, `coffee`, `plug`, `wall`), laptops del color del slot (pantalla gris si `closed`, 📵 si `internetCutUntil` o `wifiDownUntil` > `now`), monedas giratorias, personajes de 6 cajas con `carrying` commits verdes apilados encima (máx. 12 visibles), hielo si `frozenUntil`, tambaleo si `stunnedUntil`, sombras de hazards no `struck` que crecen con `power` y al acercarse `strikeAt`.
- Obstáculos: `(x, y)` es la esquina superior izquierda del rectángulo y `w × h` su tamaño en tiles.
- Respeta `prefers-reduced-motion` (sin giro, rebote ni parpadeo).
- `models.ts`: modelos voxel (solo cajas) con geometrías y materiales compartidos.
