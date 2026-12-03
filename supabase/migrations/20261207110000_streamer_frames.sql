-- Último frame da live (para mostrar quem está offline) e avatar do canal.
-- Só o servidor grava, com a chave secreta: os grants de insert/update de usuários são por coluna e não incluem estas.
alter table public.streamers
  add column last_frame_at timestamptz,
  add column avatar_url text check (avatar_url is null or avatar_url ~ '^https://');

-- Bucket público de leitura; sem policies de escrita para anon/authenticated (só a chave secreta grava).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('streamer-frames', 'streamer-frames', true, 1048576, array['image/jpeg', 'image/webp', 'image/png'])
on conflict (id) do nothing;
