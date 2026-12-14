-- Assignment is serialized with the request row lock to prevent double acceptance.
create function public.accept_request(p_request_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  r public.service_requests;
  provider public.provider_profiles;
begin
  if actor is null then raise exception 'authentication required' using errcode = '28000'; end if;
  select * into provider from public.provider_profiles p
    where p.user_id = actor and p.kyc_status = 'approved' and p.is_online for update;
  if not found then raise exception 'approved online provider required' using errcode = '42501'; end if;
  select * into r from public.service_requests where id = p_request_id for update;
  if not found then raise exception 'request not found' using errcode = 'P0002'; end if;
  if r.status <> 'searching' or r.provider_id is not null then
    raise exception 'request is no longer available' using errcode = '40001';
  end if;
  if provider.service_type <> r.service_type then
    raise exception 'provider service does not match request' using errcode = '42501';
  end if;
  update public.service_requests set provider_id = actor, status = 'accepted', accepted_at = now()
    where id = p_request_id returning * into r;
  insert into public.request_events(request_id, actor_id, from_status, to_status)
    values (p_request_id, actor, 'searching', 'accepted');
  return to_jsonb(r) - 'start_otp_hash';
end;
$$;
revoke all on function public.accept_request(uuid) from public, anon;
grant execute on function public.accept_request(uuid) to authenticated;

-- Lifecycle transitions validate the actor and OTP, update state and append the audit event atomically.
create function public.transition_request(
  p_request_id uuid, p_next public.request_status, p_start_otp text
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  r public.service_requests;
  actor uuid := auth.uid();
  legal boolean := false;
  previous_status public.request_status;
  code_valid boolean := false;
begin
  if actor is null then raise exception 'authentication required' using errcode = '28000'; end if;
  select * into r from public.service_requests where id = p_request_id for update;
  if not found then raise exception 'request not found' using errcode = 'P0002'; end if;
  previous_status := r.status;
  legal := case r.status
    when 'requested' then (p_next = 'searching' and actor = r.customer_id) or (p_next = 'cancelled' and actor = r.customer_id)
    when 'searching' then p_next = 'cancelled' and actor = r.customer_id
    when 'accepted' then (p_next = 'arriving' and actor = r.provider_id) or (p_next = 'cancelled' and (actor = r.customer_id or actor = r.provider_id))
    when 'arriving' then (p_next = 'in_progress' and actor = r.provider_id) or (p_next = 'cancelled' and (actor = r.customer_id or actor = r.provider_id))
    when 'in_progress' then p_next = 'completed' and actor = r.provider_id
    else false end;
  if not legal then raise exception 'illegal transition or actor' using errcode = '42501'; end if;

  if p_next = 'in_progress' then
    if r.start_otp_attempts >= 5 then
      return jsonb_build_object('error', 'too_many_attempts');
    end if;
    if p_start_otp ~ '^[0-9]{4}$' and r.start_otp_hash is not null
      and r.otp_expires_at is not null and r.otp_expires_at > now() then
      code_valid := extensions.crypt(p_start_otp, r.start_otp_hash) = r.start_otp_hash;
    end if;
    if not code_valid then
      update public.service_requests set start_otp_attempts = start_otp_attempts + 1 where id = p_request_id;
      return jsonb_build_object(
        'error', 'invalid_or_expired_code',
        'attempts_remaining', greatest(4 - r.start_otp_attempts, 0)
      );
    end if;
  end if;

  update public.service_requests set status = p_next,
    accepted_at = case when p_next = 'accepted' then now() else accepted_at end,
    started_at = case when p_next = 'in_progress' then now() else started_at end,
    completed_at = case when p_next = 'completed' then now() else completed_at end
    where id = p_request_id returning * into r;
  insert into public.request_events(request_id, actor_id, from_status, to_status)
    values (p_request_id, actor, previous_status, p_next);
  return to_jsonb(r) - 'start_otp_hash';
end;
$$;
revoke all on function public.transition_request(uuid, public.request_status, text) from public, anon;
grant execute on function public.transition_request(uuid, public.request_status, text) to authenticated;

-- Price, assignment, status, and OTP remain server-controlled when clients create requests.
drop policy "customers create request" on public.service_requests;
create policy "customers create request" on public.service_requests for insert to authenticated with check (
  customer_id = auth.uid() and provider_id is null and status = 'requested'
  and price is null and start_otp_hash is null and otp_expires_at is null
);
