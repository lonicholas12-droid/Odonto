-- Repaso: esquema de Supabase (fase 1a)
-- Ejecutar una vez en el SQL Editor del proyecto. Antes, activar el inicio de sesión anónimo:
-- Authentication → Sign In / Providers → "Allow anonymous sign-ins".
--
-- Modelo:
--   · Cada dispositivo inicia sesión de forma anónima (auth.users con is_anonymous).
--   · Un dispositivo entra en una CLASE con el código de clase y obtiene un PERFIL (la persona).
--   · Otros dispositivos de la misma persona se VINCULAN a ese perfil con un QR (token de 10 min)
--     o con la clave de recuperación.
--   · El contenido (asignaturas, imágenes, pódcasts) solo lo leen los miembros de la clase.
--   · El progreso de cada perfil solo lo leen y escriben sus propios dispositivos.

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------- tablas
create table if not exists public.clases (
  id            uuid primary key default gen_random_uuid(),
  nombre        text not null,
  codigo_hash   text not null,
  creada        timestamptz not null default now()
);

create table if not exists public.perfiles (
  id              uuid primary key default gen_random_uuid(),
  clase_id        uuid not null references public.clases(id) on delete cascade,
  nombre          text not null default '',
  rol             text not null default 'miembro' check (rol in ('miembro','admin')),
  recuperacion_hash text,
  creado          timestamptz not null default now()
);

create table if not exists public.dispositivos (
  auth_uid    uuid primary key references auth.users(id) on delete cascade,
  perfil_id   uuid not null references public.perfiles(id) on delete cascade,
  descripcion text not null default '',
  creado      timestamptz not null default now(),
  visto       timestamptz not null default now()
);

create table if not exists public.emparejamientos (
  token      text primary key,
  perfil_id  uuid not null references public.perfiles(id) on delete cascade,
  caduca     timestamptz not null
);

create table if not exists public.intentos (
  auth_uid  uuid primary key,
  n         int not null default 0,
  desde     timestamptz not null default now()
);

-- Contenido de cada asignatura: el paquete completo (fichas, banco, teoría…) en «datos».
-- «examen» y «formato_examen» van aparte para que los administradores los editen sin tocar el paquete.
create table if not exists public.asignaturas (
  clase_id        uuid not null references public.clases(id) on delete cascade,
  id              text not null,
  orden           int not null default 0,
  resumen         jsonb not null,          -- {nombre, corto, color, vacia?}
  examen          jsonb not null,          -- {fecha, hora, provisional}
  formato_examen  jsonb,                   -- {preguntas, minutos, acierto, fallo, reserva} o null
  datos           jsonb,                   -- el paquete; null = «próximamente»
  version         int not null default 1,
  actualizada     timestamptz not null default now(),
  primary key (clase_id, id)
);

-- Progreso por perfil y asignatura (id '_ajustes' para preferencias de la persona).
create table if not exists public.progreso (
  perfil_id      uuid not null references public.perfiles(id) on delete cascade,
  asignatura_id  text not null,
  datos          jsonb not null,
  t              bigint not null default 0,
  actualizado    timestamptz not null default now(),
  primary key (perfil_id, asignatura_id)
);

-- ---------------------------------------------------------------- ayudantes
create or replace function public.mi_perfil() returns uuid
language sql stable security definer set search_path = public as $$
  select perfil_id from public.dispositivos where auth_uid = auth.uid()
$$;

create or replace function public.mi_clase() returns uuid
language sql stable security definer set search_path = public as $$
  select p.clase_id from public.dispositivos d join public.perfiles p on p.id = d.perfil_id
  where d.auth_uid = auth.uid()
$$;

create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select p.rol = 'admin' from public.dispositivos d join public.perfiles p on p.id = d.perfil_id
                   where d.auth_uid = auth.uid()), false)
$$;

