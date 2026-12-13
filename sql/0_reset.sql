-- ⚠️ OPTIONAL — ONLY if you want to wipe EON and run 1..5 again on a project that already has it.
-- (Seeing `type "user_role" already exists` from 1_schema.sql means EON is ALREADY installed —
--  you don't need to run anything. Use this file only to start over. It DELETES ALL EON DATA.)
-- Order matters: drop EON's tables first (orders → profiles → auth.users references), THEN the auth users.

-- 1. stop the new-user trigger, then drop every EON table/function/type in one go
drop trigger if exists on_auth_user_created on auth.users;
drop schema if exists public cascade;
create schema public;
grant usage on schema public to postgres, anon, authenticated, service_role;
grant all on schema public to postgres, service_role;
alter default privileges in schema public grant all on tables to postgres, anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to postgres, anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to postgres, anon, authenticated, service_role;

-- 2. storage policies (the media bucket itself is kept; 4_storage reuses it)
drop policy if exists "media upload" on storage.objects;
drop policy if exists "media update" on storage.objects;
drop policy if exists "media delete" on storage.objects;

-- 3. EON-created auth users (seed admin/owners, phone customers, riders) — nothing references them now
delete from auth.users where email like '%@eon-demo.pk' or email like '%@phone.eon.local' or email like '%@riders.eon.local';
