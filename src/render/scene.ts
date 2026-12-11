// Agente C — escena three.js voxel isométrica. Solo LEE GameState; nunca lo muta.
// render(state) puede llegar a TICK_HZ; el dibujo corre a 60 fps e interpola posiciones.
import * as THREE from 'three';
import { CROWD_ANNOUNCE_MS, MAP_H, MAP_W, SLOT_COLORS, type GameState, type Slot, type Vec2 } from '@/shared/contract';
import {
  BLOCK, MAX_STACK, PALETTE, bannerMesh, block, disposeModels, makeCharacter, makeCoin, makeHazard, makeLaptop, makeObstacle,
  type CharacterModel, type HazardModel, type LaptopModel,
} from './models';

export interface SceneHandle {
  render(state: GameState): void;
  /** Posición del mapa (tiles) → píxeles dentro del elemento montado, a la altura del torso. */
  project(pos: Vec2): Vec2;
  dispose(): void;
}

const SNAP_DIST = 3; // tiles: más lejos que esto es un teletransporte, no se interpola
const FOLLOW = 18; // 1/s: qué tan rápido el dibujo alcanza al estado
const LID_OPEN = -0.25;
const LID_CLOSED = -Math.PI / 2 + 0.05;

interface PlayerView { model: CharacterModel; x: number; z: number; angle: number; key: string }
interface CoinView { mesh: THREE.Mesh; phase: number }

