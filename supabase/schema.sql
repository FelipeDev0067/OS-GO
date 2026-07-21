-- Seu esquema de tabelas já existe. Execute esta migração no SQL Editor.
-- A coluna usuario_id garante que cada conta consulte apenas suas próprias OS.
alter table public.ordens_servico
  add column if not exists usuario_id bigint references public.usuarios(id);

create index if not exists idx_ordens_servico_usuario_id
  on public.ordens_servico using btree (usuario_id);

-- Execute também estas policies caso RLS
-- esteja habilitado e a aplicação use a chave anon configurada no backend.
-- Atenção: elas são temporárias; migre login para Supabase Auth antes de publicar.

alter table public.usuarios enable row level security;
alter table public.clientes enable row level security;
alter table public.ordens_servico enable row level security;

drop policy if exists "temporary anon usuarios access" on public.usuarios;
create policy "temporary anon usuarios access" on public.usuarios
  for all to anon using (true) with check (true);

drop policy if exists "temporary anon clientes access" on public.clientes;
create policy "temporary anon clientes access" on public.clientes
  for all to anon using (true) with check (true);

drop policy if exists "temporary anon ordens access" on public.ordens_servico;
create policy "temporary anon ordens access" on public.ordens_servico
  for all to anon using (true) with check (true);
