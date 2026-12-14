-- Transparent demo pricing for Chennai only: ₹20/km, no base fee.
insert into public.zones(name, city, boundary, active)
select 'Chennai Demo Zone', 'Chennai',
  extensions.st_multi(extensions.st_geomfromtext(
    'POLYGON((79.9 12.7,80.4 12.7,80.4 13.4,79.9 13.4,79.9 12.7))', 4326
  ))::extensions.geography, true
where not exists (select 1 from public.zones where name = 'Chennai Demo Zone' and city = 'Chennai');

insert into public.pricing_rules(zone_id, service_type, base_fee, per_km, delivery_fee, active)
select z.id, 'tow', 0, 20, 0, true
from public.zones z
where z.name = 'Chennai Demo Zone' and z.city = 'Chennai'
  and not exists (
    select 1 from public.pricing_rules p
    where p.zone_id = z.id and p.service_type = 'tow'::public.service_kind and p.active
  );