-- Frena a quien prueba códigos o claves a ciegas: como mucho 10 intentos fallidos por hora y dispositivo.
create or replace function public._limite() returns void
language plpgsql security definer set search_path = public as $$
declare r public.intentos;
begin
  select * into r from public.intentos where auth_uid = auth.uid();
  if found and r.desde > now() - interval '1 hour' and r.n >= 10 then
    raise exception 'Demasiados intentos. Espera una hora.' using errcode = 'P0001';
  end if;
end $$;

create or replace function public._fallo() returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into public.intentos(auth_uid, n, desde) values (auth.uid(), 1, now())
  on conflict (auth_uid) do update
    set n = case when intentos.desde < now() - interval '1 hour' then 1 else intentos.n + 1 end,
        desde = case when intentos.desde < now() - interval '1 hour' then now() else intentos.desde end;
end $$;

create or replace function public._aleatorio(n int) returns text
language sql volatile set search_path = public, extensions as $$
  -- sin 0/O/1/I/L para que se pueda dictar y copiar a mano
  select string_agg(substr('23456789ABCDEFGHJKMNPQRSTUVWXYZ', 1 + (get_byte(b, i) % 31), 1), '')
  from (select extensions.gen_random_bytes(n) b) x, generate_series(0, n - 1) i
$$;

-- ---------------------------------------------------------------- funciones de la app
-- Crear una clase nueva (la persona que la crea queda como administradora).
create or replace function public.crear_clase(p_nombre text, p_codigo text, p_mi_nombre text default '')
returns uuid language plpgsql security definer set search_path = public, extensions as $$
declare c uuid; p uuid;
begin
  if auth.uid() is null then raise exception 'Sin sesión'; end if;
  if public.mi_perfil() is not null then raise exception 'Este dispositivo ya está en una clase'; end if;
  if length(coalesce(p_codigo,'')) < 8 then raise exception 'El código de clase debe tener al menos 8 caracteres'; end if;
  insert into public.clases(nombre, codigo_hash) values (p_nombre, crypt(lower(trim(p_codigo)), gen_salt('bf'))) returning id into c;
  insert into public.perfiles(clase_id, nombre, rol) values (c, coalesce(p_mi_nombre,''), 'admin') returning id into p;
  insert into public.dispositivos(auth_uid, perfil_id) values (auth.uid(), p);
  return c;
end $$;

-- Entrar en una clase con su código. Crea el perfil de la persona y le asigna este dispositivo.
-- Devuelve el id del perfil, o null si el código es incorrecto.
create or replace function public.unirse_clase(p_codigo text, p_nombre text default '')
returns uuid language plpgsql security definer set search_path = public, extensions as $$
declare c uuid; p uuid;
begin
  if auth.uid() is null then raise exception 'Sin sesión'; end if;
  if public.mi_perfil() is not null then raise exception 'Este dispositivo ya está en una clase'; end if;
  perform public._limite();
  select id into c from public.clases where codigo_hash = crypt(lower(trim(p_codigo)), codigo_hash) limit 1;
  -- Un código incorrecto devuelve null en vez de lanzar un error: un error desharía también el
  -- registro del intento fallido y el límite de intentos no funcionaría.
  if c is null then perform public._fallo(); return null; end if;
  insert into public.perfiles(clase_id, nombre) values (c, coalesce(p_nombre,'')) returning id into p;
  insert into public.dispositivos(auth_uid, perfil_id) values (auth.uid(), p);
  return p;
end $$;

-- Dispositivo A: crea un token de vinculación de 10 minutos para mostrarlo como QR.
create or replace function public.crear_emparejamiento()
returns text language plpgsql security definer set search_path = public as $$
declare p uuid := public.mi_perfil(); t text;
begin
  if p is null then raise exception 'Este dispositivo no está en ninguna clase'; end if;
  delete from public.emparejamientos where caduca < now() or perfil_id = p;
  t := public._aleatorio(8);
  insert into public.emparejamientos(token, perfil_id, caduca) values (t, p, now() + interval '10 minutes');
  return t;
end $$;

