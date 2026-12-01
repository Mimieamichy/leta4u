-- Fix: Use built-in PostgreSQL pg_catalog.sha256() instead of pgcrypto.digest()
-- because Supabase installs pgcrypto in the `extensions` schema while this
-- function sets `search_path = public`.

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
