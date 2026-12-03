-- Streamers parceiros (aba /streamers): leitura pública; só admin cadastra/edita/remove.
create table public.streamers (
  id bigint generated always as identity primary key,
  name text not null check (char_length(trim(name)) between 2 and 40),
  twitch_login text check (twitch_login is null or twitch_login ~ '^[A-Za-z0-9_]{3,25}$'),
  kick_slug text check (kick_slug is null or kick_slug ~ '^[A-Za-z0-9_-]{3,25}$'),
  featured boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint streamers_has_channel check (twitch_login is not null or kick_slug is not null)
);

create unique index streamers_twitch_key on public.streamers (lower(twitch_login)) where twitch_login is not null;
create unique index streamers_kick_key on public.streamers (lower(kick_slug)) where kick_slug is not null;

alter table public.streamers enable row level security;

create policy "streamers: leitura pública" on public.streamers
  for select to anon, authenticated using (true);

create policy "streamers: admin gerencia" on public.streamers
  for all to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_admin))
  with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_admin));

revoke all on public.streamers from anon, authenticated;
grant select on public.streamers to anon, authenticated;
grant insert (name, twitch_login, kick_slug, featured, sort_order),
      update (name, twitch_login, kick_slug, featured, sort_order),
      delete on public.streamers to authenticated;
