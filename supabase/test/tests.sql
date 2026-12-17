-- Pruebas de schema.sql. Cada dispositivo es un auth.uid distinto (test.uid).
\set QUIET on
\pset tuples_only on
\o /dev/null
create or replace function public.t_err(q text, pat text) returns void language plpgsql as $$
begin
  begin execute q; exception when others then
    if sqlerrm !~* pat then raise exception 'FALLO: «%» dio «%», se esperaba /%/', q, sqlerrm, pat; end if;
    return;
  end;
  raise exception 'FALLO: «%» debía fallar (/%/)', q, pat;
end $$;
create or replace function public.t_eq(got anyelement, want anyelement, what text) returns void language plpgsql as $$
begin if got is distinct from want then raise exception 'FALLO: % = %, se esperaba %', what, got, want; end if;
raise notice 'ok  %', what; end $$;
grant execute on function public.t_err(text,text), public.t_eq(anyelement,anyelement,text) to authenticated;

insert into auth.users(id) values
 ('00000000-0000-0000-0000-00000000000a'),('00000000-0000-0000-0000-00000000000b'),
 ('00000000-0000-0000-0000-00000000000c'),('00000000-0000-0000-0000-00000000000d'),
 ('00000000-0000-0000-0000-00000000000e'),('00000000-0000-0000-0000-00000000000f');
create table public.t_vars(k text primary key, v text);
grant all on public.t_vars to authenticated;

set role authenticated;

-- A crea la clase y queda de administradora
select set_config('test.uid','00000000-0000-0000-0000-00000000000a',false);
select t_err($$select crear_clase('x','corto')$$, 'al menos 8');
select crear_clase('5º Odontología', 'Muela-Del-Juicio-2026', 'Nico') is not null as creada \gset
select t_eq((yo()->>'rol'), 'admin', 'A es admin');
select t_err($$select unirse_clase('Muela-Del-Juicio-2026')$$, 'ya está en una clase');
insert into asignaturas(clase_id,id,resumen,examen,datos) values (mi_clase(),'odp','{"nombre":"ODP 4"}','{"fecha":"2027-01-15"}','{"fc":[]}');
insert into t_vars values ('clase', mi_clase()::text);
insert into progreso(perfil_id, asignatura_id, datos, t) values (mi_perfil(), 'odp', '{"c":{"f-far0":{"n":3}}}', 1);

-- B entra con el código (con espacios y mayúsculas distintas)
select set_config('test.uid','00000000-0000-0000-0000-00000000000b',false);
select t_eq(unirse_clase('codigo-falso-123'), null::uuid, 'código falso devuelve null');
select unirse_clase('  muela-del-juicio-2026 ', 'Ana') is not null as unida \gset
select t_eq((yo()->>'rol'), 'miembro', 'B es miembro');
select t_eq((select count(*) from asignaturas)::int, 1, 'B ve el contenido de la clase');
select t_err($$insert into asignaturas(clase_id,id,resumen,examen) values (mi_clase(),'x','{}','{}')$$, 'row-level security');
select t_eq((select count(*) from progreso)::int, 0, 'B no ve el progreso de A');
select t_err($$insert into progreso(perfil_id, asignatura_id, datos) select perfil_id,'odp','{}' from dispositivos limit 1$$, 'permission denied');
select t_eq((select count(*) from miembros())::int, 0, 'un miembro no ve la lista de miembros');
select t_err($$select cambiar_codigo_clase('otro-codigo-largo')$$, 'administradores');

-- C, de fuera, no ve nada
select set_config('test.uid','00000000-0000-0000-0000-00000000000c',false);
select t_eq((select count(*) from asignaturas)::int, 0, 'C (sin clase) no ve contenido');
select t_eq(yo()::text, null::text, 'C no tiene perfil');
select t_err($$select crear_emparejamiento()$$, 'ninguna clase');

