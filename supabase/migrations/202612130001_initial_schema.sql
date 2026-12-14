-- AtowIN initial schema. Apply in a disposable/test project first.
create extension if not exists postgis with schema extensions;
create extension if not exists pgcrypto with schema extensions;

create type public.app_role as enum ('customer', 'provider', 'admin');
create type public.service_kind as enum ('tow', 'fuel');
create type public.request_status as enum ('requested', 'searching', 'accepted', 'arriving', 'in_progress', 'completed', 'cancelled', 'no_provider_found');
create type public.kyc_state as enum ('pending', 'submitted', 'approved', 'rejected');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.app_role not null default 'customer',
  full_name text,
  phone text,
  avatar_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.provider_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  service_type public.service_kind not null,
  kyc_status public.kyc_state not null default 'pending',
  vehicle_info jsonb not null default '{}'::jsonb,
  is_online boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.provider_locations (
  provider_id uuid primary key references public.provider_profiles(user_id) on delete cascade,
  location extensions.geography(point, 4326) not null,
  updated_at timestamptz not null default now()
);
create index provider_locations_geo_idx on public.provider_locations using gist(location);
create table public.vehicles (
  id uuid primary key default gen_random_uuid(), owner_id uuid not null references public.profiles(id) on delete cascade,
  make text, model text, registration_number text, created_at timestamptz not null default now()
);
create table public.saved_places (
  id uuid primary key default gen_random_uuid(), owner_id uuid not null references public.profiles(id) on delete cascade,
  label text not null, address text not null, location extensions.geography(point, 4326), created_at timestamptz not null default now()
);
create table public.zones (
  id uuid primary key default gen_random_uuid(), name text not null, city text not null default 'Chennai',
  boundary extensions.geography(multipolygon, 4326), active boolean not null default true, created_at timestamptz not null default now()
);
create table public.pricing_rules (
  id uuid primary key default gen_random_uuid(), zone_id uuid references public.zones(id), service_type public.service_kind not null,
  base_fee numeric(10,2) not null default 0 check (base_fee >= 0), per_km numeric(10,2) not null default 0 check (per_km >= 0),
  delivery_fee numeric(10,2) not null default 0 check (delivery_fee >= 0), fuel_price_per_litre numeric(10,2) check (fuel_price_per_litre >= 0),
  night_multiplier numeric(5,2) not null default 1 check (night_multiplier >= 1), active boolean not null default true,
  updated_at timestamptz not null default now()
);
create table public.service_requests (
  id uuid primary key default gen_random_uuid(), customer_id uuid not null references public.profiles(id),
  provider_id uuid references public.provider_profiles(user_id), service_type public.service_kind not null,
  status public.request_status not null default 'requested',
  pickup extensions.geography(point, 4326) not null, dropoff extensions.geography(point, 4326),
  fuel_type text check (fuel_type in ('petrol','diesel')), litres numeric(6,2) check (litres > 0 and litres <= 100),
  price numeric(10,2) check (price >= 0), start_otp_hash text, otp_expires_at timestamptz,
  start_otp_attempts int not null default 0 check (start_otp_attempts between 0 and 5),
  created_at timestamptz not null default now(), accepted_at timestamptz, started_at timestamptz, completed_at timestamptz
);
create index service_requests_customer_idx on public.service_requests(customer_id, created_at desc);
create index service_requests_provider_idx on public.service_requests(provider_id, status);
create table public.request_events (
  id uuid primary key default gen_random_uuid(), request_id uuid not null references public.service_requests(id) on delete cascade,
  actor_id uuid references public.profiles(id), from_status public.request_status, to_status public.request_status not null,
  details jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
create table public.payments (
  id uuid primary key default gen_random_uuid(), request_id uuid not null unique references public.service_requests(id),
  customer_id uuid not null references public.profiles(id), amount numeric(10,2) not null check (amount >= 0),
  provider text not null default 'razorpay', provider_payment_id text, status text not null default 'pending', created_at timestamptz not null default now()
);
create table public.payouts (
  id uuid primary key default gen_random_uuid(), provider_id uuid not null references public.provider_profiles(user_id),
  amount numeric(10,2) not null check (amount > 0), status text not null default 'pending', created_at timestamptz not null default now()
);
create table public.ratings (
  id uuid primary key default gen_random_uuid(), request_id uuid not null references public.service_requests(id),
  rater_id uuid not null references public.profiles(id), ratee_id uuid not null references public.profiles(id),
  score int not null check (score between 1 and 5), comment text, created_at timestamptz not null default now(),
  unique(request_id, rater_id)
);
create table public.notifications (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null, body text not null, read_at timestamptz, created_at timestamptz not null default now()
);
create table public.support_tickets (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id),
  request_id uuid references public.service_requests(id), subject text not null, message text not null,
  status text not null default 'open', created_at timestamptz not null default now()
);

