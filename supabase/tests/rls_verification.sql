-- Stillmind Phase 6: Direct RLS & Storage Policy Verification Suite
-- Run against a Supabase database after applying 001_initial_schema.sql and 002_storage_policies.sql.
-- Wrapped in BEGIN / ROLLBACK so it leaves no test rows behind.

begin;

do $$
declare
  owner_id uuid := '11111111-1111-1111-1111-111111111111';
  collab_id uuid := '22222222-2222-2222-2222-222222222222';
  viewer_id uuid := '33333333-3333-3333-3333-333333333333';
  outsider_id uuid := '44444444-4444-4444-4444-444444444444';

  private_journal_id uuid := 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  shared_journal_id uuid := 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
  shared_day_id uuid := 'cccccccc-cccc-cccc-cccc-cccccccccccc';
  cnt integer;
begin
  -- Seed auth.users & profiles as superuser/postgres
  insert into auth.users (id, email) values
    (owner_id, 'owner@stillmind.test'),
    (collab_id, 'collab@stillmind.test'),
    (viewer_id, 'viewer@stillmind.test'),
    (outsider_id, 'outsider@stillmind.test')
  on conflict (id) do nothing;

  insert into public.journals (id, owner_id, title, privacy) values
    (private_journal_id, owner_id, 'Owner Personal Journal', 'private'),
    (shared_journal_id, owner_id, 'Shared Daily Life', 'shared');

  insert into public.journal_members (journal_id, user_id, role) values
    (private_journal_id, owner_id, 'owner'),
    (shared_journal_id, owner_id, 'owner'),
    (shared_journal_id, collab_id, 'collaborator'),
    (shared_journal_id, viewer_id, 'viewer');

  insert into public.journal_days (id, journal_id, day_number, title) values
    (shared_day_id, shared_journal_id, 1, 'Day 01');

  insert into public.entries (journal_id, day_id, author_id, type, title, body) values
    (shared_journal_id, shared_day_id, owner_id, 'note', 'Shared Note', 'Hello');

  -- 1. Test Outsider cannot see any journal
  perform set_config('request.jwt.claims', json_build_object('sub', outsider_id, 'role', 'authenticated')::text, true);
  set local role authenticated;

  select count(*) into cnt from public.journals;
  assert cnt = 0, 'Outsider must see 0 journals';

  select count(*) into cnt from public.entries;
  assert cnt = 0, 'Outsider must see 0 entries';

  -- 2. Test Collaborator sees ONLY shared journal, NEVER private journal
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', collab_id, 'role', 'authenticated')::text, true);
  set local role authenticated;

  select count(*) into cnt from public.journals where id = private_journal_id;
  assert cnt = 0, 'Collaborator must NEVER see owner private journal';

  select count(*) into cnt from public.journals where id = shared_journal_id;
  assert cnt = 1, 'Collaborator must see shared journal';

  -- Collaborator can insert their own note in shared journal
  insert into public.entries (journal_id, day_id, author_id, type, title, body)
  values (shared_journal_id, shared_day_id, collab_id, 'note', 'Collab Note', 'Added by collaborator');

  -- 3. Test Viewer can read shared journal, cannot see private journal, cannot insert
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', viewer_id, 'role', 'authenticated')::text, true);
  set local role authenticated;

  select count(*) into cnt from public.journals where id = private_journal_id;
  assert cnt = 0, 'Viewer must NEVER see owner private journal';

  select count(*) into cnt from public.entries where journal_id = shared_journal_id;
  assert cnt = 2, 'Viewer must read shared journal entries';

  begin
    insert into public.entries (journal_id, day_id, author_id, type, title, body)
    values (shared_journal_id, shared_day_id, viewer_id, 'note', 'Illegal', 'Should fail');
    raise exception 'Viewer insert should have been blocked by RLS';
  exception when insufficient_privilege then
    null; -- Expected
  end;

  reset role;
  raise notice 'All Stillmind RLS assertions passed.';
end $$;

rollback;
