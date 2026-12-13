-- =============================================================================
-- ETurismo — User Profile Setup
-- Adds signup profile fields, age validation, and authenticated avatar storage.
-- Idempotent — safe to re-run on an existing database without data loss.
-- =============================================================================

alter table public.users
  add column if not exists country text,
  add column if not exists province text,
  add column if not exists city text,
  add column if not exists barangay text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'users_age_range_check'
      and conrelid = 'public.users'::regclass
  ) then
    alter table public.users
      add constraint users_age_range_check
      check (age is null or age between 1 and 100) not valid;
  end if;
end
$$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'profile-pictures',
  'profile-pictures',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'profile_pictures_public_read'
  ) then
    create policy "profile_pictures_public_read"
      on storage.objects for select
      using (bucket_id = 'profile-pictures');
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'profile_pictures_user_insert'
  ) then
    create policy "profile_pictures_user_insert"
      on storage.objects for insert to authenticated
      with check (
        bucket_id = 'profile-pictures'
        and (storage.foldername(name))[1] = (select auth.uid())::text
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'profile_pictures_user_update'
  ) then
    create policy "profile_pictures_user_update"
      on storage.objects for update to authenticated
      using (
        bucket_id = 'profile-pictures'
        and (storage.foldername(name))[1] = (select auth.uid())::text
      )
      with check (
        bucket_id = 'profile-pictures'
        and (storage.foldername(name))[1] = (select auth.uid())::text
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'profile_pictures_user_delete'
  ) then
    create policy "profile_pictures_user_delete"
      on storage.objects for delete to authenticated
      using (
        bucket_id = 'profile-pictures'
        and (storage.foldername(name))[1] = (select auth.uid())::text
      );
  end if;
end
$$;
