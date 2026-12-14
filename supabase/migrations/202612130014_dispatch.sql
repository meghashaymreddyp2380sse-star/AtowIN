begin;
create table public.dispatch_windows(
 request_id uuid primary key references public.service_requests on delete cascade,
 candidates uuid[] not null,
 started timestamptz not null default now()
);
alter table public.dispatch_windows enable row level security;
revoke all on public.dispatch_windows from anon,authenticated;
revoke insert,update on public.provider_locations from authenticated;

create function public.report_position(lat float8,lon float8) returns void language plpgsql security definer set search_path='' as $$
begin
 if (lat between -90 and 90 and lon between -180 and 180) is not true or not exists(select 1 from public.provider_profiles where user_id=auth.uid() and kyc_status='approved') then raise exception 'Approved provider and valid location required'; end if;
 insert into public.provider_locations(provider_id,location) values(auth.uid(),extensions.st_setsrid(extensions.st_makepoint(lon,lat),4326)::extensions.geography)
 on conflict(provider_id) do update set location=excluded.location,updated_at=now();
end; $$;

create function public.rank_dispatch() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.dispatch_windows(request_id,candidates)
 values(new.id,array(select p.user_id from public.provider_profiles p join public.provider_locations l on l.provider_id=p.user_id
 where p.kyc_status='approved' and p.is_online and p.service_type=new.service_type and l.updated_at>now()-interval '2 minutes'
 and not exists(select from public.service_requests j where j.provider_id=p.user_id and j.status in ('accepted','arriving','in_progress'))
 order by extensions.st_distance(l.location,new.pickup),p.user_id limit 6));
 return new;
end; $$;
create trigger rank_dispatch after insert on public.service_requests for each row when (new.status='searching') execute function public.rank_dispatch();

create function public.can_take(j uuid,p uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.dispatch_windows d where d.request_id=j and d.candidates[1+floor(extract(epoch from now()-d.started)/30)::int]=p)
 and exists(select from public.provider_locations where provider_id=p and updated_at>now()-interval '2 minutes')
 and not exists(select from public.service_requests where provider_id=p and status in ('accepted','arriving','in_progress'))
$$;
create function public.guard_dispatch() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if not public.can_take(new.id,new.provider_id) then raise exception 'Offer expired or unavailable'; end if;
 return new;
end; $$;
create trigger guard_dispatch before update on public.service_requests for each row when (old.status='searching' and new.status='accepted') execute function public.guard_dispatch();

create or replace function public.open_service_requests()
returns table(id uuid,service_type public.service_kind,created_at timestamptz,fuel_type text,litres numeric,pickup text,pickup_label text,dropoff_label text)
language sql stable security definer set search_path='' as $$
 select r.id,r.service_type,r.created_at,r.fuel_type,r.litres,extensions.st_astext(r.pickup::extensions.geometry),r.pickup_label,r.dropoff_label
 from public.service_requests r join public.provider_profiles p on p.user_id=auth.uid()
 where r.status='searching' and p.service_type=r.service_type and p.kyc_status='approved' and p.is_online and public.can_take(r.id,p.user_id)
 order by r.created_at limit 50
$$;

create function public.close_dispatch() returns void language sql security definer set search_path='' as $$
 with expired as (
 update public.service_requests r set status='no_provider_found' from public.dispatch_windows d
 where r.id=d.request_id and r.status='searching' and now()>=d.started+greatest(1,cardinality(d.candidates))*interval '30 seconds' returning r.id)
 insert into public.request_events(request_id,from_status,to_status) select id,'searching','no_provider_found' from expired
$$;
revoke all on function public.can_take(uuid,uuid),public.rank_dispatch(),public.guard_dispatch(),public.close_dispatch(),public.report_position(float8,float8) from public,anon,authenticated;
grant execute on function public.report_position(float8,float8) to authenticated;
-- Only the assigned customer or an admin can read a current provider position.
alter policy "provider location own or active customer or admin" on public.provider_locations using (provider_id=auth.uid() or public.is_admin());
alter policy "providers read approved directory" on public.provider_profiles using (user_id=auth.uid() or public.is_admin());
create function public.job_contact(j uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('name',p.full_name,'phone',p.phone,'registration',v.vehicle_info->>'registration',
 'lat',extensions.st_y(l.location::extensions.geometry),'lon',extensions.st_x(l.location::extensions.geometry),'updated',l.updated_at,
 'pickup_lat',extensions.st_y(r.pickup::extensions.geometry),'pickup_lon',extensions.st_x(r.pickup::extensions.geometry),
 'drop_lat',extensions.st_y(r.dropoff::extensions.geometry),'drop_lon',extensions.st_x(r.dropoff::extensions.geometry))
 from public.service_requests r join public.profiles p on p.id=case when r.provider_id=auth.uid() then r.customer_id else r.provider_id end
 join public.provider_profiles v on v.user_id=r.provider_id left join public.provider_locations l on l.provider_id=r.provider_id and l.updated_at>now()-interval '2 minutes'
 where r.id=j and r.status in ('accepted','arriving','in_progress') and (auth.uid() in (r.customer_id,r.provider_id) or public.is_admin())
$$;
revoke all on function public.job_contact(uuid) from public,anon;
grant execute on function public.job_contact(uuid) to authenticated;
create extension if not exists pg_cron;
select cron.schedule('atowin-expire','15 seconds','select public.close_dispatch()');
commit;
