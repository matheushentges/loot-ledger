-- Busca automática dos boostados do RubinOT: às 10:01, 10:06 e 10:16 de Brasília (13:xx UTC; o Brasil não tem horário de verão).
-- A rota /api/cron/boosted é idempotente, então as duas últimas chamadas só agem se a primeira falhar.
-- O segredo fica no Supabase Vault (nome "cron_secret"), com o mesmo valor do CRON_SECRET da Vercel. Sem ele, nada é enviado.
create extension if not exists pg_cron;
create extension if not exists pg_net;

create or replace function private.trigger_boosted_sync()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  secret text;
begin
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'cron_secret' limit 1;
  if secret is null then
    raise warning 'cron_secret ausente no Vault: busca dos boostados não enviada';
    return;
  end if;
  perform net.http_post(
    url := 'https://loot-ledger-mu.vercel.app/api/cron/boosted',
    headers := jsonb_build_object('Authorization', 'Bearer ' || secret, 'Content-Type', 'application/json'),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
end;
$$;

revoke all on function private.trigger_boosted_sync() from public, anon, authenticated;

select cron.schedule('boosted-sync-1001', '1 13 * * *', 'select private.trigger_boosted_sync()');
select cron.schedule('boosted-sync-1006', '6 13 * * *', 'select private.trigger_boosted_sync()');
select cron.schedule('boosted-sync-1016', '16 13 * * *', 'select private.trigger_boosted_sync()');
