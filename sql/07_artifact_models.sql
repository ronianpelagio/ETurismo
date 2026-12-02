-- =============================================================================
-- ETurismo — 07 Artifact 3D Models
-- Adds a public GLB model URL. Run after 06_cover_photo.sql.
-- Idempotent — safe to re-run on an existing database without data loss.
-- =============================================================================

alter table public.artifacts
  add column if not exists model_url text;

comment on column public.artifacts.model_url is
  'Public URL of the artifact 3D model (GLB) stored in Cloudflare R2.';

do $$ begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'artifact_images_admin_update'
  ) then
    create policy "artifact_images_admin_update"
      on storage.objects for update
      using (
        bucket_id = 'artifact-images'
        and exists (select 1 from public.users where id = auth.uid() and role = 'admin')
      )
      with check (
        bucket_id = 'artifact-images'
        and exists (select 1 from public.users where id = auth.uid() and role = 'admin')
      );
  end if;
end $$;
