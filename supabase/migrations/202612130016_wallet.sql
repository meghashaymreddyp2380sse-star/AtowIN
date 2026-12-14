begin;
revoke execute on function public.credit_payout() from authenticated;
alter table public.payments alter column provider set default 'credits';
create table public.credit_accounts(
 user_id uuid primary key references public.profiles on delete cascade,
 available numeric(14,2) not null default 400 check(available>=0),
 held numeric(14,2) not null default 0 check(held>=0)
);
alter table public.credit_accounts enable row level security;
revoke all on public.credit_accounts from anon,authenticated;
grant select on public.credit_accounts to authenticated;
create policy own_wallet on public.credit_accounts for select to authenticated using(user_id=auth.uid());
create function public.open_wallet() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.credit_accounts(user_id) values(new.id) on conflict do nothing;
 return new;
end; $$;
create trigger open_wallet after insert on public.profiles for each row execute function public.open_wallet();
insert into public.credit_accounts(user_id) select id from public.profiles on conflict do nothing;

create function public.settle_credits() returns trigger language plpgsql security definer set search_path='' as $$
declare amount_due numeric;
begin
 if tg_op='INSERT' then
  if new.price is null or new.price<=0 then raise exception 'A positive quote is required'; end if;
  update public.credit_accounts set available=available-new.price,held=held+new.price where user_id=new.customer_id and available>=new.price;
  if not found then raise exception 'Insufficient AtowIN credits'; end if;
  insert into public.payments(request_id,customer_id,amount,provider,status) values(new.id,new.customer_id,new.price,'credits','held');
 elsif new.status in ('cancelled','no_provider_found','completed') and old.status<>new.status then
  update public.payments set status=case when new.status='completed' then 'paid' else 'released' end,updated_at=now()
   where request_id=new.id and provider='credits' and status='held' returning amount into amount_due;
  if not found then
   if new.status='completed' then raise exception 'Credit reservation missing';end if;
   return new;
  end if;
  update public.credit_accounts set held=held-amount_due,available=available+case when new.status='completed' then 0 else amount_due end where user_id=new.customer_id;
  if new.status='completed' then
   update public.credit_accounts set available=available+amount_due where user_id=new.provider_id;
   if not found then raise exception 'Provider wallet missing';end if;
   insert into public.payouts(provider_id,request_id,amount,status) values(new.provider_id,new.id,amount_due,'credited');
  end if;
 end if;
 return new;
end; $$;
create trigger settle_credits after insert or update of status on public.service_requests for each row execute function public.settle_credits();
revoke all on function public.settle_credits(),public.open_wallet() from public,anon,authenticated;
revoke insert,update,delete on public.payments,public.payouts from public,anon,authenticated;
commit;
