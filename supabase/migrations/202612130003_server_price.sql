create function public.estimate_service_price(
 p_service_type public.service_kind, p_pickup_lon double precision, p_pickup_lat double precision,
 p_dropoff_lon double precision default null, p_dropoff_lat double precision default null,
 p_fuel_type text default null, p_litres numeric default null
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare pickup extensions.geography; dropoff extensions.geography; found_zone public.zones; rule public.pricing_rules;
 dist_km numeric := 0; total numeric;
begin
 if p_pickup_lon not between -180 and 180 or p_pickup_lat not between -90 and 90 then raise exception 'invalid pickup coordinates'; end if;
 pickup := extensions.st_setsrid(extensions.st_makepoint(p_pickup_lon,p_pickup_lat),4326)::extensions.geography;
 select * into found_zone from public.zones z where z.active and z.boundary is not null and extensions.st_covers(z.boundary::extensions.geometry,pickup::extensions.geometry) limit 1;
 if not found then raise exception 'service unavailable in this zone'; end if;
 select * into rule from public.pricing_rules pr where pr.active and pr.service_type=p_service_type and (pr.zone_id=found_zone.id or pr.zone_id is null) order by (pr.zone_id is not null) desc limit 1;
 if not found then raise exception 'pricing unavailable'; end if;
 if p_service_type='tow' then
   if p_dropoff_lon is null or p_dropoff_lat is null or p_dropoff_lon not between -180 and 180 or p_dropoff_lat not between -90 and 90 then raise exception 'valid tow destination required'; end if;
   dropoff := extensions.st_setsrid(extensions.st_makepoint(p_dropoff_lon,p_dropoff_lat),4326)::extensions.geography;
   dist_km := round((extensions.st_distance(pickup,dropoff)/1000)::numeric,2);
   total := round(rule.base_fee + rule.per_km*dist_km,2);
 elsif p_service_type='fuel' then
   if p_fuel_type not in ('petrol','diesel') or p_litres is null or p_litres<=0 or p_litres>100 or rule.fuel_price_per_litre is null then raise exception 'valid fuel details required'; end if;
   total := round(rule.fuel_price_per_litre*p_litres+rule.delivery_fee,2);
 else raise exception 'unsupported service'; end if;
 return jsonb_build_object('zone_id',found_zone.id,'service_type',p_service_type,'distance_km',dist_km,'litres',p_litres,'fuel_type',p_fuel_type,'price_inr',total);
end;
$$;
revoke all on function public.estimate_service_price(public.service_kind,double precision,double precision,double precision,double precision,text,numeric) from public,anon,authenticated;
grant execute on function public.estimate_service_price(public.service_kind,double precision,double precision,double precision,double precision,text,numeric) to service_role;
comment on function public.estimate_service_price(public.service_kind,double precision,double precision,double precision,double precision,text,numeric) is 'Server-only estimate: caller Edge Function validates JWT and inputs; service role only; price never accepted from client.';
