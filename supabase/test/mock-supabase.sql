-- Imitación mínima de Supabase para probar schema.sql en un Postgres normal.
create extension if not exists pgcrypto;
create schema if not exists extensions;
do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
end $$;
alter extension pgcrypto set schema extensions;
create schema if not exists auth;
create table auth.users (id uuid primary key, is_anonymous boolean default true);
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('test.uid', true), '')::uuid $$;
grant usage on schema auth, extensions to anon, authenticated;
grant execute on all functions in schema auth, extensions to anon, authenticated;
create schema if not exists storage;
create table storage.buckets (id text primary key, name text, public boolean);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
create or replace function storage.foldername(name text) returns text[] language sql immutable as $$
  select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'),1)-1] $$;
alter table storage.objects enable row level security;
grant usage on schema storage, public to anon, authenticated;
grant select, insert, update, delete on storage.objects to authenticated;