export function mountScene(el: HTMLElement): SceneHandle {
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  el.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.background);

  scene.add(new THREE.HemisphereLight(PALETTE.light, PALETTE.ground, 1.6));
  const sun = new THREE.DirectionalLight(PALETTE.light, 2.2);
  sun.position.set(MAP_W / 2 - 8, 18, MAP_H / 2 + 10);
  sun.target.position.set(MAP_W / 2, 0, MAP_H / 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -MAP_W; sc.right = MAP_W; sc.top = MAP_W; sc.bottom = -MAP_W; sc.near = 1; sc.far = 60;
  sun.shadow.bias = -0.0005;
  scene.add(sun, sun.target);

  // Piso: alfombra de venue por tile (costados de concreto), con leve variación de tono.
  const side = BLOCK.concrete();
  const floor = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1), [side, side, BLOCK.carpet(), side, side, side], MAP_W * MAP_H,
  );
  const tmp = new THREE.Object3D();
  const tint = new THREE.Color();
  for (let y = 0, i = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++, i++) {
      tmp.position.set(x + 0.5, -0.5, y + 0.5);
      tmp.updateMatrix();
      floor.setMatrixAt(i, tmp.matrix);
      const k = 0.9 + (((x * 73856093) ^ (y * 19349663)) >>> 0) % 100 / 1000;
      floor.setColorAt(i, tint.setRGB(k, k, k));
    }
  }
  floor.receiveShadow = true;
  scene.add(floor);

  // Paredes del fondo (fuera del mapa jugable): blancas con ventanas, banner y pantalla de proyector.
  const WALL_H = 2.4;
  for (let x = 0; x < MAP_W; x++) {
    scene.add(block(1, WALL_H, 0.4, x % 4 === 2 ? [BLOCK.wallWhite(), BLOCK.wallWhite(), BLOCK.wallWhite(), BLOCK.wallWhite(), BLOCK.window(), BLOCK.wallWhite()] : BLOCK.wallWhite(), x + 0.5, -1, -0.2));
  }
  for (let z = 0; z < MAP_H; z++) {
    scene.add(block(0.4, WALL_H, 1, z % 4 === 2 ? [BLOCK.window(), BLOCK.wallWhite(), BLOCK.wallWhite(), BLOCK.wallWhite(), BLOCK.wallWhite(), BLOCK.wallWhite()] : BLOCK.wallWhite(), -0.2, -1, z + 0.5));
  }
  scene.add(block(0.4, WALL_H, 0.4, BLOCK.wallWhite(), -0.2, -1, -0.2));
  const banner = bannerMesh('HACKATHON · MERGE CONFLICT', 9, 0.7);
  banner.position.set(MAP_W / 2, 1.05, 0.01);
  scene.add(banner);
  const projector = block(0.04, 1.1, 4, [BLOCK.code(), BLOCK.metal(), BLOCK.metal(), BLOCK.metal(), BLOCK.metal(), BLOCK.metal()], 0.03, 0.15, MAP_H / 2);
  scene.add(projector);

  // Cámara isométrica fija que encuadra MAP_W × MAP_H.
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  const center = new THREE.Vector3(MAP_W / 2, 0, MAP_H / 2);
  camera.position.set(center.x + 20, 22, center.z + 20);
  camera.lookAt(center);
  camera.updateMatrixWorld();
  const corners = [-0.4, MAP_W].flatMap((x) => [-0.4, MAP_H].flatMap((z) => [-1, 2.4].map((y) => new THREE.Vector3(x, y, z))));
  const view = camera.matrixWorldInverse;
  const pts = corners.map((c) => c.clone().applyMatrix4(view));
  const minX = Math.min(...pts.map((p) => p.x)), maxX = Math.max(...pts.map((p) => p.x));
  const minY = Math.min(...pts.map((p) => p.y)), maxY = Math.max(...pts.map((p) => p.y));
  const midX = (minX + maxX) / 2, midY = (minY + maxY) / 2;
  const spanX = (maxX - minX) * 1.06, spanY = (maxY - minY) * 1.1;

  function resize() {
    const w = Math.max(1, el.clientWidth);
    const h = Math.max(1, el.clientHeight);
    renderer.setSize(w, h, false);
    const aspect = w / h;
    let halfW = spanX / 2, halfH = spanY / 2;
    if (halfW / halfH > aspect) halfH = halfW / aspect;
    else halfW = halfH * aspect;
    camera.left = midX - halfW; camera.right = midX + halfW;
    camera.top = midY + halfH; camera.bottom = midY - halfH;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(el);
  resize();

  // Entidades sincronizadas con el último estado recibido.
  const obstacleGroup = new THREE.Group();
  scene.add(obstacleGroup);
  let obstacleKey = '';
  const players = new Map<Slot, PlayerView>();
  const laptops = new Map<Slot, LaptopModel>();
  const coins = new Map<number, CoinView>();
  const hazards = new Map<number, HazardModel>();
  let latest: GameState | null = null;

  function syncObstacles(s: GameState) {
    const key = s.obstacles.map((o) => `${o.kind}${o.x},${o.y},${o.w},${o.h}`).join('|');
    if (key === obstacleKey) return;
    obstacleKey = key;
    obstacleGroup.clear();
    for (const o of s.obstacles) obstacleGroup.add(makeObstacle(o));
  }

  function syncPlayers(s: GameState) {
    for (const p of s.players) {
      const key = `${p.id}:${p.name}`;
      let v = players.get(p.slot);
      if (v && v.key !== key) {
        scene.remove(v.model.root);
        v = undefined;
      }
      if (!v) {
        const model = makeCharacter(SLOT_COLORS[p.slot], p.name);
        v = { model, x: p.pos.x, z: p.pos.y, angle: Math.atan2(p.facing.x, p.facing.y), key };
        players.set(p.slot, v);
        scene.add(model.root);
      }
    }
    for (const [slot, v] of players) {
      if (!s.players.some((p) => p.slot === slot)) {
        scene.remove(v.model.root);
        players.delete(slot);
      }
    }
  }

  function syncLaptops(s: GameState) {
    for (const l of s.laptops) {
      let m = laptops.get(l.slot);
      if (!m) {
        m = makeLaptop(SLOT_COLORS[l.slot]);
        laptops.set(l.slot, m);
        scene.add(m.root);
      }
      m.root.position.set(l.pos.x, 0, l.pos.y);
    }
  }

  function syncCoins(s: GameState) {
    const seen = new Set<number>();
    for (const c of s.coins) {
      seen.add(c.id);
      let v = coins.get(c.id);
      if (!v) {
        v = { mesh: makeCoin(), phase: c.id * 0.7 };
        coins.set(c.id, v);
        scene.add(v.mesh);
      }
      v.mesh.position.x = c.pos.x;
      v.mesh.position.z = c.pos.y;
    }
    for (const [id, v] of coins) {
      if (!seen.has(id)) {
        scene.remove(v.mesh);
        coins.delete(id);
      }
    }
  }

  function syncHazards(s: GameState) {
    const seen = new Set<number>();
    for (const h of s.hazards) {
      if (h.struck) continue;
      seen.add(h.id);
      if (!hazards.has(h.id)) {
        const m = makeHazard(h.kind);
        hazards.set(h.id, m);
        scene.add(m.root);
      }
    }
    for (const [id, m] of hazards) {
      if (!seen.has(id)) {
        scene.remove(m.root);
        m.ring.geometry.dispose();
        hazards.delete(id);
      }
    }
  }

  function render(state: GameState) {
    latest = state;
    syncObstacles(state);
    syncPlayers(state);
    syncLaptops(state);
    syncCoins(state);
    syncHazards(state);
  }

  // Bucle de dibujo a 60 fps.
  let raf = 0;
  let last = performance.now();
  function frameLoop(t: number) {
    raf = requestAnimationFrame(frameLoop);
    const dt = Math.min(0.1, (t - last) / 1000);
    last = t;
    if (latest) animate(latest, dt, t / 1000);
    renderer.render(scene, camera);
  }

  function animate(s: GameState, dt: number, time: number) {
    const k = 1 - Math.exp(-FOLLOW * dt);
    for (const p of s.players) {
      const v = players.get(p.slot);
      if (!v) continue;
      const dx = p.pos.x - v.x, dz = p.pos.y - v.z;
      if (Math.hypot(dx, dz) > SNAP_DIST) { v.x = p.pos.x; v.z = p.pos.y; }
      else { v.x += dx * k; v.z += dz * k; }
      const moving = Math.hypot(dx, dz) > 0.02;
      if (p.facing.x !== 0 || p.facing.y !== 0) {
        const target = Math.atan2(p.facing.x, p.facing.y);
        let da = target - v.angle;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        v.angle += da * k;
      }
      const { root, body, stack, ice } = v.model;
      const stunned = p.stunnedUntil > s.now;
      const frozen = p.frozenUntil > s.now;
      root.position.set(v.x, 0, v.z);
      body.rotation.y = v.angle;
      body.position.y = moving && !reducedMotion && !frozen ? Math.abs(Math.sin(time * 14)) * 0.08 : 0;
      body.rotation.z = stunned && !reducedMotion ? Math.sin(time * 30) * 0.25 : 0;
      ice.visible = frozen;
      const n = Math.min(p.carrying, MAX_STACK);
      for (let i = 0; i < MAX_STACK; i++) stack[i].visible = i < n;
    }

    for (const l of s.laptops) {
      const m = laptops.get(l.slot);
      if (!m) continue;
      const target = l.closed ? LID_CLOSED : LID_OPEN;
      m.lid.rotation.x += (target - m.lid.rotation.x) * k;
      const offline = l.internetCutUntil > s.now || s.wifiDownUntil > s.now;
      (m.screen.material as THREE.MeshBasicMaterial).color.set(l.closed ? PALETTE.laptopOff : offline ? PALETTE.screenDark : SLOT_COLORS[l.slot]);
      m.noNet.visible = offline && !l.closed;
      if (m.noNet.visible && !reducedMotion) m.noNet.position.y = 1.6 + Math.sin(time * 5) * 0.08;
    }

    for (const v of coins.values()) {
      v.mesh.rotation.y = reducedMotion ? 0 : time * 3 + v.phase;
      v.mesh.position.y = 0.35 + (reducedMotion ? 0 : Math.sin(time * 4 + v.phase) * 0.06);
    }

    for (const h of s.hazards) {
      const m = hazards.get(h.id);
      if (!m) continue;
      const remaining = Math.max(0, h.strikeAt - s.now);
      const progress = 1 - Math.min(1, remaining / CROWD_ANNOUNCE_MS);
      const r = h.radius * (1 + 0.25 * (h.power - 1)) * (0.6 + 0.4 * progress);
      m.root.position.set(h.pos.x, 0, h.pos.y);
      m.disc.scale.setScalar(r);
      m.ring.scale.setScalar(r);
      (m.disc.material as THREE.MeshBasicMaterial).opacity = 0.25 + 0.4 * progress;
      (m.ring.material as THREE.MeshBasicMaterial).opacity = reducedMotion ? 0.9 : 0.5 + 0.5 * Math.abs(Math.sin(time * (4 + 8 * progress)));
      m.icon.position.y = 1.2 + 2.5 * (1 - progress);
      m.icon.scale.setScalar(0.7 + 0.15 * h.power);
    }
  }
  raf = requestAnimationFrame(frameLoop);

  const projected = new THREE.Vector3();
  function project(pos: Vec2): Vec2 {
    projected.set(pos.x, 1, pos.y).project(camera);
    return { x: ((projected.x + 1) / 2) * el.clientWidth, y: ((1 - projected.y) / 2) * el.clientHeight };
  }

  return {
    render,
    project,
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : [];
        for (const mt of mats) mt.dispose();
      });
      disposeModels();
      renderer.dispose();
      renderer.domElement.remove();
      players.clear(); laptops.clear(); coins.clear(); hazards.clear();
      latest = null;
    },
  };
}
