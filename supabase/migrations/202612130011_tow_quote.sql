begin;
create or replace function public.tow_quote(p_pickup_lon double precision,p_pickup_lat double precision,p_dropoff_lon double precision,p_dropoff_lat double precision) returns jsonb language plpgsql security definer set search_path='' as $$
declare km numeric;
begin
 if not exists(select 1 from public.profiles where id=auth.uid() and role='customer') then raise exception 'Customer account required' using errcode='42501'; end if;
 if (p_pickup_lon between -180 and 180 and p_pickup_lat between -90 and 90 and p_dropoff_lon between -180 and 180 and p_dropoff_lat between -90 and 90) is not true then raise exception 'Check both pins'; end if;
 km:=round((extensions.st_distance(extensions.st_setsrid(extensions.st_makepoint(p_pickup_lon,p_pickup_lat),4326)::extensions.geography,extensions.st_setsrid(extensions.st_makepoint(p_dropoff_lon,p_dropoff_lat),4326)::extensions.geography)/1000)::numeric,2);
 if km<=0 then raise exception 'Select two different pins'; end if;
 return jsonb_build_object('service_type','tow','distance_km',km,'price_inr',km*20,'per_km',20);
end; $$;
revoke all on function public.tow_quote(double precision,double precision,double precision,double precision) from public,anon;
grant execute on function public.tow_quote(double precision,double precision,double precision,double precision) to authenticated;
create or replace function public.estimate_service_price(p_service_type public.service_kind,p_pickup_lon double precision,p_pickup_lat double precision,p_dropoff_lon double precision default null,p_dropoff_lat double precision default null,p_fuel_type text default null,p_litres numeric default null) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if p_service_type is distinct from 'tow' then raise exception 'Fuel delivery unavailable'; end if;
 return public.tow_quote(p_pickup_lon,p_pickup_lat,p_dropoff_lon,p_dropoff_lat);
end; $$;
commit;
