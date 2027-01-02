-- Servidor de Crónicas de Aldrún en Supabase: cuentas sin datos personales, documentos compartidos y canales en directo.
-- Reglas: sin estar en privado.miembros no se lee ni se escribe nada; cada cual escribe solo lo suyo, y la copia de su partida solo la ve esa persona.
-- Se puede pasar más de una vez. Las pruebas están en servidor/prueba.sql y en .github/workflows/red.yml

create schema if not exists privado;
revoke all on schema privado from public, anon;
grant usage on schema privado to authenticated, service_role;

-- ---- Quién puede entrar ----
create table if not exists privado.invitaciones (codigo text primary key check (codigo ~ '^[a-z0-9]{6,16}$'), quedan int not null check (quedan >= 0), caduca timestamptz, nota text);
create table if not exists privado.miembros (id uuid primary key references auth.users (id) on delete cascade, alta timestamptz not null default now(), codigo text);
create table if not exists privado.intentos (quien text not null, t timestamptz not null default now());
create index if not exists intentos_t on privado.intentos (t);
alter table privado.invitaciones enable row level security;
alter table privado.miembros enable row level security;
alter table privado.intentos enable row level security;
revoke all on all tables in schema privado from public, anon, authenticated;

create or replace function privado.es_miembro() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from privado.miembros where id = (select auth.uid())) $$;
revoke all on function privado.es_miembro() from public, anon;
grant execute on function privado.es_miembro() to authenticated;

-- Para que el juego sepa si quien entra con Google ya ha puesto su código. Solo contesta por quien pregunta
create or replace function public.soy_miembro() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from privado.miembros where id = (select auth.uid())) $$;
revoke all on function public.soy_miembro() from public, anon;
grant execute on function public.soy_miembro() to authenticated;

-- Las dos que usa la función «entra»; nadie más puede llamarlas. quien es una huella de la dirección desde la que se pide, nunca la dirección
create or replace function public.entra_reserva(p_codigo text, p_quien text) returns text language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  delete from privado.intentos where t < now() - interval '1 hour';
  if (select count(*) from privado.intentos where quien = p_quien and t > now() - interval '10 minutes') >= 8 or (select count(*) from privado.intentos) >= 300 then return 'espera'; end if;
  insert into privado.intentos (quien) values (p_quien);
  update privado.invitaciones set quedan = quedan - 1 where codigo = p_codigo and quedan > 0 and (caduca is null or caduca > now());
  get diagnostics n = row_count; if n = 1 then return 'bien'; end if;
  return case when exists (select 1 from privado.invitaciones where codigo = p_codigo) then 'llena' else 'mal' end;
end $$;
create or replace function public.entra_alta(p_id uuid, p_codigo text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_id is null then update privado.invitaciones set quedan = quedan + 1 where codigo = p_codigo; return; end if; -- no se pudo crear la cuenta: se devuelve el sitio
  insert into privado.miembros (id, codigo) values (p_id, p_codigo) on conflict (id) do nothing;
end $$;
revoke all on function public.entra_reserva(text, text), public.entra_alta(uuid, text) from public, anon, authenticated;
grant execute on function public.entra_reserva(text, text), public.entra_alta(uuid, text) to service_role;

-- ---- Los documentos: las fichas de la arena con sus combates grabados, los puestos del mercado y la copia de cada partida ----
create sequence if not exists privado.version;
create table if not exists public.docs (
  ruta text primary key check (length(ruta) <= 120),
  col text generated always as (regexp_replace(ruta, '/[^/]+$', '')) stored,
  dueno uuid not null default auth.uid() references auth.users (id) on delete cascade,
  d jsonb check (d is null or (jsonb_typeof(d) = 'object' and octet_length(d::text) <= 400000)),
  v bigint not null default 0,
  act timestamptz not null default now()
);
create index if not exists docs_col on public.docs (col, act);
create index if not exists docs_dueno on public.docs (dueno);

create or replace function privado.sella() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.v := nextval('privado.version'); new.act := clock_timestamp(); if tg_op = 'UPDATE' then new.ruta := old.ruta; new.dueno := old.dueno; else new.dueno := coalesce(auth.uid(), new.dueno); end if;
  if length(new.d::text) > 60000 and new.ruta !~ '^data/' then raise exception 'demasiado grande' using errcode = '22023'; end if; return new;
end $$;
revoke all on function privado.sella() from public, anon, authenticated;
drop trigger if exists sella on public.docs;
create trigger sella before insert or update on public.docs for each row execute function privado.sella();

create or replace function privado.es_mia(p text) returns boolean language sql stable set search_path = '' as
$$ select p ~ ('^(arena/' || (select auth.uid()) || '(/luchas/[0-9]{1,3})?|mercado/' || (select auth.uid()) || '|data/users/' || (select auth.uid()) || '/save)$') $$;
revoke all on function privado.es_mia(text) from public, anon;
grant execute on function privado.es_mia(text) to authenticated;

alter table public.docs enable row level security;
revoke all on public.docs from public, anon, authenticated;
grant select, insert (ruta, d), update (ruta, d) on public.docs to authenticated;
drop policy if exists leer on public.docs;
drop policy if exists crear on public.docs;
drop policy if exists cambiar on public.docs;
create policy leer on public.docs for select to authenticated using ((select privado.es_miembro()) and (ruta !~ '^data/' or dueno = (select auth.uid())));
create policy crear on public.docs for insert to authenticated with check ((select privado.es_miembro()) and privado.es_mia(ruta));
create policy cambiar on public.docs for update to authenticated using ((select privado.es_miembro()) and privado.es_mia(ruta)) with check ((select privado.es_miembro()) and privado.es_mia(ruta));

-- ---- Los canales en directo: la plaza, las mesas y los mapas. Solo mensajes, y solo entre miembros ----
create or replace function privado.canal_vale(p text) returns boolean language sql immutable set search_path = '' as
$$ select p ~ '^(plaza|mesa:[a-z0-9]{4}|mapa:[0-9]{1,2}(\.[0-9]{1,2}){2})$' $$;
revoke all on function privado.canal_vale(text) from public, anon;
grant execute on function privado.canal_vale(text) to authenticated;
drop policy if exists "aldrun oye" on realtime.messages;
drop policy if exists "aldrun habla" on realtime.messages;
create policy "aldrun oye" on realtime.messages for select to authenticated using (extension = 'broadcast' and privado.canal_vale((select realtime.topic())) and (select privado.es_miembro()));
create policy "aldrun habla" on realtime.messages for insert to authenticated with check (extension = 'broadcast' and privado.canal_vale((select realtime.topic())) and (select privado.es_miembro()));