-- Dispositivo B: lee el QR y se une al perfil de A. Si B ya tenía un perfil propio, lo deja.
-- Devuelve el id del perfil, o null si el token ha caducado o no es válido.
create or replace function public.vincular(p_token text)
returns uuid language plpgsql security definer set search_path = public as $$
declare e public.emparejamientos;
begin
  if auth.uid() is null then raise exception 'Sin sesión'; end if;
  perform public._limite();
  select * into e from public.emparejamientos where token = upper(trim(p_token)) and caduca > now();
  if not found then perform public._fallo(); return null; end if;  -- caducado o no válido
  delete from public.emparejamientos where token = e.token;
  insert into public.dispositivos(auth_uid, perfil_id) values (auth.uid(), e.perfil_id)
  on conflict (auth_uid) do update set perfil_id = excluded.perfil_id, visto = now();
  return e.perfil_id;
end $$;

-- Genera (o sustituye) la clave de recuperación: «XXXXXXXX-…». Se muestra una sola vez.
create or replace function public.nueva_clave_recuperacion()
returns text language plpgsql security definer set search_path = public, extensions as $$
declare p uuid := public.mi_perfil(); s text;
begin
  if p is null then raise exception 'Este dispositivo no está en ninguna clase'; end if;
  s := public._aleatorio(20);
  update public.perfiles set recuperacion_hash = crypt(s, gen_salt('bf')) where id = p;
  return replace(p::text, '-', '') || '-' || s;
end $$;

-- Recuperar el perfil en un dispositivo nuevo con la clave guardada. Devuelve null si la clave es incorrecta.
create or replace function public.recuperar(p_clave text)
returns uuid language plpgsql security definer set search_path = public, extensions as $$
declare raw text := upper(regexp_replace(coalesce(p_clave,''), '\s', '', 'g'));
        pid uuid; s text; h text;
begin
  if auth.uid() is null then raise exception 'Sin sesión'; end if;
  perform public._limite();
  begin
    pid := (lower(split_part(raw, '-', 1)))::uuid;
  exception when others then pid := null; end;
  s := split_part(raw, '-', 2);
  select recuperacion_hash into h from public.perfiles where id = pid;
  if h is null or h <> crypt(s, h) then perform public._fallo(); return null; end if;  -- clave incorrecta
  insert into public.dispositivos(auth_uid, perfil_id) values (auth.uid(), pid)
  on conflict (auth_uid) do update set perfil_id = excluded.perfil_id, visto = now();
  return pid;
end $$;

-- Datos de mi perfil para la app.
create or replace function public.yo()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object('perfil', p.id, 'nombre', p.nombre, 'rol', p.rol, 'clase', c.id, 'clase_nombre', c.nombre,
    'tiene_clave', p.recuperacion_hash is not null,
    'dispositivos', (select count(*) from public.dispositivos where perfil_id = p.id))
  from public.dispositivos d join public.perfiles p on p.id = d.perfil_id join public.clases c on c.id = p.clase_id
  where d.auth_uid = auth.uid()
$$;

create or replace function public.cambiar_nombre(p_nombre text)
returns void language sql security definer set search_path = public as $$
  update public.perfiles set nombre = coalesce(p_nombre,'') where id = public.mi_perfil()
$$;

-- Salir de la clase en este dispositivo (no borra el perfil ni el progreso).
create or replace function public.desvincular()
returns void language sql security definer set search_path = public as $$
  delete from public.dispositivos where auth_uid = auth.uid()
$$;

-- ---- administración
create or replace function public.cambiar_codigo_clase(p_codigo text)
returns void language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.es_admin() then raise exception 'Solo para administradores'; end if;
  if length(coalesce(p_codigo,'')) < 8 then raise exception 'El código de clase debe tener al menos 8 caracteres'; end if;
  update public.clases set codigo_hash = crypt(lower(trim(p_codigo)), gen_salt('bf')) where id = public.mi_clase();
end $$;

