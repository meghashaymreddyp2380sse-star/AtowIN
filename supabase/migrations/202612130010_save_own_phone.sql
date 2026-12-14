-- Save the signed-in user's contact number without depending on direct profile
-- UPDATE privileges or a profile row having been created before first login.
create or replace function public.save_my_phone(p_phone text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
begin
  if actor is null then
    raise exception 'sign in required' using errcode = '28000';
  end if;
  if p_phone is null or p_phone !~ '^\+91[6-9][0-9]{9}$' then
    raise exception 'enter a valid Indian mobile number' using errcode = '22023';
  end if;

  insert into public.profiles(id, phone)
  values (actor, p_phone)
  on conflict (id) do update
    set phone = excluded.phone,
        updated_at = now();
end;
$$;

revoke all on function public.save_my_phone(text) from public, anon;
grant execute on function public.save_my_phone(text) to authenticated;
