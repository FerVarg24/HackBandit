'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { mountScene, type SceneHandle } from '@/render/scene';
import { EventLog, type FeedItem } from '@/render/hud/feed';
import { HitFx } from '@/render/hud/HitFx';
import { GameHud, Toasts } from '@/render/hud/GameHud';
import { Lobby } from '@/render/hud/Lobby';
import { Results } from '@/render/hud/Results';
import s from '@/render/hud/hud.module.css';
import type { HostView } from '@/render/hud/types';
import { useHostGame } from '@/net/useHostGame';
import { useLocalHost } from './useLocalHost';
import type { GameEvent, GameState, Vec2 } from '@/shared/contract';

const TOAST_MS = 3_500;
const MAX_TOASTS = 3;
const MAX_FEED = 8;

// Red (Supabase) por defecto; ?local=1 juega con el teclado de esta pantalla.
export default function HostPage() {
  const [mode, setMode] = useState<'net' | 'local' | null>(null);
  const [origin, setOrigin] = useState('');

  useEffect(() => {
    // window solo existe en el cliente; la página se prerenderiza estática.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrigin(window.location.host);
    setMode(new URLSearchParams(window.location.search).has('local') ? 'local' : 'net');
  }, []);

  if (mode === 'local') return <LocalHost origin={origin} />;
  if (mode === 'net') return <NetHost origin={origin} />;
  return null;
}

function LocalHost({ origin }: { origin: string }) {
  return <HostScreen view={useLocalHost()} origin={origin} local />;
}

function NetHost({ origin }: { origin: string }) {
  return <HostScreen view={useHostGame()} origin={origin} local={false} />;
}

function HostScreen({ view, origin, local }: { view: HostView; origin: string; local: boolean }) {
  const [toasts, setToasts] = useState<FeedItem[]>([]);
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const log = useRef(new EventLog());

  useEffect(() => {
    if (!view.state || view.events.length === 0) return;
    const out = log.current.ingest(view.state, view.events);
    if (out.toasts.length) {
      setToasts((t) => [...out.toasts, ...t].slice(0, MAX_TOASTS));
      const ids = new Set(out.toasts.map((t) => t.id));
      setTimeout(() => setToasts((t) => t.filter((x) => !ids.has(x.id))), TOAST_MS);
    }
    if (out.feed.length) setFeed((f) => [...out.feed.reverse(), ...f].slice(0, MAX_FEED));
  }, [view.events, view.state]);

  const restart = () => {
    log.current.reset();
    setToasts([]);
    setFeed([]);
    view.restart();
  };

  return (
    <main className={s.root}>
      {view.phase === 'lobby' && <Lobby origin={origin} players={view.players} local={local} onStart={view.start} />}
      {view.phase === 'playing' && view.state && (
        <div className={s.game}>
          <div className={s.stage}>
            <Board3D state={view.state} events={view.events} />
            <Toasts items={toasts} />
          </div>
          <GameHud state={view.state} feed={feed} />
        </div>
      )}
      {view.phase === 'results' && view.state && <Results state={view.state} onRestart={restart} />}
    </main>
  );
}

/** Escena voxel estilo Minecraft (three.js). render() en cada render del host; el dibujo interpola a 60 fps. */
function Board3D({ state, events }: { state: GameState; events: GameEvent[] }) {
  const el = useRef<HTMLDivElement>(null);
  const scene = useRef<SceneHandle | null>(null);
  useEffect(() => {
    const sc = mountScene(el.current!);
    scene.current = sc;
    return () => { sc.dispose(); scene.current = null; };
  }, []);
  useEffect(() => { scene.current?.render(state); });
  const project = useCallback((pos: Vec2) => scene.current?.project(pos) ?? null, []);
  return (
    <HitFx state={state} events={events} project={project}>
      <div ref={el} className={s.board} style={{ width: '100%', height: 'calc(100dvh - 48px)' }} />
    </HitFx>
  );
}
