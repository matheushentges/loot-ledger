-- Crédito de rotas importadas de outros sites (com autorização). Só o servidor grava; sem grant para usuários.
alter table public.routes add column source_name text check (char_length(source_name) <= 60);
alter table public.routes add column source_url text check (source_url ~ '^https://');
create index routes_source_name_idx on public.routes (source_name) where source_name is not null;
