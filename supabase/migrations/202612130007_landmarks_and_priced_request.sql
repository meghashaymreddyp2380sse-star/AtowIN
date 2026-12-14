alter table public.service_requests
  add column pickup_label text,
  add column dropoff_label text;

create or replace function public.create_priced_service_request(
  p_service_type public.service_kind,
  p_pickup_lat double precision,
  p_pickup_lon double precision,
  p_pickup_label text,
  p_dropoff_lat double precision default null,
  p_dropoff_lon double precision default null,
  p_dropoff_label text default null,
  p_fuel_type text default null,
  p_litres numeric default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  estimate jsonb;
  request_id uuid;
begin
  if actor is null then raise exception 'authentication required' using errcode = '28000'; end if;
  if not exists (select 1 from public.profiles where id = actor and role = 'customer'::public.app_role) then
    raise exception 'customer account required' using errcode = '42501';
  end if;
  if coalesce(length(trim(p_pickup_label)), 0) not between 3 and 160 then
    raise exception 'enter a pickup landmark (3 to 160 characters)' using errcode = '22023';
  end if;
  if p_service_type = 'tow' and coalesce(length(trim(p_dropoff_label)), 0) not between 3 and 160 then
    raise exception 'enter a drop-off landmark (3 to 160 characters)' using errcode = '22023';
  end if;
  if p_service_type = 'fuel' and p_dropoff_label is not null then
    raise exception 'fuel delivery does not use a drop-off landmark' using errcode = '22023';
  end if;
  estimate := public.estimate_service_price(
    p_service_type, p_pickup_lon, p_pickup_lat, p_dropoff_lon, p_dropoff_lat, p_fuel_type, p_litres
  );
  insert into public.service_requests(
    customer_id, service_type, status, pickup, dropoff, pickup_label, dropoff_label,
    fuel_type, litres, price
  ) values (
    actor, p_service_type, 'searching',
    extensions.st_setsrid(extensions.st_makepoint(p_pickup_lon, p_pickup_lat),4326)::extensions.geography,
    case when p_service_type = 'tow' then extensions.st_setsrid(extensions.st_makepoint(p_dropoff_lon, p_dropoff_lat),4326)::extensions.geography else null end,
    trim(p_pickup_label), case when p_service_type = 'tow' then trim(p_dropoff_label) else null end,
    case when p_service_type = 'fuel' then p_fuel_type else null end,
    case when p_service_type = 'fuel' then p_litres else null end,
    (estimate ->> 'price_inr')::numeric
  ) returning id into request_id;
  insert into public.request_events(request_id, actor_id, from_status, to_status, details)
    values (request_id, actor, null, 'searching', jsonb_build_object('source','customer_request'));
  return jsonb_build_object('id', request_id, 'estimate', estimate);
end;
$$;
revoke all on function public.create_priced_service_request(public.service_kind,double precision,double precision,text,double precision,double precision,text,text,numeric) from public, anon;
grant execute on function public.create_priced_service_request(public.service_kind,double precision,double precision,text,double precision,double precision,text,text,numeric) to authenticated;

drop function public.open_service_requests();
create function public.open_service_requests()
returns table (
  id uuid, service_type public.service_kind, created_at timestamptz,
  fuel_type text, litres numeric, pickup text, pickup_label text, dropoff_label text
)
language plpgsql stable security definer set search_path = '' as $$
declare actor uuid := auth.uid();
begin
  if actor is null then raise exception 'authentication required' using errcode = '28000'; end if;
  if not exists (select 1 from public.provider_profiles p where p.user_id = actor and p.kyc_status = 'approved' and p.is_online) then
    raise exception 'approved online provider required' using errcode = '42501';
  end if;
  return query
    select r.id, r.service_type, r.created_at, r.fuel_type, r.litres,
      extensions.st_astext(r.pickup::extensions.geometry), r.pickup_label, r.dropoff_label
    from public.service_requests r
    join public.provider_profiles p on p.user_id = actor
    where r.status = 'searching' and r.provider_id is null and p.service_type = r.service_type
    order by r.created_at asc limit 50;
end;
$$;
revoke all on function public.open_service_requests() from public, anon;
grant execute on function public.open_service_requests() to authenticated;