-- A muestra un QR y D lo lee: D pasa a ser otro dispositivo de A
select set_config('test.uid','00000000-0000-0000-0000-00000000000a',false);
insert into t_vars select 'token', crear_emparejamiento();
select set_config('test.uid','00000000-0000-0000-0000-00000000000d',false);
select vincular((select lower(v) from t_vars where k='token')) is not null as vinculado \gset
select t_eq((select count(*) from progreso)::int, 1, 'D ve el progreso de A');
select t_eq((yo()->>'dispositivos')::int, 2, 'A tiene dos dispositivos');
select t_eq(vincular((select v from t_vars where k='token')), null::uuid, 'el QR solo sirve una vez');

-- Clave de recuperación: E recupera el perfil de A
select set_config('test.uid','00000000-0000-0000-0000-00000000000a',false);
insert into t_vars select 'clave', nueva_clave_recuperacion();
select set_config('test.uid','00000000-0000-0000-0000-00000000000e',false);
select t_eq(recuperar('basura'), null::uuid, 'clave basura devuelve null');
select t_eq(recuperar((select split_part(v,'-',1) from t_vars where k='clave') || '-AAAAAAAAAAAAAAAAAAAA'), null::uuid, 'clave con secreto falso devuelve null');
select recuperar((select lower(v) from t_vars where k='clave')) is not null as recuperado \gset
select t_eq((select count(*) from progreso)::int, 1, 'E ve el progreso de A tras recuperar');

-- Límite de intentos: F falla 10 veces y queda bloqueado
select set_config('test.uid','00000000-0000-0000-0000-00000000000f',false);
select unirse_clase('nope-nope-nope') from generate_series(1,10);
select t_err($$select unirse_clase('Muela-Del-Juicio-2026')$$, 'Demasiados intentos');

-- Almacenamiento
reset role;
insert into storage.objects(bucket_id,name) select 'contenido', v || '/odp/img/a.jpg' from t_vars where k='clase';
insert into storage.objects(bucket_id,name) values ('contenido', '11111111-1111-1111-1111-111111111111/x/img/b.jpg');
set role authenticated;
select set_config('test.uid','00000000-0000-0000-0000-00000000000b',false);
select t_eq((select count(*) from storage.objects)::int, 1, 'B solo ve los archivos de su clase');
select t_err($$insert into storage.objects(bucket_id,name) select 'contenido', mi_clase()::text || '/odp/img/z.jpg'$$, 'row-level security');
select set_config('test.uid','00000000-0000-0000-0000-00000000000c',false);
select t_eq((select count(*) from storage.objects)::int, 0, 'C no ve archivos');

-- Roles: A hace admin a B; el último admin no puede quitarse el rol
select set_config('test.uid','00000000-0000-0000-0000-00000000000a',false);
select t_eq((select count(*) from miembros())::int, 2, 'A ve los 2 miembros');
select poner_rol((select perfil from miembros() where nombre='Ana'), 'admin');
select set_config('test.uid','00000000-0000-0000-0000-00000000000b',false);
select t_eq(es_admin(), true, 'B ahora es admin');
select poner_rol(mi_perfil(), 'miembro');
select set_config('test.uid','00000000-0000-0000-0000-00000000000a',false);
select t_err($$select poner_rol(mi_perfil(), 'miembro')$$, 'al menos un administrador');
select cambiar_codigo_clase('Nuevo-Codigo-2027');
select set_config('test.uid','00000000-0000-0000-0000-00000000000c',false);
select t_eq(unirse_clase('Muela-Del-Juicio-2026'), null::uuid, 'el código viejo ya no sirve');
select unirse_clase('nuevo-codigo-2027') is not null as ok_nuevo \gset
select t_eq((select count(*) from asignaturas)::int, 1, 'C entra con el código nuevo');

-- Las funciones internas no se pueden llamar desde la app
select t_err($$select _aleatorio(8)$$, 'permission denied');
select t_err($$select * from perfiles$$, 'permission denied');
\echo 'TODAS LAS PRUEBAS PASAN'
