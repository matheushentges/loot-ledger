-- O admin agora é só o dono (public.is_owner(), pelo ID do Discord). A marca antiga não é mais usada.
alter table public.profiles drop column is_admin;
