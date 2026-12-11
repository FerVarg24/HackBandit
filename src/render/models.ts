// Agente C — modelos voxel (solo cajas). Geometrías y materiales compartidos: se liberan con disposeModels().
import * as THREE from 'three';
import type { CrowdEventKind, Obstacle } from '@/shared/contract';

export const PALETTE = {
  background: '#1d1b3a', // design-lint: ok (color de material WebGL; three.js no lee variables CSS)
  floorA: '#fff1d6', // design-lint: ok (color de material WebGL; three.js no lee variables CSS)
  floorB: '#ffe3b3', // design-lint: ok (color de material WebGL; three.js no lee variables CSS)
  border: '#5b4b8a', // design-lint: ok (color de material WebGL; three.js no lee variables CSS)
  skin: '#ffcf9e', // design-lint: ok (color de material WebGL; three.js no lee variables CSS)
  legs: '#2b2d42', // design-lint: ok (color de material WebGL; three.js no lee variables CSS)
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
  ground: '#6b5b95', // design-lint: ok (color de material WebGL; three.js no lee variables CSS)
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

/** Personaje de 6 cajas (2 piernas, torso, cabeza, 2 ojos) + pila de commits + bloque de hielo. */
export function makeCharacter(color: string, name: string): CharacterModel {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.add(box(0.16, 0.3, 0.18, PALETTE.legs, -0.12, 0, 0));
  body.add(box(0.16, 0.3, 0.18, PALETTE.legs, 0.12, 0, 0));
  body.add(box(0.5, 0.45, 0.32, color, 0, 0.3, 0));
  body.add(box(0.42, 0.38, 0.38, PALETTE.skin, 0, 0.75, 0));
  body.add(box(0.07, 0.09, 0.02, PALETTE.screenDark, -0.1, 0.9, 0.2));
  body.add(box(0.07, 0.09, 0.02, PALETTE.screenDark, 0.1, 0.9, 0.2));
  root.add(body);

  const stack: THREE.Mesh[] = [];
  for (let i = 0; i < MAX_STACK; i++) {
    const c = box(0.3, 0.12, 0.3, PALETTE.commit, 0, 1.45 + i * 0.14, 0);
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
  label.position.y = 1.25;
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
  root.add(box(1.1, 0.5, 0.8, color, 0, 0, 0));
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

const coinMat = new THREE.MeshLambertMaterial({ color: PALETTE.coin, emissive: PALETTE.coinGlow, emissiveIntensity: 0.6 });

export function makeCoin(): THREE.Mesh {
  const m = new THREE.Mesh(coinGeo, coinMat);
  m.rotation.z = Math.PI / 2;
  m.scale.setScalar(1.4);
  m.castShadow = true;
  return m;
}

/** Obstáculo como rectángulo de tiles: (x, y) = esquina superior izquierda, w × h en tiles. */
export function makeObstacle(o: Obstacle): THREE.Group {
  const g = new THREE.Group();
  g.position.set(o.x + o.w / 2, 0, o.y + o.h / 2);
  switch (o.kind) {
    case 'desk': {
      g.add(box(o.w, 0.12, o.h, PALETTE.deskTop, 0, 0.6, 0));
      const lx = o.w / 2 - 0.12;
      const lz = o.h / 2 - 0.12;
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(box(0.12, 0.6, 0.12, PALETTE.desk, sx * lx, 0, sz * lz));
      break;
    }
    case 'coffee':
      g.add(box(o.w * 0.9, 0.9, o.h * 0.9, PALETTE.machine, 0, 0, 0));
      g.add(box(0.3, 0.3, 0.3, PALETTE.cup, 0, 0.9, 0));
      g.add(box(0.22, 0.05, 0.22, PALETTE.coffee, 0, 1.18, 0));
      break;
    case 'plug':
      g.add(box(o.w * 0.7, 0.18, o.h * 0.7, PALETTE.legs, 0, 0, 0));
      g.add(box(0.12, 0.1, 0.12, PALETTE.plug, -0.12, 0.18, 0));
      g.add(box(0.12, 0.1, 0.12, PALETTE.plug, 0.12, 0.18, 0));
      break;
    default:
      g.add(box(o.w, 1.2, o.h, PALETTE.wall, 0, 0, 0));
  }
  return g;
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
}

export { unitBox, coinGeo, discGeo };