create or replace function public.miembros()
returns table(perfil uuid, nombre text, rol text, dispositivos bigint, creado timestamptz)
language sql stable security definer set search_path = public as $$
  select p.id, p.nombre, p.rol, (select count(*) from public.dispositivos d where d.perfil_id = p.id), p.creado
  from public.perfiles p where p.clase_id = public.mi_clase() and public.es_admin()
  order by p.creado
$$;

create or replace function public.poner_rol(p_perfil uuid, p_rol text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.es_admin() then raise exception 'Solo para administradores'; end if;
  if p_rol not in ('miembro','admin') then raise exception 'Rol no válido'; end if;
  if p_perfil = public.mi_perfil() and p_rol <> 'admin'
     and (select count(*) from public.perfiles where clase_id = public.mi_clase() and rol = 'admin') <= 1 then
    raise exception 'La clase necesita al menos un administrador';
  end if;
  update public.perfiles set rol = p_rol where id = p_perfil and clase_id = public.mi_clase();
end $$;

-- ---------------------------------------------------------------- seguridad (RLS)
alter table public.clases          enable row level security;
alter table public.perfiles        enable row level security;
alter table public.dispositivos    enable row level security;
alter table public.emparejamientos enable row level security;
alter table public.intentos        enable row level security;
alter table public.asignaturas     enable row level security;
alter table public.progreso        enable row level security;
-- clases, perfiles, dispositivos, emparejamientos e intentos: sin políticas = solo vía las funciones de arriba.

drop policy if exists asig_leer on public.asignaturas;
create policy asig_leer on public.asignaturas for select to authenticated
  using (clase_id = public.mi_clase());
drop policy if exists asig_crear on public.asignaturas;
create policy asig_crear on public.asignaturas for insert to authenticated
  with check (clase_id = public.mi_clase() and public.es_admin());
drop policy if exists asig_editar on public.asignaturas;
create policy asig_editar on public.asignaturas for update to authenticated
  using (clase_id = public.mi_clase() and public.es_admin())
  with check (clase_id = public.mi_clase() and public.es_admin());
drop policy if exists asig_borrar on public.asignaturas;
create policy asig_borrar on public.asignaturas for delete to authenticated
  using (clase_id = public.mi_clase() and public.es_admin());

drop policy if exists prog_todo on public.progreso;
create policy prog_todo on public.progreso for all to authenticated
  using (perfil_id = public.mi_perfil())
  with check (perfil_id = public.mi_perfil());

revoke all on public.clases, public.perfiles, public.dispositivos, public.emparejamientos, public.intentos from anon, authenticated;
grant select, insert, update, delete on public.asignaturas, public.progreso to authenticated;
revoke execute on function public._limite(), public._fallo(), public._aleatorio(int) from public, anon, authenticated;

-- ---------------------------------------------------------------- almacenamiento (imágenes y pódcasts)
-- Ruta de cada archivo: <clase_id>/<asignatura>/img/<nombre>.jpg  o  <clase_id>/<asignatura>/pod/<id>.mp4
insert into storage.buckets (id, name, public) values ('contenido', 'contenido', false)
on conflict (id) do nothing;

drop policy if exists cont_leer on storage.objects;
create policy cont_leer on storage.objects for select to authenticated
  using (bucket_id = 'contenido' and (storage.foldername(name))[1] = public.mi_clase()::text);
drop policy if exists cont_subir on storage.objects;
create policy cont_subir on storage.objects for insert to authenticated
  with check (bucket_id = 'contenido' and (storage.foldername(name))[1] = public.mi_clase()::text and public.es_admin());
drop policy if exists cont_cambiar on storage.objects;
create policy cont_cambiar on storage.objects for update to authenticated
  using (bucket_id = 'contenido' and (storage.foldername(name))[1] = public.mi_clase()::text and public.es_admin());
drop policy if exists cont_borrar on storage.objects;
create policy cont_borrar on storage.objects for delete to authenticated
  using (bucket_id = 'contenido' and (storage.foldername(name))[1] = public.mi_clase()::text and public.es_admin());
