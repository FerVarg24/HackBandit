-- Merge Conflict — esquema (CONTRATO). Cambios: avisar a todos.
create extension if not exists pgcrypto;

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  status text not null default 'lobby' check (status in ('lobby','playing','results')),
  host_user uuid default auth.uid(),
  created_at timestamptz not null default now(),
  started_at timestamptz,
  ended_at timestamptz
);

create table public.players (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  user_id uuid not null default auth.uid(),
  name text not null check (char_length(name) between 1 and 24),
  github text,
  slot int not null check (slot between 0 and 3),
  features jsonb not null default '[]'::jsonb,
  features_status text not null default 'pending' check (features_status in ('pending','ready','fallback')),
  created_at timestamptz not null default now(),
  unique (match_id, slot),
  unique (match_id, user_id)
);

create table public.crowd_events (
  id bigserial primary key,
  match_id uuid not null references public.matches(id) on delete cascade,
  kind text not null check (kind in ('pizza_rain','wifi_down','judge_freeze','merge_conflict')),
  target_slot int check (target_slot between 0 and 3),
  power int not null default 1,
  requested_by uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.crowd_cooldowns (
  user_id uuid primary key,
  last_at timestamptz not null
);

create table public.results (
  id bigserial primary key,
  match_id uuid not null references public.matches(id) on delete cascade,
  slot int not null,
  name text not null,
  github text,
  pushed int not null,
  rank int not null,
  is_bot boolean not null default false,
  created_at timestamptz not null default now()
);

-- Partida activa = la más reciente que no está en 'results'
create or replace function public.active_match() returns public.matches
language sql stable as $$
  select * from public.matches where status <> 'results' order by created_at desc limit 1
$$;

-- Unirse a la partida activa en el primer slot libre (idempotente por usuario)
create or replace function public.join_match(p_name text, p_github text)
returns public.players language plpgsql security definer set search_path = public as $$
declare m public.matches; p public.players; s int;
begin
  if auth.uid() is null then raise exception 'auth required'; end if;
  select * into m from public.matches where status = 'lobby' order by created_at desc limit 1;
  if m.id is null then raise exception 'no lobby open'; end if;
  select * into p from public.players where match_id = m.id and user_id = auth.uid();
  if p.id is not null then
    update public.players set name = p_name, github = nullif(p_github,'') where id = p.id returning * into p;
    return p;
  end if;
  select g into s from generate_series(0,3) g
    where g not in (select slot from public.players where match_id = m.id) order by g limit 1;
  if s is null then raise exception 'match full'; end if;
  insert into public.players (match_id, user_id, name, github, slot)
    values (m.id, auth.uid(), p_name, nullif(p_github,''), s) returning * into p;
  return p;
end $$;

-- Evento del público: cooldown por usuario + fusión de duplicados
create or replace function public.request_crowd_event(p_kind text, p_target_slot int default null)
returns public.crowd_events language plpgsql security definer set search_path = public as $$
declare m public.matches; e public.crowd_events; last timestamptz;
begin
  if auth.uid() is null then raise exception 'auth required'; end if;
  select * into m from public.matches where status = 'playing' order by created_at desc limit 1;
  if m.id is null then raise exception 'no match playing'; end if;
  select last_at into last from public.crowd_cooldowns where user_id = auth.uid() for update;
  if last is not null and last > now() - interval '15 seconds' then
    raise exception 'cooldown:%', ceil(extract(epoch from (last + interval '15 seconds' - now())));
  end if;
  insert into public.crowd_cooldowns (user_id, last_at) values (auth.uid(), now())
    on conflict (user_id) do update set last_at = excluded.last_at;
  select * into e from public.crowd_events
    where match_id = m.id and kind = p_kind and created_at > now() - interval '3 seconds'
    order by created_at desc limit 1 for update;
  if e.id is not null then
    update public.crowd_events set power = power + 1, requested_by = requested_by || auth.uid(), updated_at = now()
      where id = e.id returning * into e;
  else
    insert into public.crowd_events (match_id, kind, target_slot, requested_by)
      values (m.id, p_kind, p_target_slot, array[auth.uid()]) returning * into e;
  end if;
  return e;
end $$;

-- RLS: hackathon-permissive para lectura, escrituras acotadas
alter table public.matches enable row level security;
alter table public.players enable row level security;
alter table public.crowd_events enable row level security;
alter table public.crowd_cooldowns enable row level security;
alter table public.results enable row level security;

create policy "read matches" on public.matches for select using (true);
create policy "auth create match" on public.matches for insert to authenticated with check (true);
create policy "auth update match" on public.matches for update to authenticated using (true);
create policy "read players" on public.players for select using (true);
create policy "own player update" on public.players for update to authenticated using (user_id = auth.uid());
create policy "read crowd" on public.crowd_events for select using (true);
create policy "read results" on public.results for select using (true);
create policy "auth insert results" on public.results for insert to authenticated with check (true);

grant execute on function public.join_match(text, text) to authenticated;
grant execute on function public.request_crowd_event(text, int) to authenticated;
grant execute on function public.active_match() to anon, authenticated;

alter publication supabase_realtime add table public.matches, public.players, public.crowd_events;
