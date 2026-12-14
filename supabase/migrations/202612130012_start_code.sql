begin;
create or replace function public.issue_start_code(p_id uuid) returns text language plpgsql security definer set search_path='' as $$
declare code text := lpad((('x'||encode(extensions.gen_random_bytes(3),'hex'))::bit(24)::int % 10000)::text,4,'0');
begin
 update public.service_requests set start_otp_hash=extensions.crypt(code,extensions.gen_salt('bf')),otp_expires_at=now()+interval '10 minutes',start_otp_attempts=0 where id=p_id and customer_id=auth.uid() and status='arriving' and (otp_expires_at is null or otp_expires_at<=now() or start_otp_attempts<5);
 if not found then raise exception 'Wait for arrival or code expiry'; end if;
 return code;
end; $$;
revoke all on function public.issue_start_code(uuid) from public,anon;
grant execute on function public.issue_start_code(uuid) to authenticated;
revoke select,insert on public.service_requests from authenticated,anon;
grant select(id,customer_id,provider_id,service_type,status,pickup,dropoff,pickup_label,dropoff_label,fuel_type,litres,price,created_at,accepted_at,started_at,completed_at) on public.service_requests to authenticated;
create or replace function public.check_job_proof() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.status='completed' and old.status='in_progress' and not exists(select 1 from storage.objects where bucket_id='job-proofs' and (storage.foldername(name))[1]=new.id::text and owner_id=new.provider_id::text and lower(storage.extension(name)) in ('png','jpg','jpeg')) then raise exception 'Upload a completion photo first'; end if;
 return new;
end; $$;
create trigger require_job_photo before update of status on public.service_requests for each row execute function public.check_job_proof();
commit;
