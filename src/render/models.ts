// Agente C — modelos voxel (solo cajas). Geometrías y materiales compartidos: se liberan con disposeModels().
import * as THREE from 'three';
import type { CrowdEventKind, Obstacle } from '@/shared/contract';

export const PALETTE = {
  background: '#1d1b3a', // design-lint: ok (color de material WebGL; three.js no lee variables CSS)
  floorA: '#fff1d6', // design-lint: ok (color de material WebGL; three.js no lee variables CSS)
  floorB: '#ffe3b3', // design-lint: ok (color de material WebGL; three.js no lee variables CSS)
  border: '#5b4b8a', // design-lint: ok (color de material WebGL; three.js no lee variables CSS)
  skin: '#c69c6d', // design-lint: ok (color de material WebGL; three.js no lee variables CSS)
  legs: '#3b4cc0', // design-lint: ok (color de material WebGL; three.js no lee variables CSS)
  commit: '#3fb950', // design-lint: ok (color de material WebGL; three.js no lee variables CSS)
  coin: '#ffd60a', // design-lint: ok (color de material WebGL; three.js no lee variables CSS)
  laptopOff: '#8d99ae', // design-lint: ok (color de material WebGL; three.js no lee variables CSS)
  screenDark: '#14142b', // design-lint: ok (color de material WebGL; three.js no lee variables CSS)
  desk: '#c98b58', // design-lint: ok (color de material WebGL; three.js no lee variables CSS)
  deskTop: '#e0a96d', // design-lint: ok (color de material WebGL; three.js no lee variables CSS)
  coffee: '#6f4e37', // design-lint: ok (color de material WebGL; three.js no lee variables CSS)
  plug: '#ffbe0b', // design-lint: ok (color de material WebGL; three.js no lee variables CSS)
  wall: '#7b6fc4', // design-lint: ok (color de material WebGL; three.js no lee variables CSS)
  shadow: '#1a0f2e', // design-lint: ok (color de material WebGL; three.js no lee variables CSS)
  ice: '#a8e6ff', // design-lint: ok (color de material WebGL; three.js no lee variables CSS)
  coinGlow: '#b8860b', // design-lint: ok (color de material WebGL; three.js no lee variables CSS)
  machine: '#3d405b', // design-lint: ok (color de material WebGL; three.js no lee variables CSS)
  cup: '#ffffff', // design-lint: ok (color de material WebGL; three.js no lee variables CSS)
  danger: '#ff4d6d', // design-lint: ok (color de material WebGL; three.js no lee variables CSS)
  light: '#ffffff', // design-lint: ok (color de material WebGL; three.js no lee variables CSS)
  ground: '#8a7f6e', // design-lint: ok (color de material WebGL; three.js no lee variables CSS)
  hair: '#3b2a1a', // design-lint: ok (color de material WebGL; three.js no lee variables CSS)
  eye: '#4a5bd6', // design-lint: ok (color de material WebGL; three.js no lee variables CSS)
} as const;

const unitBox = new THREE.BoxGeometry(1, 1, 1);
const coinGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.08, 14);
const discGeo = new THREE.CircleGeometry(1, 40);
const materials = new Map<string, THREE.MeshLambertMaterial>();
const textures: THREE.Texture[] = [];

export function mat(color: string): THREE.MeshLambertMaterial {
  let m = materials.get(color);
  if (!m) {
    m = new THREE.MeshLambertMaterial({ color });
    materials.set(color, m);
  }
  return m;
}

