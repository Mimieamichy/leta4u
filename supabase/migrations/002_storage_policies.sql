-- Stillmind Phase 6: Private Storage Bucket & Policies
-- Object path format: {journalId}/{userId}/{fileId}.{ext}

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'journal',
  'journal',
  false,
  26214400, -- 25 MB
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'audio/mp4',
    'audio/x-m4a',
    'audio/aac',
    'audio/mpeg',
    'audio/webm',
    'audio/ogg',
    'audio/wav'
  ]
)
on conflict (id) do update
  set public = false,
      file_size_limit = 26214400;

-- Read: only active members or owner of the journal matching folder[1]
create policy "Authorised journal members can read media"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'journal'
    and (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
    and public.is_journal_member(((storage.foldername(name))[1])::uuid)
  );

-- Insert: only owner or collaborator of the journal matching folder[1], under their own userId folder[2]
create policy "Collaborators and owners can upload media to own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'journal'
    and (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
    and (storage.foldername(name))[2] = auth.uid()::text
    and public.can_contribute_to_journal(((storage.foldername(name))[1])::uuid)
  );

-- Delete: uploader or journal owner
create policy "Uploaders or journal owners can delete media"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'journal'
    and (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
    and (
      (storage.foldername(name))[2] = auth.uid()::text
      or public.is_journal_owner(((storage.foldername(name))[1])::uuid)
    )
  );
