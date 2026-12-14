-- Providers can see only a minimal view of requests that match an approved,
-- online provider profile. Acceptance remains serialized by accept_request().
create function public.open_service_requests()
returns table (
  id uuid,
  service_type public.service_kind,
  created_at timestamptz,
  fuel_type text,
  litres numeric,
  pickup text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
begin
  if actor is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;
  if not exists (
    select 1 from public.provider_profiles p
    where p.user_id = actor and p.kyc_status = 'approved' and p.is_online
  ) then
    raise exception 'approved online provider required' using errcode = '42501';
  end if;
  return query
    select r.id, r.service_type, r.created_at, r.fuel_type, r.litres,
      extensions.st_astext(r.pickup::extensions.geometry)
    from public.service_requests r
    join public.provider_profiles p on p.user_id = actor
    where r.status = 'searching' and r.provider_id is null
      and p.service_type = r.service_type
    order by r.created_at asc
    limit 50;
end;
$$;
revoke all on function public.open_service_requests() from public, anon;
grant execute on function public.open_service_requests() to authenticated;