/** Caja con la base apoyada en y0 (no centrada en altura). */
export function box(w: number, h: number, d: number, color: string, x = 0, y0 = 0, z = 0): THREE.Mesh {
  const m = new THREE.Mesh(unitBox, mat(color));
  m.scale.set(w, h, d);
  m.position.set(x, y0 + h / 2, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/** Como box() pero con material(es) de textura de bloque (uno, o seis caras: +x, -x, +y, -y, +z, -z). */
export function block(w: number, h: number, d: number, m: THREE.Material | THREE.Material[], x = 0, y0 = 0, z = 0): THREE.Mesh {
  const mesh = new THREE.Mesh(unitBox, m);
  mesh.scale.set(w, h, d);
  mesh.position.set(x, y0 + h / 2, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function labelSprite(text: string, color: string, size = 0.5): THREE.Sprite {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  const font = 'bold 44px ui-monospace, Menlo, monospace';
  ctx.font = font;
  const w = Math.ceil(ctx.measureText(text).width) + 28;
  canvas.width = w;
  canvas.height = 64;
  ctx.font = font;
  ctx.fillStyle = 'rgba(20,20,43,0.78)'; // design-lint: ok (fondo de etiqueta en canvas para textura WebGL)
  ctx.beginPath();
  ctx.roundRect(0, 0, w, 64, 18);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, 34);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textures.push(tex);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  sprite.scale.set((size * w) / 64, size, 1);
  sprite.renderOrder = 10;
  return sprite;
}

export function emojiSprite(emoji: string, size = 0.8): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.font = '72px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(emoji, 48, 54);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textures.push(tex);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  sprite.scale.set(size, size, 1);
  sprite.renderOrder = 11;
  return sprite;
}

export const MAX_STACK = 12;

export interface CharacterModel {
  root: THREE.Group;
  body: THREE.Group;
  stack: THREE.Mesh[];
  ice: THREE.Mesh;
}

/** Personaje tipo Steve: piernas, torso del color del slot, brazos, cabeza con pelo y ojos + pila de commits + hielo. */
export function makeCharacter(color: string, name: string): CharacterModel {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.add(box(0.18, 0.36, 0.2, PALETTE.legs, -0.1, 0, 0));
  body.add(box(0.18, 0.36, 0.2, PALETTE.legs, 0.1, 0, 0));
  body.add(box(0.4, 0.42, 0.22, color, 0, 0.36, 0));
  for (const sx of [-1, 1]) {
    body.add(box(0.16, 0.42, 0.2, PALETTE.skin, sx * 0.28, 0.36, 0));
    body.add(box(0.17, 0.14, 0.21, color, sx * 0.28, 0.64, 0));
  }
  body.add(box(0.42, 0.42, 0.42, PALETTE.skin, 0, 0.78, 0));
  body.add(box(0.44, 0.1, 0.44, PALETTE.hair, 0, 1.18, 0));
  body.add(box(0.44, 0.3, 0.06, PALETTE.hair, 0, 0.9, -0.2));
  for (const sx of [-1, 1]) {
    body.add(box(0.1, 0.06, 0.02, PALETTE.cup, sx * 0.1, 0.98, 0.21));
    body.add(box(0.05, 0.06, 0.02, PALETTE.eye, sx * 0.075, 0.98, 0.22));
  }
  root.add(body);

  const stack: THREE.Mesh[] = [];
  for (let i = 0; i < MAX_STACK; i++) {
    const c = block(0.26, 0.26, 0.26, BLOCK.emerald(), 0, 1.45 + i * 0.28, 0);
    c.rotation.y = (i % 2) * 0.35;
    c.visible = false;
    root.add(c);
    stack.push(c);
  }

  const iceMat = new THREE.MeshLambertMaterial({ color: PALETTE.ice, transparent: true, opacity: 0.45 });
  const ice = new THREE.Mesh(unitBox, iceMat);
  ice.scale.set(0.8, 1.3, 0.8);
  ice.position.y = 0.65;
  ice.visible = false;
  root.add(ice);

  const label = labelSprite(name, color, 0.3);
  label.position.y = 1.38;
  label.name = 'label';
  root.add(label);
  root.scale.setScalar(1.5);
  return { root, body, stack, ice };
}

export interface LaptopModel {
  root: THREE.Group;
  lid: THREE.Group;
  screen: THREE.Mesh;
  noNet: THREE.Sprite;
}

/** Laptop sobre una mesita del color del slot. La tapa gira para "cerrar la Mac". */
export function makeLaptop(color: string): LaptopModel {
  const root = new THREE.Group();
  root.add(block(1.1, 0.44, 0.8, BLOCK.tableTop(), 0, 0, 0));
  root.add(box(1.12, 0.06, 0.82, color, 0, 0.44, 0));
  root.add(box(0.8, 0.05, 0.55, PALETTE.laptopOff, 0, 0.5, 0));
  const lid = new THREE.Group();
  lid.position.set(0, 0.55, -0.27);
  lid.add(box(0.8, 0.5, 0.04, PALETTE.laptopOff, 0, 0, 0));
  const screen = new THREE.Mesh(unitBox, new THREE.MeshBasicMaterial({ color }));
  screen.scale.set(0.68, 0.38, 0.01);
  screen.position.set(0, 0.25, 0.025);
  lid.add(screen);
  root.add(lid);
  const noNet = emojiSprite('📵', 0.7); // design-lint: ok (emoji como textura de sprite WebGL, igual que el contrato)
  noNet.position.y = 1.6;
  noNet.visible = false;
  root.add(noNet);
  root.scale.setScalar(1.3);
  return { root, lid, screen, noNet };
}

export function makeCoin(): THREE.Mesh {
  const m = block(0.34, 0.34, 0.34, BLOCK.gold());
  m.position.y = 0;
  m.geometry = unitBox;
  return m;
}

/** Obstáculo como rectángulo de tiles: (x, y) = esquina superior izquierda, w × h en tiles. Mobiliario de venue por tile. */
export function makeObstacle(o: Obstacle): THREE.Group {
  const g = new THREE.Group();
  const cols = Math.ceil(o.w), rows = Math.ceil(o.h);
  for (let ty = 0; ty < rows; ty++) {
    for (let tx = 0; tx < cols; tx++) {
      const w = Math.min(1, o.w), d = Math.min(1, o.h);
      const x = o.x + tx + w / 2;
      const z = o.y + ty + d / 2;
      const i = tx + ty * cols;
      switch (o.kind) {
        case 'desk': {
          // mesa plegable blanca con patas de metal, un monitor con código y una silla metida
          g.add(block(w, 0.08, d, BLOCK.tableTop(), x, 0.62, z));
          g.add(block(0.06, 0.62, 0.06, BLOCK.metal(), x - w / 2 + 0.08, 0, z - d / 2 + 0.08));
          g.add(block(0.06, 0.62, 0.06, BLOCK.metal(), x + w / 2 - 0.08, 0, z + d / 2 - 0.08));
          const side = i % 2 ? 1 : -1;
          g.add(block(0.08, 0.2, 0.08, BLOCK.metal(), x, 0.7, z - side * 0.15));
          const m = BLOCK.metal();
          const scr = side > 0 ? [m, m, m, m, BLOCK.code(), m] : [m, m, m, m, m, BLOCK.code()];
          g.add(block(0.62, 0.38, 0.05, scr, x, 0.86, z - side * 0.15));
          g.add(block(0.4, 0.04, 0.16, BLOCK.metal(), x, 0.7, z + side * 0.12));
          break;
        }
        case 'coffee': {
          // barra de café: mostrador, cafetera, tazas y cajas de pizza
          g.add(block(w, 0.9, d, [BLOCK.planks(), BLOCK.planks(), BLOCK.tableTop(), BLOCK.planks(), BLOCK.planks(), BLOCK.planks()], x, 0, z));
          if (i === 0) {
            const m = BLOCK.metal();
            g.add(block(0.5, 0.6, 0.45, [m, m, m, m, BLOCK.furnaceFront(), m], x, 0.9, z));
          } else if (i === 1) {
            g.add(box(0.12, 0.14, 0.12, PALETTE.cup, x - 0.2, 0.9, z));
            g.add(box(0.12, 0.14, 0.12, PALETTE.cup, x + 0.1, 0.9, z + 0.15));
            g.add(box(0.12, 0.14, 0.12, PALETTE.cup, x + 0.15, 0.9, z - 0.2));
          } else {
            const p = BLOCK.pizza();
            const c = BLOCK.planks();
            g.add(block(0.7, 0.08, 0.7, [c, c, p, c, c, c], x, 0.9, z));
            if (i === 2) g.add(block(0.7, 0.08, 0.7, [c, c, p, c, c, c], x, 0.98, z));
          }
          break;
        }
        case 'plug':
          // regleta con LEDs y cables saliendo
          g.add(block(w * 0.8, 0.14, d * 0.35, BLOCK.metal(), x, 0, z));
          for (const k of [-0.25, 0, 0.25]) g.add(box(0.08, 0.04, 0.08, PALETTE.plug, x + k, 0.14, z));
          g.add(box(0.04, 0.03, 0.9, PALETTE.legs, x - 0.3, 0, z + 0.5));
          g.add(box(0.04, 0.03, 0.7, PALETTE.screenDark, x + 0.3, 0, z - 0.45));
          break;
        default:
          g.add(block(w, 1.2, d, BLOCK.wallWhite(), x, 0, z));
      }
    }
  }
  return g;
}

/** Banner de la venue (texto en canvas) para colgar en la pared. */
export function bannerMesh(text: string, w: number, h: number): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = Math.round((512 * h) / w);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ff4d6d'; // design-lint: ok (textura WebGL)
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#ffffff'; // design-lint: ok (textura WebGL)
  ctx.font = `bold ${Math.round(canvas.height * 0.5)}px ui-monospace, Menlo, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textures.push(tex);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
  return m;
}

export const HAZARD_EMOJI: Record<CrowdEventKind, string> = {
  pizza_rain: '🍕', // design-lint: ok (emoji como textura de sprite WebGL, igual que el contrato)
  wifi_down: '📡', // design-lint: ok (emoji como textura de sprite WebGL, igual que el contrato)
  judge_freeze: '🧊', // design-lint: ok (emoji como textura de sprite WebGL, igual que el contrato)
  merge_conflict: '💥', // design-lint: ok (emoji como textura de sprite WebGL, igual que el contrato)
};

export interface HazardModel {
  root: THREE.Group;
  disc: THREE.Mesh;
  ring: THREE.Mesh;
  icon: THREE.Sprite;
}

export function makeHazard(kind: CrowdEventKind): HazardModel {
  const root = new THREE.Group();
  const disc = new THREE.Mesh(discGeo, new THREE.MeshBasicMaterial({ color: PALETTE.shadow, transparent: true, opacity: 0.4, depthWrite: false }));
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.03;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.92, 1, 40),
    new THREE.MeshBasicMaterial({ color: PALETTE.danger, transparent: true, opacity: 0.9, depthWrite: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  const icon = emojiSprite(HAZARD_EMOJI[kind], 0.9);
  root.add(disc, ring, icon);
  return { root, disc, ring, icon };
}

export function disposeModels(): void {
  for (const m of materials.values()) m.dispose();
  materials.clear();
  for (const t of textures) t.dispose();
  textures.length = 0;
  disposeBlocks();
}

export { unitBox, coinGeo, discGeo };

// ---------- Texturas de bloque estilo Minecraft (16×16 px, procedurales, filtro nearest) ----------

type Painter = (px: (x: number, y: number, c: string) => void, rnd: () => number) => void;

const cache = new Map<string, THREE.MeshLambertMaterial>();
const created: THREE.Texture[] = [];

function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0) / 0xffffffff);
}

function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

function texture(key: string, paint: Painter): THREE.MeshLambertMaterial {
  let m = cache.get(key);
  if (m) return m;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 16;
  const ctx = canvas.getContext('2d')!;
  const px = (x: number, y: number, c: string) => { ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1); };
  paint(px, rng([...key].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7)));
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  created.push(tex);
  m = new THREE.MeshLambertMaterial({ map: tex });
  cache.set(key, m);
  return m;
}

/** Ruido de un color base (cada píxel ±k). */
const noise = (base: string, k = 0.18): Painter => (px, r) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, shade(base, 1 - k + r() * 2 * k));
};

export const BLOCK = {
  grassTop: () => texture('grassTop', noise('#5fa33a', 0.2)), // design-lint: ok (textura WebGL)
  dirt: () => texture('dirt', (px, r) => {
    noise('#866043', 0.15)(px, r); // design-lint: ok (textura WebGL)
    for (let i = 0; i < 14; i++) px((r() * 16) | 0, (r() * 16) | 0, '#5d4029'); // design-lint: ok (textura WebGL)
  }),
  grassSide: () => texture('grassSide', (px, r) => {
    noise('#866043', 0.15)(px, r); // design-lint: ok (textura WebGL)
    for (let x = 0; x < 16; x++) {
      const h = 3 + ((r() * 3) | 0);
      for (let y = 0; y < h; y++) px(x, y, shade('#5fa33a', 0.85 + r() * 0.3)); // design-lint: ok (textura WebGL)
    }
  }),
  planks: () => texture('planks', (px, r) => {
    noise('#b8945f', 0.1)(px, r); // design-lint: ok (textura WebGL)
    for (let x = 0; x < 16; x++) { px(x, 3, '#7a5f38'); px(x, 7, '#7a5f38'); px(x, 11, '#7a5f38'); px(x, 15, '#7a5f38'); } // design-lint: ok (textura WebGL)
    for (const [x, y0] of [[4, 0], [11, 4], [6, 8], [13, 12]]) for (let y = y0; y < y0 + 3; y++) px(x, y, '#7a5f38'); // design-lint: ok (textura WebGL)
  }),
  log: () => texture('log', (px, r) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, shade(x % 4 === 0 ? '#4a3620' : '#6b5133', 0.9 + r() * 0.2)); // design-lint: ok (textura WebGL)
  }),
  stone: () => texture('stone', noise('#8a8a8a', 0.14)), // design-lint: ok (textura WebGL)
  cobble: () => texture('cobble', (px, r) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const edge = (x + ((y >> 2) % 2) * 2) % 5 === 0 || y % 4 === 0;
      px(x, y, shade(edge ? '#4f4f4f' : '#8f8f8f', 0.85 + r() * 0.3)); // design-lint: ok (textura WebGL)
    }
  }),
  furnaceFront: () => texture('furnaceFront', (px, r) => {
    noise('#7a7a7a', 0.12)(px, r); // design-lint: ok (textura WebGL)
    for (let y = 9; y < 14; y++) for (let x = 4; x < 12; x++) px(x, y, y > 11 ? '#ff9a1f' : '#2b2b2b'); // design-lint: ok (textura WebGL)
  }),
  redstone: () => texture('redstone', (px, r) => {
    noise('#a01010', 0.25)(px, r); // design-lint: ok (textura WebGL)
    for (let i = 0; i < 10; i++) px((r() * 16) | 0, (r() * 16) | 0, '#ff3b3b'); // design-lint: ok (textura WebGL)
  }),
  gold: () => texture('gold', (px, r) => {
    noise('#f5d33a', 0.12)(px, r); // design-lint: ok (textura WebGL)
    for (let i = 0; i < 16; i++) { px(i, 0, '#fff6a8'); px(0, i, '#fff6a8'); px(i, 15, '#b8860b'); px(15, i, '#b8860b'); } // design-lint: ok (textura WebGL)
  }),
  emerald: () => texture('emerald', (px, r) => {
    noise('#17dd62', 0.15)(px, r); // design-lint: ok (textura WebGL)
    for (let i = 0; i < 16; i++) { px(i, 0, '#8dffb8'); px(0, i, '#8dffb8'); px(i, 15, '#0a7a35'); px(15, i, '#0a7a35'); } // design-lint: ok (textura WebGL)
  }),
  carpet: () => texture('carpet', (px, r) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const tile = ((x >> 3) + (y >> 3)) % 2 ? '#3b4a6b' : '#34425f'; // design-lint: ok (textura WebGL)
      px(x, y, shade(tile, 0.9 + r() * 0.2));
    }
  }),
  concrete: () => texture('concrete', noise('#9a9a9a', 0.08)), // design-lint: ok (textura WebGL)
  wallWhite: () => texture('wallWhite', (px, r) => {
    noise('#e8e4da', 0.05)(px, r); // design-lint: ok (textura WebGL)
    for (let x = 0; x < 16; x++) { px(x, 14, '#6b6b6b'); px(x, 15, '#6b6b6b'); } // design-lint: ok (textura WebGL)
  }),
  window: () => texture('window', (px, r) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const frame = x === 0 || x === 15 || y === 0 || y === 15 || x === 7 || x === 8 || y === 7;
      px(x, y, frame ? '#d9d9d9' : shade(y < 7 ? '#2a3a7a' : '#1c2858', 0.9 + r() * 0.2)); // design-lint: ok (textura WebGL)
    }
    px(3, 3, '#ffffff'); px(12, 2, '#fff6a8'); px(10, 11, '#ffffff'); // design-lint: ok (textura WebGL)
  }),
  tableTop: () => texture('tableTop', (px, r) => {
    noise('#f2f2ee', 0.04)(px, r); // design-lint: ok (textura WebGL)
    for (let i = 0; i < 16; i++) { px(i, 0, '#c9c9c4'); px(0, i, '#c9c9c4'); } // design-lint: ok (textura WebGL)
  }),
  metal: () => texture('metal', noise('#5d6170', 0.08)), // design-lint: ok (textura WebGL)
  code: () => texture('code', (px, r) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, '#0d1117'); // design-lint: ok (textura WebGL)
    const cols = ['#ff7b72', '#79c0ff', '#a5d6ff', '#7ee787', '#d2a8ff']; // design-lint: ok (textura WebGL)
    for (let y = 2; y < 15; y += 2) {
      let x = 1 + ((r() * 3) | 0);
      while (x < 14) { const len = 1 + ((r() * 4) | 0); const c = cols[(r() * cols.length) | 0]; for (let k = 0; k < len && x < 15; k++) px(x++, y, c); x++; }
    }
  }),
  pizza: () => texture('pizza', (px, r) => {
    noise('#d9a066', 0.08)(px, r); // design-lint: ok (textura WebGL)
    for (let y = 3; y < 13; y++) for (let x = 3; x < 13; x++) px(x, y, (x + y) % 5 === 0 ? '#b33a2a' : '#f4c95d'); // design-lint: ok (textura WebGL)
  }),
  bricks: () => texture('bricks', (px, r) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const mortar = y % 4 === 3 || (x + ((y >> 2) % 2) * 4) % 8 === 7;
      px(x, y, shade(mortar ? '#5a5a5a' : '#7d7d7d', 0.9 + r() * 0.2)); // design-lint: ok (textura WebGL)
    }
  }),
};

export function disposeBlocks(): void {
  for (const m of cache.values()) m.dispose();
  cache.clear();
  for (const t of created) t.dispose();
  created.length = 0;
}
