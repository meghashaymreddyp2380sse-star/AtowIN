-- `current_role` is a PostgreSQL special keyword. Keep the profile role in a
-- differently named PL/pgSQL variable so comparisons use public.app_role.
create or replace function public.apply_for_provider(
  p_service_type public.service_kind,
  p_vehicle_info jsonb
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  v_account_role public.app_role;
  phone_number text;
begin
  if actor is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;
  select role, phone into v_account_role, phone_number
    from public.profiles where id = actor for update;
  if v_account_role is null then
    raise exception 'account profile required' using errcode = 'P0002';
  end if;
  if v_account_role = 'admin'::public.app_role then
    raise exception 'admin accounts cannot apply as providers' using errcode = '42501';
  end if;
  if phone_number is null or phone_number !~ '^\+91[6-9][0-9]{9}$' then
    raise exception 'complete phone onboarding before applying' using errcode = '22023';
  end if;
  if exists (select 1 from public.provider_profiles where user_id = actor) then
    raise exception 'provider application already exists' using errcode = '23505';
  end if;
  if jsonb_typeof(coalesce(p_vehicle_info, '{}'::jsonb)) <> 'object' then
    raise exception 'vehicle details must be an object' using errcode = '22023';
  end if;
  if coalesce(length(trim(p_vehicle_info ->> 'vehicle')), 0) < 2
    or coalesce(length(trim(p_vehicle_info ->> 'registration')), 0) < 4
    or coalesce(p_vehicle_info ->> 'document_path', '') not like actor::text || '/%' then
    raise exception 'vehicle details and an owned verification document are required' using errcode = '22023';
  end if;
  insert into public.provider_profiles(user_id, service_type, kyc_status, vehicle_info)
  values (actor, p_service_type, 'submitted', coalesce(p_vehicle_info, '{}'::jsonb));
  update public.profiles set role = 'provider', updated_at = now() where id = actor;
end;
$$;
revoke all on function public.apply_for_provider(public.service_kind, jsonb) from public, anon;
grant execute on function public.apply_for_provider(public.service_kind, jsonb) to authenticated;
