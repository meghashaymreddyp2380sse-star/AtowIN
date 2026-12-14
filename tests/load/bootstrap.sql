-- Disposable PostgreSQL only. Supply platform objects referenced by the schema.
create role anon;
create role authenticated;
create schema auth;
create schema storage;
create schema extensions;
create table auth.users(id uuid primary key,raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as $$select '00000000-0000-4000-8000-000000000001'::uuid$$;
create table storage.buckets(id text primary key,name text,public boolean);
create table storage.objects(bucket_id text,name text);
create function storage.foldername(text) returns text[] language sql immutable as $$select string_to_array($1,'/')$$;
grant usage on schema auth,extensions to authenticated;