-- Roles are never accepted from user-editable metadata. Auth signup always starts as customer.
create function public.on_auth_user_created() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id, full_name, avatar_path)
  values (new.id, new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'avatar_url')
  on conflict (id) do nothing;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.on_auth_user_created();

create function public.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'::public.app_role)
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
revoke all on function public.on_auth_user_created() from public, anon, authenticated;

alter table public.profiles enable row level security;
alter table public.provider_profiles enable row level security;
alter table public.provider_locations enable row level security;
alter table public.vehicles enable row level security;
alter table public.saved_places enable row level security;
alter table public.zones enable row level security;
alter table public.pricing_rules enable row level security;
alter table public.service_requests enable row level security;
alter table public.request_events enable row level security;
alter table public.payments enable row level security;
alter table public.payouts enable row level security;
alter table public.ratings enable row level security;
alter table public.notifications enable row level security;
alter table public.support_tickets enable row level security;

create policy "profiles read self or admin" on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "profiles update self" on public.profiles for update to authenticated using (id = auth.uid() and role <> 'admin') with check (id = auth.uid() and role <> 'admin');
create policy "providers read approved directory" on public.provider_profiles for select to authenticated using (kyc_status = 'approved' or user_id = auth.uid() or public.is_admin());
create policy "providers update self limited" on public.provider_profiles for update to authenticated using (user_id = auth.uid() and not public.is_admin()) with check (user_id = auth.uid() and not public.is_admin());
create policy "provider location own or active customer or admin" on public.provider_locations for select to authenticated using (
 provider_id = auth.uid() or public.is_admin() or exists(select 1 from public.service_requests r where r.provider_id = provider_id and r.customer_id = auth.uid() and r.status in ('accepted','arriving','in_progress'))
);
create policy "provider location upsert self" on public.provider_locations for insert to authenticated with check (provider_id = auth.uid());
create policy "provider location update self" on public.provider_locations for update to authenticated using (provider_id = auth.uid()) with check (provider_id = auth.uid());
create policy "vehicles owner" on public.vehicles for all to authenticated using (owner_id = auth.uid() or public.is_admin()) with check (owner_id = auth.uid());
create policy "saved places owner" on public.saved_places for all to authenticated using (owner_id = auth.uid() or public.is_admin()) with check (owner_id = auth.uid());
create policy "zones visible active" on public.zones for select to authenticated using (active or public.is_admin());
create policy "pricing visible active" on public.pricing_rules for select to authenticated using (active or public.is_admin());
create policy "requests parties read" on public.service_requests for select to authenticated using (customer_id = auth.uid() or provider_id = auth.uid() or public.is_admin());
create policy "customers create request" on public.service_requests for insert to authenticated with check (customer_id = auth.uid() and provider_id is null and status = 'requested');
create policy "request parties update" on public.service_requests for update to authenticated using (customer_id = auth.uid() or provider_id = auth.uid() or public.is_admin()) with check (customer_id = auth.uid() or provider_id = auth.uid() or public.is_admin());
create policy "events parties read" on public.request_events for select to authenticated using (exists(select 1 from public.service_requests r where r.id = request_id and (r.customer_id = auth.uid() or r.provider_id = auth.uid() or public.is_admin())));
create policy "payments parties read" on public.payments for select to authenticated using (customer_id = auth.uid() or public.is_admin() or exists(select 1 from public.service_requests r where r.id = request_id and r.provider_id = auth.uid()));
create policy "provider payout read" on public.payouts for select to authenticated using (provider_id = auth.uid() or public.is_admin());
create policy "ratings parties read" on public.ratings for select to authenticated using (rater_id = auth.uid() or ratee_id = auth.uid() or public.is_admin());
create policy "participant rating create" on public.ratings for insert to authenticated with check (rater_id = auth.uid() and exists(select 1 from public.service_requests r where r.id = request_id and r.status = 'completed' and (r.customer_id = auth.uid() or r.provider_id = auth.uid())));
create policy "notifications owner" on public.notifications for all to authenticated using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid());
create policy "tickets owner read" on public.support_tickets for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "tickets owner create" on public.support_tickets for insert to authenticated with check (user_id = auth.uid());

