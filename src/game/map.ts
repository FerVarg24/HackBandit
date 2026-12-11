// Agente B — mapa de la sala de hackathon (24×16 tiles). Obstáculos en esquina superior izquierda + tamaño.
import { MAP_H, MAP_W, PLAYER_RADIUS, type Obstacle, type Vec2 } from '../shared/contract';

/** Spawn de cada slot (esquinas); su laptop queda 1.5 tiles hacia la pared. */
export const SPAWNS: Vec2[] = [
  { x: 3, y: 3 }, { x: MAP_W - 4, y: 3 }, { x: 3, y: MAP_H - 4 }, { x: MAP_W - 4, y: MAP_H - 4 },
];
export const LAPTOPS: Vec2[] = SPAWNS.map((p, i) => ({ x: p.x, y: i < 2 ? p.y - 1.5 : p.y + 1.5 }));

export const OBSTACLES: Obstacle[] = [
  // mesas largas en dos filas
  { x: 7, y: 4, w: 4, h: 1, kind: 'desk' }, { x: 13, y: 4, w: 4, h: 1, kind: 'desk' },
  { x: 7, y: 11, w: 4, h: 1, kind: 'desk' }, { x: 13, y: 11, w: 4, h: 1, kind: 'desk' },
  // estación de café al centro
  { x: 11, y: 7, w: 2, h: 2, kind: 'coffee' },
  // enchufes (regletas) a los lados
  { x: 5, y: 7.5, w: 1, h: 1, kind: 'plug' }, { x: 18, y: 7.5, w: 1, h: 1, kind: 'plug' },
];

/** ¿Un círculo de PLAYER_RADIUS en p choca con algún obstáculo? */
export function blocked(p: Vec2, obstacles: Obstacle[], r = PLAYER_RADIUS): boolean {
  for (const o of obstacles) {
    const cx = Math.max(o.x, Math.min(o.x + o.w, p.x));
    const cy = Math.max(o.y, Math.min(o.y + o.h, p.y));
    if ((p.x - cx) ** 2 + (p.y - cy) ** 2 < r * r) return true;
  }
  return false;
}

/** Punto libre pseudoaleatorio (determinista dado `seed`) para una moneda. */
export function freeSpot(seed: number, obstacles: Obstacle[]): Vec2 {
  let s = seed >>> 0;
  for (let i = 0; i < 50; i++) {
    s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0;
    const x = 1 + ((s & 0xffff) / 0xffff) * (MAP_W - 2);
    const y = 1 + ((s >>> 16) / 0xffff) * (MAP_H - 2);
    if (!blocked({ x, y }, obstacles, 0.5)) return { x, y };
  }
  return { x: MAP_W / 2, y: 2 };
}
