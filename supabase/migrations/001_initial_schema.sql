-- Stillmind Phase 6: Initial Schema, Journal-Level Permissions, and RLS
-- Run in Supabase SQL Editor or via `supabase db push`.

create extension if not exists "pgcrypto";

-- 1. Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  avatar_url text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      split_part(coalesce(new.email, 'Member'), '@', 1)
    ),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Journals
create table if not exists public.journals (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  description text not null default '',
  cover_image text not null default '',
  privacy text not null default 'private' check (privacy in ('private', 'shared')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.journals enable row level security;

-- 3. Journal Members
create table if not exists public.journal_members (
  id uuid primary key default gen_random_uuid(),
  journal_id uuid not null references public.journals (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('owner', 'collaborator', 'viewer')),
  joined_at timestamptz not null default now(),
  unique (journal_id, user_id)
);

alter table public.journal_members enable row level security;

-- 4. Journal Invitations
create table if not exists public.journal_invitations (
  id uuid primary key default gen_random_uuid(),
  journal_id uuid not null references public.journals (id) on delete cascade,
  email text not null,
  invited_by uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('collaborator', 'viewer')),
  token_hash text not null,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.journal_invitations enable row level security;

-- 5. Journal Days
create table if not exists public.journal_days (
  id uuid primary key default gen_random_uuid(),
  journal_id uuid not null references public.journals (id) on delete cascade,
  date date not null default current_date,
  day_number integer not null check (day_number > 0),
  title text not null default '',
  summary text not null default '',
  created_at timestamptz not null default now(),
  unique (journal_id, day_number)
);

alter table public.journal_days enable row level security;

-- 6. Entries
create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  journal_id uuid not null references public.journals (id) on delete cascade,
  day_id uuid not null references public.journal_days (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (type in ('note', 'photo', 'voice')),
  title text not null default '',
  body text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.entries enable row level security;

-- 7. Attachments
create table if not exists public.attachments (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.entries (id) on delete cascade,
  kind text not null check (kind in ('photo', 'voice')),
  path text not null,
  mime text not null,
  caption text,
  duration_sec integer,
  created_at timestamptz not null default now()
);

alter table public.attachments enable row level security;

-- Security-definer helper functions (prevent RLS recursion)
create or replace function public.is_journal_owner(target_journal_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.journals j
    where j.id = target_journal_id
      and j.owner_id = auth.uid()
  );
$$;

create or replace function public.is_journal_member(target_journal_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    public.is_journal_owner(target_journal_id)
    or exists (
      select 1
      from public.journal_members m
      join public.journals j on j.id = m.journal_id
      where m.journal_id = target_journal_id
        and m.user_id = auth.uid()
        and j.privacy = 'shared'
    );
$$;

create or replace function public.can_contribute_to_journal(target_journal_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    public.is_journal_owner(target_journal_id)
    or exists (
      select 1
      from public.journal_members m
      join public.journals j on j.id = m.journal_id
      where m.journal_id = target_journal_id
        and m.user_id = auth.uid()
        and j.privacy = 'shared'
        and m.role in ('owner', 'collaborator')
    );
$$;

-- RLS Policies: profiles
create policy "Users can view profiles of shared journal co-members"
  on public.profiles for select
  to authenticated
  using (
    id = auth.uid()
    or exists (
      select 1
      from public.journal_members m1
      join public.journal_members m2 on m1.journal_id = m2.journal_id
      where m1.user_id = auth.uid()
        and m2.user_id = profiles.id
    )
  );

create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- RLS Policies: journals
create policy "Members can read authorised journals"
  on public.journals for select
  to authenticated
  using (public.is_journal_member(id));

create policy "Authenticated users can create own journals"
  on public.journals for insert
  to authenticated
  with check (owner_id = auth.uid());

create policy "Owners can update their journals"
  on public.journals for update
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy "Owners can delete their journals"
  on public.journals for delete
  to authenticated
  using (owner_id = auth.uid());

-- RLS Policies: journal_members
create policy "Members can view membership of authorised journals"
  on public.journal_members for select
  to authenticated
  using (public.is_journal_member(journal_id));

create policy "Owners can add members to shared journals"
  on public.journal_members for insert
  to authenticated
  with check (
    public.is_journal_owner(journal_id)
    and (
      user_id = auth.uid()
      or exists (
        select 1 from public.journals j
        where j.id = journal_id and j.privacy = 'shared'
      )
    )
  );

create policy "Owners can update member roles"
  on public.journal_members for update
  to authenticated
  using (public.is_journal_owner(journal_id))
  with check (public.is_journal_owner(journal_id));

create policy "Owners can remove members or members can leave"
  on public.journal_members for delete
  to authenticated
  using (
    public.is_journal_owner(journal_id)
    or user_id = auth.uid()
  );

-- RLS Policies: journal_invitations
create policy "Owners can view invitations for their journals"
  on public.journal_invitations for select
  to authenticated
  using (public.is_journal_owner(journal_id));

create policy "Owners can create invitations"
  on public.journal_invitations for insert
  to authenticated
  with check (
    public.is_journal_owner(journal_id)
    and invited_by = auth.uid()
  );

create policy "Owners can delete invitations"
  on public.journal_invitations for delete
  to authenticated
  using (public.is_journal_owner(journal_id));

-- RLS Policies: journal_days
create policy "Members can read days of authorised journals"
  on public.journal_days for select
  to authenticated
  using (public.is_journal_member(journal_id));

create policy "Owners and collaborators can create days"
  on public.journal_days for insert
  to authenticated
  with check (public.can_contribute_to_journal(journal_id));

create policy "Owners and collaborators can update days"
  on public.journal_days for update
  to authenticated
  using (public.can_contribute_to_journal(journal_id))
  with check (public.can_contribute_to_journal(journal_id));

create policy "Owners can delete days"
  on public.journal_days for delete
  to authenticated
  using (public.is_journal_owner(journal_id));

-- RLS Policies: entries
create policy "Members can read entries of authorised journals"
  on public.entries for select
  to authenticated
  using (public.is_journal_member(journal_id));

create policy "Owners and collaborators can create own entries"
  on public.entries for insert
  to authenticated
  with check (
    public.can_contribute_to_journal(journal_id)
    and author_id = auth.uid()
  );

create policy "Authors can update their own entries"
  on public.entries for update
  to authenticated
  using (
    public.can_contribute_to_journal(journal_id)
    and author_id = auth.uid()
  )
  with check (
    public.can_contribute_to_journal(journal_id)
    and author_id = auth.uid()
  );

create policy "Authors or journal owners can delete entries"
  on public.entries for delete
  to authenticated
  using (
    public.can_contribute_to_journal(journal_id)
    and (
      author_id = auth.uid()
      or public.is_journal_owner(journal_id)
    )
  );

-- RLS Policies: attachments
create policy "Members can read attachments of authorised journals"
  on public.attachments for select
  to authenticated
  using (
    exists (
      select 1
      from public.entries e
      where e.id = attachments.entry_id
        and public.is_journal_member(e.journal_id)
    )
  );

create policy "Entry authors can insert attachments"
  on public.attachments for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.entries e
      where e.id = attachments.entry_id
        and e.author_id = auth.uid()
        and public.can_contribute_to_journal(e.journal_id)
    )
  );

create policy "Authors or journal owners can delete attachments"
  on public.attachments for delete
  to authenticated
  using (
    exists (
      select 1
      from public.entries e
      where e.id = attachments.entry_id
        and (
          e.author_id = auth.uid()
          or public.is_journal_owner(e.journal_id)
        )
    )
  );

-- Secure invitation acceptance RPC
create or replace function public.accept_journal_invitation(raw_token text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  inv public.journal_invitations%rowtype;
  caller_email text;
  hashed text;
begin
  caller_email := lower(coalesce(auth.jwt() ->> 'email', ''));
  if caller_email = '' then
    raise exception 'Authenticated email is required to accept an invitation.';
  end if;

  hashed := encode(sha256(convert_to(raw_token, 'UTF8')), 'hex');

  select *
  into inv
  from public.journal_invitations
  where token_hash = hashed
    and accepted_at is null
    and expires_at > now()
  limit 1;

  if not found then
    raise exception 'Invitation is invalid or has expired.';
  end if;

  if lower(inv.email) <> caller_email then
    raise exception 'This invitation was issued for a different email address.';
  end if;

  update public.journals
  set privacy = 'shared', updated_at = now()
  where id = inv.journal_id;

  insert into public.journal_members (journal_id, user_id, role)
  values (inv.journal_id, auth.uid(), inv.role)
  on conflict (journal_id, user_id) do update
    set role = excluded.role;

  update public.journal_invitations
  set accepted_at = now()
  where id = inv.id;

  return inv.journal_id;
end;
$$;