-- KYC/proof storage buckets must be created PRIVATE with owner/admin policies in a later storage migration.

-- Prevent client-side privilege escalation and provider self-approval. Trusted server
-- operations using the service role can perform these changes after validating input.
create function public.protect_privileged_fields() returns trigger language plpgsql set search_path = '' as $$
begin
  if auth.uid() is not null then
    if tg_table_name = 'profiles' and new.role is distinct from old.role then
      raise exception 'role changes require an administrative server operation';
    end if;
    if tg_table_name = 'provider_profiles' and
      (new.kyc_status is distinct from old.kyc_status or new.is_online is distinct from old.is_online) then
      raise exception 'KYC and availability changes require a validated server operation';
    end if;
  end if;
  return new;
end;
$$;
create trigger protect_profile_privileges before update on public.profiles for each row execute function public.protect_privileged_fields();
create trigger protect_provider_privileges before update on public.provider_profiles for each row execute function public.protect_privileged_fields();
revoke all on function public.protect_privileged_fields() from public, anon, authenticated;

-- Request state, assignment, price and OTP are exclusively server-controlled in v1.
drop policy "request parties update" on public.service_requests;
-- Private evidence storage. Providers may write/read their own KYC files;
-- administrators may review them. Proof files are restricted to request participants.
insert into storage.buckets(id,name,public) values
 ('kyc-documents','kyc-documents',false), ('job-proofs','job-proofs',false)
on conflict (id) do update set public=false;
create policy "provider uploads own kyc" on storage.objects for insert to authenticated with check (
 bucket_id='kyc-documents' and (storage.foldername(name))[1]=auth.uid()::text
);
create policy "owner or admin reads kyc" on storage.objects for select to authenticated using (
 bucket_id='kyc-documents' and ((storage.foldername(name))[1]=auth.uid()::text or public.is_admin())
);
create policy "provider updates own kyc" on storage.objects for update to authenticated using (
 bucket_id='kyc-documents' and (storage.foldername(name))[1]=auth.uid()::text and not public.is_admin()
) with check (bucket_id='kyc-documents' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "provider uploads assigned job proof" on storage.objects for insert to authenticated with check (
 bucket_id='job-proofs' and exists (
  select 1 from public.service_requests r where r.id::text=(storage.foldername(name))[1]
   and r.provider_id=auth.uid() and r.status in ('in_progress','completed')
 )
);
create policy "request parties read job proof" on storage.objects for select to authenticated using (
 bucket_id='job-proofs' and (public.is_admin() or exists (
  select 1 from public.service_requests r where r.id::text=(storage.foldername(name))[1]
   and (r.customer_id=auth.uid() or r.provider_id=auth.uid())
 ))
);

-- Current Supabase projects require explicit table privileges for Data API access.
-- These grants are deliberately limited to signed-in clients and remain bounded by RLS.
grant select on public.profiles, public.provider_profiles, public.provider_locations,
  public.vehicles, public.saved_places, public.zones, public.pricing_rules,
  public.service_requests, public.request_events, public.payments, public.payouts,
  public.ratings, public.notifications, public.support_tickets to authenticated;
grant update on public.profiles, public.provider_profiles, public.provider_locations to authenticated;
grant select, insert, update, delete on public.vehicles, public.saved_places, public.notifications to authenticated;
grant insert on public.provider_locations, public.service_requests, public.ratings, public.support_tickets to authenticated;
