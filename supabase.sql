-- FirmaPro Legal: base de datos y permisos.
-- Copia todo este archivo, pégalo en Supabase > SQL Editor > New query y oprime Run.

-- Datos del abogado (Mis datos)
create table if not exists perfiles (
  id uuid primary key default auth.uid() references auth.users on delete cascade,
  datos jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Clientes, asuntos y libros azules: cada renglón pertenece a un abogado (owner)
create table if not exists clientes (
  id text primary key,
  owner uuid not null default auth.uid() references auth.users on delete cascade,
  datos jsonb not null,
  updated_at timestamptz not null default now()
);
create table if not exists asuntos (
  id text primary key,
  owner uuid not null default auth.uid() references auth.users on delete cascade,
  datos jsonb not null,
  updated_at timestamptz not null default now()
);
create table if not exists libros (
  id text primary key,
  owner uuid not null default auth.uid() references auth.users on delete cascade,
  datos jsonb not null,
  updated_at timestamptz not null default now()
);

-- Quién puede consultar cada libro azul (el correo del cliente)
create table if not exists accesos (
  id bigint generated always as identity primary key,
  owner uuid not null default auth.uid() references auth.users on delete cascade,
  libro_id text not null references libros(id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now(),
  unique (libro_id, email)
);

alter table perfiles enable row level security;
alter table clientes enable row level security;
alter table asuntos  enable row level security;
alter table libros   enable row level security;
alter table accesos  enable row level security;

-- El abogado solo ve y cambia lo suyo
create policy "perfil propio" on perfiles for all using (id = auth.uid()) with check (id = auth.uid());
create policy "clientes del abogado" on clientes for all using (owner = auth.uid()) with check (owner = auth.uid());
create policy "asuntos del abogado" on asuntos for all using (owner = auth.uid()) with check (owner = auth.uid());
create policy "libros del abogado" on libros for all using (owner = auth.uid()) with check (owner = auth.uid());


-- El cliente solo puede LEER el libro azul que se le compartió, nada más
create policy "cliente ve su acceso" on accesos for select
  using (lower(email) = lower(auth.jwt() ->> 'email'));


-- Fecha de última actualización automática
create or replace function tocar() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger t_perfiles before update on perfiles for each row execute function tocar();
create trigger t_clientes before update on clientes for each row execute function tocar();
create trigger t_asuntos  before update on asuntos  for each row execute function tocar();
create trigger t_libros   before update on libros   for each row execute function tocar();

-- Avisos del boletín: la revisión diaria (10:00 a.m.) anota aquí cuando un asunto aparece
create table if not exists avisos (
  id bigint generated always as identity primary key,
  owner uuid not null references auth.users on delete cascade,
  asunto_id text not null references asuntos(id) on delete cascade,
  dia date not null default (now() at time zone 'America/Mexico_City')::date,
  url text,
  fragmento text,
  visto boolean not null default false,
  created_at timestamptz not null default now(),
  unique (asunto_id, dia)
);
alter table avisos enable row level security;
create policy "avisos del abogado" on avisos for all using (owner = auth.uid()) with check (owner = auth.uid());

-- Permisos para que la app pueda usar las tablas (la seguridad por renglón de arriba sigue aplicando)
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on perfiles, clientes, asuntos, libros, accesos, avisos to authenticated, service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;

-- Parche: evita que las reglas de libros y accesos se consulten en círculo
create or replace function public.es_mi_libro(p text) returns boolean
  language sql stable security definer set search_path = public as
  $$ select exists (select 1 from libros where id = p and owner = auth.uid()) $$;
create or replace function public.libro_compartido(p text) returns boolean
  language sql stable security definer set search_path = public as
  $$ select exists (select 1 from accesos where libro_id = p and lower(email) = lower(auth.jwt() ->> 'email')) $$;
revoke execute on function public.es_mi_libro(text), public.libro_compartido(text) from public, anon;
grant execute on function public.es_mi_libro(text), public.libro_compartido(text) to authenticated;

drop policy if exists "accesos del abogado" on accesos;
create policy "accesos del abogado" on accesos for all using (owner = auth.uid())
  with check (owner = auth.uid() and public.es_mi_libro(libro_id));
drop policy if exists "cliente lee su libro azul" on libros;
create policy "cliente lee su libro azul" on libros for select using (public.libro_compartido(id));
