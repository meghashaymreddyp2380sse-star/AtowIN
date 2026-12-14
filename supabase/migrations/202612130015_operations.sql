begin;
create table public.service_rates(id boolean primary key default true check(id),tow numeric(8,2) not null check(tow between 1 and 10000),fuel numeric(8,2) not null check(fuel between 1 and 10000),delivery numeric(8,2) not null check(delivery between 0 and 10000));
insert into public.service_rates(tow,fuel,delivery) values(20,20,20);
alter table public.service_rates enable row level security;
create policy read_prices on public.service_rates for select using(true);
create policy edit_prices on public.service_rates for update to authenticated using(public.is_admin()) with check(public.is_admin());
grant select on public.service_rates to authenticated,anon;
grant update(tow,fuel,delivery) on public.service_rates to authenticated;

create or replace function public.estimate_service_price(p_service_type public.service_kind,p_pickup_lon double precision,p_pickup_lat double precision,p_dropoff_lon double precision default null,p_dropoff_lat double precision default null,p_fuel_type text default null,p_litres numeric default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare rates public.service_rates; q jsonb;
begin
 if not exists(select from public.profiles where id=auth.uid() and role='customer') then raise exception 'Customer account required' using errcode='42501'; end if;
 select * into strict rates from public.service_rates;
 if p_service_type='tow' then
 q:=public.tow_quote(p_pickup_lon,p_pickup_lat,p_dropoff_lon,p_dropoff_lat);
 return q || jsonb_build_object('price_inr',round((q->>'distance_km')::numeric*rates.tow,2),'per_km',rates.tow);
 end if;
 if (p_service_type='fuel' and p_pickup_lat between -90 and 90 and p_pickup_lon between -180 and 180 and p_litres between 1 and 100 and p_litres=round(p_litres,2) and p_fuel_type in ('petrol','diesel') and p_dropoff_lat is null and p_dropoff_lon is null) is not true then raise exception 'Invalid fuel details'; end if;
 return jsonb_build_object('price_inr',round(p_litres*rates.fuel+rates.delivery,2),'service_type','fuel','litres',p_litres);
end; $$;
grant execute on function public.estimate_service_price(public.service_kind,float8,float8,float8,float8,text,numeric) to authenticated;
revoke execute on function public.tow_quote(float8,float8,float8,float8) from authenticated;

create table public.job_messages(id bigint generated always as identity primary key,job uuid references public.service_requests not null,sender uuid default auth.uid() not null,body text not null check(length(trim(body)) between 1 and 500),sent timestamptz default now() not null);
alter table public.job_messages enable row level security;
create policy participants on public.job_messages for select to authenticated using(exists(select from public.service_requests r where r.id=job and auth.uid() in(r.customer_id,r.provider_id) and r.status in('accepted','arriving','in_progress')));
create policy send_message on public.job_messages for insert to authenticated with check(sender=auth.uid() and exists(select from public.service_requests r where r.id=job and auth.uid() in(r.customer_id,r.provider_id) and r.status in('accepted','arriving','in_progress')));
revoke all on public.job_messages from anon,authenticated;
grant select,insert(job,body) on public.job_messages to authenticated;
create index job_messages_latest on public.job_messages(job,id desc);
grant insert on public.ratings to authenticated;
create policy resolve_disputes on public.support_tickets for update to authenticated using(public.is_admin()) with check(public.is_admin() and status in ('open','resolved'));
grant update(status) on public.support_tickets to authenticated;
revoke insert on public.support_tickets from authenticated;
alter table public.support_tickets add column if not exists message text; grant insert(user_id,subject,message) on public.support_tickets to authenticated;

create function public.fleet() returns table(provider uuid,registration text,lat float8,lon float8,last_seen timestamptz) language sql stable security definer set search_path='' as $$
 select p.user_id,p.vehicle_info->>'registration',extensions.st_y(l.location::extensions.geometry),extensions.st_x(l.location::extensions.geometry),l.updated_at from public.provider_profiles p join public.provider_locations l on l.provider_id=p.user_id where public.is_admin() and p.is_online and p.kyc_status='approved' and l.updated_at>now()-interval '2 minutes'
$$;
create function public.pause_provider(account uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.is_admin() then raise exception 'Admin required';end if;
 if exists(select from public.service_requests where provider_id=account and status in ('accepted','arriving','in_progress')) then raise exception 'Active job in progress';end if;
 update public.provider_profiles set is_online=false,kyc_status='submitted' where user_id=account and kyc_status='approved';
 if not found then raise exception 'Choose an approved provider'; end if;
end; $$;
alter table public.payouts add column request_id uuid unique references public.service_requests;
create function public.credit_payout() returns numeric language plpgsql security definer set search_path='' as $$
declare total numeric;
begin
 with added as (insert into public.payouts(provider_id,request_id,amount,status)
 select r.provider_id,r.id,p.amount,'credited' from public.service_requests r join public.payments p on p.request_id=r.id where r.provider_id=auth.uid() and r.status='completed' and p.status='paid' and p.amount>0
 on conflict(request_id) do nothing returning amount)
 select coalesce(sum(amount),0) into total from added;
 return total;
end; $$;
revoke all on function public.credit_payout(),public.fleet(),public.pause_provider(uuid) from public,anon;
grant execute on function public.credit_payout(),public.fleet(),public.pause_provider(uuid) to authenticated;
grant select on public.service_requests to service_role;
grant select,insert,update on public.payments to service_role;
commit;
