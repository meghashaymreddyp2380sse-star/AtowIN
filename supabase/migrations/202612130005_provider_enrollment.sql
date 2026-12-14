-- Provider self-enrollment and admin review. Role/approval changes remain server-only.
create function public.apply_for_provider(
  p_service_type public.service_kind,
  p_vehicle_info jsonb
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  current_role public.app_role;
  phone_number text;
begin
  if actor is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;
  select role, phone into current_role, phone_number from public.profiles where id = actor for update;
  if current_role is null then
    raise exception 'account profile required' using errcode = 'P0002';
  end if;
  if current_role = 'admin'::public.app_role then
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

create function public.set_provider_online(p_online boolean) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
begin
  if actor is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;
  update public.provider_profiles
    set is_online = p_online
    where user_id = actor and kyc_status = 'approved';
  if not found then
    raise exception 'approved provider profile required' using errcode = '42501';
  end if;
  return p_online;
end;
$$;
revoke all on function public.set_provider_online(boolean) from public, anon;
grant execute on function public.set_provider_online(boolean) to authenticated;

create function public.review_provider_application(
  p_user_id uuid,
  p_approved boolean
) returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'admin access required' using errcode = '42501';
  end if;
  update public.provider_profiles
    set kyc_status = case when p_approved then 'approved'::public.kyc_state else 'rejected'::public.kyc_state end,
        is_online = false
    where user_id = p_user_id and kyc_status = 'submitted';
  if not found then
    raise exception 'submitted application not found' using errcode = 'P0002';
  end if;
end;
$$;
revoke all on function public.review_provider_application(uuid, boolean) from public, anon;
grant execute on function public.review_provider_application(uuid, boolean) to authenticated;

-- Security trigger permits only SECURITY DEFINER RPCs (whose database role is
-- the function owner) to modify role, KYC state or availability. Client updates
-- still run as the authenticated role and remain rejected.
create or replace function public.protect_privileged_fields() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is not null and current_user = 'authenticated' then
    if tg_table_name = 'profiles' and new.role is distinct from old.role then
      raise exception 'role changes require a validated server operation';
    end if;
    if tg_table_name = 'provider_profiles' and
      (new.kyc_status is distinct from old.kyc_status or new.is_online is distinct from old.is_online) then
      raise exception 'KYC and availability changes require a validated server operation';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.protect_privileged_fields() from public, anon, authenticated;

-- Provider status and vehicle/service details are changed only by the reviewed
-- application RPCs, never by direct client table updates.
drop policy if exists "providers update self limited" on public.provider_profiles;
revoke update on public.provider_profiles from authenticated;

-- Reject client supplied price, provider, OTP or mismatched service fields at
-- initial insert. Prices and lifecycle remain exclusively server controlled.
drop policy if exists "customers create request" on public.service_requests;
create policy "customers create request" on public.service_requests
for insert to authenticated
with check (
  customer_id = auth.uid()
  and provider_id is null
  and status = 'requested'
  and price is null
  and start_otp_hash is null
  and otp_expires_at is null
  and ((service_type = 'tow' and dropoff is not null and fuel_type is null and litres is null)
    or (service_type = 'fuel' and dropoff is null and fuel_type in ('petrol', 'diesel') and litres > 0 and litres <= 100))
);
