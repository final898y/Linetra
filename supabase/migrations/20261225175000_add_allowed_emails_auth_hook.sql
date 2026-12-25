-- Add email whitelist table and Supabase Before User Created Auth Hook
-- Note: Bind `public.hook_before_user_created` in Supabase Dashboard -> Authentication -> Auth Hooks -> Before User Created

create table if not exists public.allowed_emails (
  email text primary key check (email = lower(email)),
  note text,
  created_at timestamptz not null default now()
);

alter table public.allowed_emails enable row level security;

create or replace function public.hook_before_user_created(event jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  user_email text;
begin
  user_email := lower(coalesce(event->'user'->>'email', ''));

  if not exists (
    select 1
    from public.allowed_emails
    where email = user_email
  ) then
    return jsonb_build_object(
      'error',
      jsonb_build_object(
        'http_code', 403,
        'message', '此帳號不在允許登入名單內'
      )
    );
  end if;

  return '{}'::jsonb;
end;
$$;

grant usage on schema public to supabase_auth_admin;
grant execute on function public.hook_before_user_created(jsonb) to supabase_auth_admin;
revoke execute on function public.hook_before_user_created(jsonb) from authenticated, anon, public;
grant select on table public.allowed_emails to supabase_auth_admin;
